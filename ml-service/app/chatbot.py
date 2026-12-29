"""Context-aware AI Career Guidance Chatbot.

Uses Groq (preferred), Gemini, or OpenAI APIs when configured via environment
variables, and falls back to a deterministic, context-grounded career coaching
engine so the platform keeps working even if external APIs are unavailable.
"""

import logging
import os
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import httpx
from dotenv import load_dotenv

from .skill_gap_model import predict_skill_gap
from .taxonomy import ROLE_PROFILES, SKILL_BY_NAME

logger = logging.getLogger("careerai.chatbot")

# Ensure ml-service/.env is loaded even if module is imported directly
_ENV_PATH = Path(__file__).resolve().parent.parent / ".env"
if _ENV_PATH.exists():
    load_dotenv(_ENV_PATH, override=False)

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b"
GROQ_FALLBACK_MODELS = ["openai/gpt-oss-20b", "qwen/qwen3.8-27b"]


def get_chatbot_status() -> Dict[str, Any]:
    """Return safe LLM configuration metadata without exposing secrets."""
    groq_key = os.getenv("GROQ_API_KEY", "").strip()
    if groq_key:
        return {
            "llm_provider": "groq",
            "llm_model": os.getenv("GROQ_MODEL", DEFAULT_GROQ_MODEL).strip() or DEFAULT_GROQ_MODEL,
            "llm_configured": True,
        }
    if os.getenv("GEMINI_API_KEY", "").strip():
        return {"llm_provider": "gemini", "llm_model": "gemini-2.0-flash", "llm_configured": True}
    if os.getenv("OPENAI_API_KEY", "").strip():
        return {"llm_provider": "openai", "llm_model": "gpt-4o-mini", "llm_configured": True}
    return {"llm_provider": "local-coach", "llm_model": "deterministic", "llm_configured": False}


def _build_context_summary(context: Dict[str, Any]) -> str:
    skills = context.get("skills") or []
    target_role = context.get("target_role") or "Full-Stack Software Engineer"
    ats_score = context.get("ats_score")
    exp = context.get("experience_years", 0)
    matched = context.get("matched_skills") or []
    missing = context.get("missing_skills") or []
    improvements = context.get("resume_improvements") or []
    top_jobs = context.get("top_jobs") or []

    parts = [
        f"Target Role: {target_role}",
        f"Experience: {exp} years",
        f"Current Skills ({len(skills)}): {', '.join(skills) if skills else 'None extracted yet'}",
    ]
    if ats_score is not None:
        parts.append(f"Latest Resume ATS Score: {ats_score}/100")
    if matched:
        parts.append(f"Matched Core Skills: {', '.join(matched[:8])}")
    if missing:
        parts.append(f"Key Missing Skills: {', '.join(missing[:8])}")
    if improvements:
        parts.append(f"Top Resume Fixes: {'; '.join(improvements[:4])}")
    if top_jobs:
        job_str = "; ".join(
            f"{j.get('title')} at {j.get('company')} ({j.get('match_score')}% match)"
            for j in top_jobs[:3]
        )
        parts.append(f"Top Recommended Jobs: {job_str}")
    return "\n".join(parts)


async def _call_groq(
    api_key: str,
    system_prompt: str,
    history: List[Dict[str, str]],
    message: str,
) -> Optional[Tuple[str, str]]:
    primary_model = os.getenv("GROQ_MODEL", DEFAULT_GROQ_MODEL).strip() or DEFAULT_GROQ_MODEL
    models_to_try = [primary_model] + [m for m in GROQ_FALLBACK_MODELS if m != primary_model]

    messages = [{"role": "system", "content": system_prompt}]
    for h in history[-10:]:
        role = "user" if h.get("sender") == "user" else "assistant"
        content = (h.get("content") or "").strip()
        if content:
            messages.append({"role": role, "content": content})
    messages.append({"role": "user", "content": message})

    async with httpx.AsyncClient(timeout=25.0) as client:
        for model in models_to_try:
            try:
                resp = await client.post(
                    GROQ_API_URL,
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": model,
                        "messages": messages,
                        "temperature": 0.55,
                        "max_tokens": 1024,
                    },
                )
                if resp.status_code == 200:
                    data = resp.json()
                    text = (
                        data.get("choices", [{}])[0]
                        .get("message", {})
                        .get("content", "")
                    )
                    if text and text.strip():
                        return text.strip(), f"groq:{model}"
                else:
                    logger.warning("Groq model %s returned HTTP %s", model, resp.status_code)
            except Exception as exc:
                logger.warning("Groq model %s request failed: %s", model, type(exc).__name__)
    return None


async def _try_external_llm(
    message: str, history: List[Dict[str, str]], context_summary: str
) -> Optional[Tuple[str, str]]:
    groq_key = os.getenv("GROQ_API_KEY", "").strip()
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    openai_key = os.getenv("OPENAI_API_KEY", "").strip()

    system_prompt = (
        "You are CareerAI, an encouraging, practical, data-driven AI career guidance coach. "
        "Always tailor your advice to the candidate's real profile below. "
        "Reply in the same language and style the user uses (e.g., English, Hindi, or Hinglish). "
        "Keep answers concise, actionable, and cleanly structured using Markdown "
        "(### headings, **bold**, bullet points, numbered lists, and `inline code` where useful). "
        "Never ask for or repeat secrets/API keys.\n\n"
        f"CANDIDATE PROFILE:\n{context_summary}"
    )

    if groq_key:
        groq_result = await _call_groq(groq_key, system_prompt, history, message)
        if groq_result:
            return groq_result

    if gemini_key:
        try:
            contents = [
                {"role": "user", "parts": [{"text": system_prompt}]},
                {"role": "model", "parts": [{"text": "Understood. I will tailor all career guidance to this candidate profile."}]},
            ]
            for h in history[-8:]:
                role = "user" if h.get("sender") == "user" else "model"
                contents.append({"role": role, "parts": [{"text": h.get("content", "")}]})
            contents.append({"role": "user", "parts": [{"text": message}]})

            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={gemini_key}"
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(url, json={"contents": contents})
                if resp.status_code == 200:
                    data = resp.json()
                    text = (
                        data.get("candidates", [{}])[0]
                        .get("content", {})
                        .get("parts", [{}])[0]
                        .get("text")
                    )
                    if text and text.strip():
                        return text.strip(), "gemini:gemini-2.0-flash"
        except Exception as exc:
            logger.warning("Gemini request failed: %s", type(exc).__name__)

    if openai_key:
        try:
            messages = [{"role": "system", "content": system_prompt}]
            for h in history[-8:]:
                role = "user" if h.get("sender") == "user" else "assistant"
                messages.append({"role": role, "content": h.get("content", "")})
            messages.append({"role": "user", "content": message})

            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {openai_key}"},
                    json={"model": "gpt-4o-mini", "messages": messages, "temperature": 0.5},
                )
                if resp.status_code == 200:
                    data = resp.json()
                    text = data.get("choices", [{}])[0].get("message", {}).get("content")
                    if text and text.strip():
                        return text.strip(), "openai:gpt-4o-mini"
        except Exception as exc:
            logger.warning("OpenAI request failed: %s", type(exc).__name__)

    return None


def _build_suggestions(message: str, target_role: str) -> List[str]:
    q = message.lower()
    if any(k in q for k in ["hindi", "hinglish", "kaise", "kya", "batao", "karu", "mujhe"]):
        return [
            f"{target_role} ke liye 4-week roadmap banao",
            "Mera resume ATS score kaise badhaun?",
            f"{target_role} ke 5 mock interview questions poochho",
            "Mere skills ke hisaab se best jobs kaunsi hain?",
        ]
    return [
        f"Build a 4-week study plan for {target_role}",
        "How can I improve my resume ATS score?",
        f"Ask me 5 interview questions for {target_role}",
        "Which jobs match my current skills best?",
    ]


def _local_career_coach(message: str, context: Dict[str, Any]) -> Dict[str, Any]:
    """Generate structured, personalized career guidance from user context."""
    q = message.lower()
    skills: List[str] = context.get("skills") or []
    target_role: str = context.get("target_role") or "Full-Stack Software Engineer"
    exp: float = float(context.get("experience_years") or 1.0)
    ats_score = context.get("ats_score")
    improvements: List[str] = context.get("resume_improvements") or []
    top_jobs: List[Dict[str, Any]] = context.get("top_jobs") or []

    # Check if user explicitly asks about another role
    for role_name in ROLE_PROFILES:
        if role_name.lower() in q or any(tok in q for tok in role_name.lower().split() if len(tok) > 4):
            if "ml" in q or "machine learning" in q:
                target_role = "Machine Learning Engineer"
                break
            if "data scientist" in q:
                target_role = "Data Scientist"
                break
            if "devops" in q or "cloud" in q:
                target_role = "Cloud & DevOps Engineer"
                break
            if "frontend" in q:
                target_role = "Frontend React Engineer"
                break
            if "backend" in q:
                target_role = "Backend Developer (Node.js / Python)"
                break
            if "analyst" in q:
                target_role = "Data Analyst"
                break

    gap = predict_skill_gap(
        user_skills=skills,
        target_role=target_role,
        experience_years=exp,
        ats_score=float(ats_score if ats_score is not None else 70),
    )

    missing_req = gap["missing_skills"]["required"]
    missing_pref = gap["missing_skills"]["preferred"]
    matched_req = gap["matched_skills"]["required"]
    suggestions = _build_suggestions(message, target_role)

    if any(k in q for k in ["resume", "ats", "cv", "bullet", "improve"]):
        lines = ["### Resume & ATS Optimization Guidance"]
        if ats_score is not None:
            lines.append(f"Your current ATS score is **{ats_score}/100** with **{len(skills)} detected skills**.")
        else:
            lines.append("You haven't uploaded a resume yet — upload a PDF/DOCX or paste text in **Resume Analyzer** for exact scoring.")
        if improvements:
            lines.append("\n**Top fixes for your resume:**")
            for tip in improvements[:4]:
                lines.append(f"- {tip}")
        if missing_req:
            lines.append(f"\n**Keywords to build & add for {target_role}:** {', '.join(missing_req[:5])}.")
        lines.append("\n**Formula for strong bullets:** `Action Verb + Tech Stack + Quantified Outcome` (e.g., *Built a React + Node.js dashboard backed by MySQL, cutting reporting time by 42%*).")
        return {"reply": "\n".join(lines), "suggestions": suggestions, "engine": "careerai-local-coach"}

    if any(k in q for k in ["interview", "question", "prepare", "prep", "mock"]):
        focus_skills = (matched_req + missing_req)[:4] or ["Python", "SQL", "System Design"]
        lines = [
            f"### Interview Prep Pack for **{target_role}**",
            f"Based on your profile ({len(matched_req)} core skills matched), prepare these high-yield topics:\n",
            f"1. **Core Architecture:** Walk through a project using **{focus_skills[0]}** — explain bottlenecks and how you solved them.",
            "2. **Database & Data Modeling:** Design normalized MySQL tables and explain indexing for a high-read feature.",
            f"3. **Hands-on Gap Check ({missing_req[0] if missing_req else 'System Design'}):** Expect conceptual + debugging questions on **{missing_req[0] if missing_req else 'scalability & caching'}**.",
            "4. **Behavioral (STAR):** Describe a bug or tight deadline where you owned the fix end-to-end.",
            "5. **Live Coding:** Practice medium array/hash-map problems and clean REST API error handling.",
        ]
        return {"reply": "\n".join(lines), "suggestions": suggestions, "engine": "careerai-local-coach"}

    if any(k in q for k in ["job", "role", "apply", "recommend", "match", "salary", "career path"]):
        lines = [f"### Job & Career Path Insights ({target_role})"]
        lines.append(f"- **ML Readiness:** **{gap['readiness_score']}%** (*{gap['readiness_tier']}*)")
        lines.append(f"- **Typical Compensation Band:** {gap['salary_band']}")
        if top_jobs:
            lines.append("\n**Best Matches for Your Profile:**")
            for j in top_jobs[:3]:
                lines.append(f"- **{j.get('title')}** at {j.get('company')} — **{j.get('match_score')}% match** ({j.get('work_mode')})")
        if missing_req:
            lines.append(f"\n**Fastest way to boost match scores:** Add **{', '.join(missing_req[:3])}** to your toolkit.")
        else:
            lines.append("\nYou already cover all required skills for this role — start applying and focus on portfolio polish!")
        return {"reply": "\n".join(lines), "suggestions": suggestions, "engine": "careerai-local-coach"}

    if any(k in q for k in ["plan", "roadmap", "learn", "skill", "gap", "week", "study"]):
        lines = [
            f"### Personalized Skill-Gap Roadmap → **{target_role}**",
            f"- **ML Readiness:** **{gap['readiness_score']}%** ({gap['readiness_tier']})",
            f"- **Estimated Time to Ready:** **~{gap['estimated_weeks']} weeks** (at ~14 hrs/week)",
        ]
        if matched_req:
            lines.append(f"- **Strengths you already have:** {', '.join(matched_req)}")
        if missing_req:
            lines.append(f"- **Critical skills to learn next:** {', '.join(missing_req)}")
        if missing_pref:
            lines.append(f"- **Bonus differentiators:** {', '.join(missing_pref[:3])}")
        lines.append("\n**Step-by-Step Schedule:**")
        for step in gap["roadmap"][:4]:
            res_text = step["resources"][0] if step.get("resources") else "Official documentation"
            lines.append(f"- **{step['phase']}** ({', '.join(step['skills'])} — ~{step['estimated_hours']}h): {step['focus']} *Resource: {res_text}*")
        return {"reply": "\n".join(lines), "suggestions": suggestions, "engine": "careerai-local-coach"}

    # General greeting or open-ended guidance
    skill_preview = ", ".join(skills[:6]) if skills else "not uploaded yet"
    lines = [
        f"### CareerAI Coach Overview for **{target_role}**",
        "Here is where your profile stands right now:\n",
        f"- **Detected Skills:** {skill_preview}",
        f"- **ML Readiness Score:** **{gap['readiness_score']}%** (*{gap['readiness_tier']}*), ~**{gap['estimated_weeks']} weeks** to close remaining gaps.",
    ]
    if missing_req:
        top_missing = missing_req[0]
        resource = SKILL_BY_NAME[top_missing]["resource"] if top_missing in SKILL_BY_NAME else "Official Docs"
        lines.append(f"- **#1 Highest-Impact Next Skill:** **{top_missing}** (*Recommended: {resource}*).")
    lines.append("\nAsk me for a **weekly learning plan**, **resume ATS fixes**, **mock interview questions**, or **job match strategy**!")
    return {"reply": "\n".join(lines), "suggestions": suggestions, "engine": "careerai-local-coach"}


async def generate_chat_reply(
    message: str,
    history: List[Dict[str, str]],
    context: Dict[str, Any],
) -> Dict[str, Any]:
    """Generate a reply using an external LLM if configured, else local CareerAI coach."""
    context_summary = _build_context_summary(context)
    external_result = await _try_external_llm(message, history, context_summary)
    if external_result:
        reply_text, engine = external_result
        target_role = context.get("target_role") or "Full-Stack Software Engineer"
        return {
            "reply": reply_text,
            "suggestions": _build_suggestions(message, target_role),
            "engine": engine,
        }
    return _local_career_coach(message, context)
