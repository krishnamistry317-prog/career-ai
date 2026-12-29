"""Resume parsing, skill extraction, and ATS readiness analysis."""

import io
import re
from typing import Any, Dict, List, Optional

from docx import Document
from pypdf import PdfReader

from .taxonomy import SKILLS_CATALOG


ACTION_VERBS = {
    "built",
    "developed",
    "designed",
    "architected",
    "implemented",
    "optimized",
    "deployed",
    "engineered",
    "automated",
    "reduced",
    "increased",
    "improved",
    "led",
    "launched",
    "integrated",
    "trained",
    "evaluated",
    "migrated",
    "scaled",
    "created",
}

EXPECTED_SECTIONS = {
    "summary": ["summary", "objective", "profile", "about"],
    "experience": ["experience", "employment", "work history", "internship"],
    "education": ["education", "academic", "degree", "university", "b.tech", "b.e", "bachelor", "master"],
    "skills": ["skills", "technical skills", "technologies", "tech stack"],
    "projects": ["projects", "personal projects", "key projects"],
}


def extract_text_from_bytes(file_bytes: bytes, filename: str) -> str:
    """Extract plain text from PDF, DOCX, or TXT bytes."""
    lower = filename.lower()
    if lower.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(file_bytes))
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n".join(pages).strip()
    if lower.endswith(".docx"):
        doc = Document(io.BytesIO(file_bytes))
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        for table in doc.tables:
            for row in table.rows:
                row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                if row_text:
                    paragraphs.append(row_text)
        return "\n".join(paragraphs).strip()
    return file_bytes.decode("utf-8", errors="ignore").strip()


def extract_skills(text: str) -> List[Dict[str, str]]:
    """Extract canonical skills from text using boundary-aware alias matching."""
    lower = text.lower()
    found: List[Dict[str, str]] = []
    seen = set()

    for skill in SKILLS_CATALOG:
        matched = False
        for alias in skill["aliases"]:
            escaped = re.escape(alias.lower())
            # Use non-alphanumeric boundary checks so e.g. 'js' doesn't match 'projects'
            pattern = rf"(?<![a-z0-9]){escaped}(?![a-z0-9])"
            if re.search(pattern, lower):
                matched = True
                break
        if matched and skill["name"] not in seen:
            seen.add(skill["name"])
            found.append({"name": skill["name"], "category": skill["category"]})

    return found


def estimate_experience_years(text: str) -> float:
    """Estimate years of experience from explicit mentions or date ranges."""
    explicit = re.findall(r"(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience", text, re.I)
    if explicit:
        vals = [float(x) for x in explicit]
        return round(min(max(vals), 20.0), 1)

    years_mentioned = [int(y) for y in re.findall(r"\b(20[0-2][0-9])\b", text)]
    if len(years_mentioned) >= 2:
        span = max(years_mentioned) - min(years_mentioned)
        if 0 < span <= 15:
            return float(min(span, 12))

    if re.search(r"\b(intern|internship)\b", text, re.I):
        return 0.5
    return 1.0 if re.search(r"\b(software engineer|developer|analyst|scientist)\b", text, re.I) else 0.0


def detect_education(text: str) -> str:
    """Detect highest education level mentioned."""
    patterns = [
        (r"\b(ph\.?d|doctorate)\b", "PhD / Doctorate"),
        (r"\b(m\.?tech|m\.?s\.?|master'?s|mca|mba)\b", "Master's Degree"),
        (r"\b(b\.?tech|b\.?e\.?|b\.?s\.?|bachelor'?s|bca|b\.sc)\b", "Bachelor's Degree"),
        (r"\b(diploma|associate)\b", "Diploma / Associate"),
    ]
    for pattern, label in patterns:
        if re.search(pattern, text, re.I):
            return label
    return "Not Explicitly Listed"


def analyze_resume_text(raw_text: str, filename: str = "resume.txt") -> Dict[str, Any]:
    """Perform full resume NLP extraction, ATS scoring, and feedback generation."""
    cleaned = re.sub(r"\s+", " ", raw_text).strip()
    lower = raw_text.lower()

    email_match = re.search(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", raw_text)
    phone_match = re.search(r"(?:\+?\d{1,3}[\s-]?)?\(?\d{3,5}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}", raw_text)
    github_match = re.search(r"github\.com/[a-zA-Z0-9_-]+", raw_text, re.I)
    linkedin_match = re.search(r"linkedin\.com/in/[a-zA-Z0-9_-]+", raw_text, re.I)

    extracted_skills = extract_skills(raw_text)
    skill_names = [s["name"] for s in extracted_skills]
    skills_by_category: Dict[str, List[str]] = {}
    for s in extracted_skills:
        skills_by_category.setdefault(s["category"], []).append(s["name"])

    detected_sections = []
    missing_sections = []
    for sec, keywords in EXPECTED_SECTIONS.items():
        if any(re.search(rf"\b{re.escape(kw)}\b", lower) for kw in keywords):
            detected_sections.append(sec)
        else:
            missing_sections.append(sec)

    words = re.findall(r"\b[a-zA-Z]+\b", lower)
    word_count = len(words)
    action_verbs_used = sorted({w for w in words if w in ACTION_VERBS})
    quantified_metrics = re.findall(r"\b\d+(?:\.\d+)?%|\$\d+[kKmMbB]?|\b\d+\+?\s*(?:users|clients|requests|ms|x)\b", raw_text, re.I)

    experience_years = estimate_experience_years(raw_text)
    education_level = detect_education(raw_text)

    # Transparent 100-point ATS breakdown
    skill_score = min(35, len(extracted_skills) * 4)  # up to 35 pts (~9+ skills)
    section_score = int((len(detected_sections) / len(EXPECTED_SECTIONS)) * 25)  # up to 25 pts
    impact_score = min(20, len(action_verbs_used) * 2 + len(quantified_metrics) * 4)  # up to 20 pts
    contact_score = sum(
        [
            4 if email_match else 0,
            3 if phone_match else 0,
            4 if github_match else 0,
            4 if linkedin_match else 0,
        ]
    )  # up to 15 pts
    length_score = 5 if 120 <= word_count <= 950 else (3 if word_count >= 60 else 1)  # up to 5 pts

    ats_score = min(100, skill_score + section_score + impact_score + contact_score + length_score)

    strengths: List[str] = []
    improvements: List[str] = []

    if len(extracted_skills) >= 7:
        strengths.append(f"Strong technical breadth with {len(extracted_skills)} recognized industry skills.")
    else:
        improvements.append("Include more explicit technical keywords (frameworks, databases, cloud/DevOps tools) in a dedicated Skills section.")

    if len(quantified_metrics) >= 2:
        strengths.append(f"Good impact framing with {len(quantified_metrics)} quantified metrics/results.")
    else:
        improvements.append("Add measurable impact to bullet points (e.g., 'Reduced API latency by 38%' or 'Served 10k+ monthly users').")

    if len(action_verbs_used) >= 5:
        strengths.append(f"Effective action-oriented phrasing ({', '.join(action_verbs_used[:5])}).")
    else:
        improvements.append("Start experience and project bullets with strong engineering action verbs (Built, Architected, Automated, Optimized).")

    if github_match or linkedin_match:
        strengths.append("Includes professional profile links (GitHub / LinkedIn) for recruiter verification.")
    else:
        improvements.append("Add clickable GitHub and LinkedIn URLs in your header so hiring teams can inspect your code.")

    if missing_sections:
        improvements.append(f"Consider adding clearly labeled section headers for: {', '.join(s.title() for s in missing_sections)}.")

    if word_count < 120:
        improvements.append("Resume text looks brief; expand project descriptions with architecture choices, stack, and outcomes.")

    return {
        "file_name": filename,
        "word_count": word_count,
        "ats_score": ats_score,
        "score_breakdown": {
            "skills_coverage": skill_score,
            "section_structure": section_score,
            "impact_and_verbs": impact_score,
            "contact_and_links": contact_score,
            "length_balance": length_score,
        },
        "contact": {
            "email": email_match.group(0) if email_match else None,
            "phone": phone_match.group(0).strip() if phone_match else None,
            "github": github_match.group(0) if github_match else None,
            "linkedin": linkedin_match.group(0) if linkedin_match else None,
        },
        "experience_years": experience_years,
        "education_level": education_level,
        "extracted_skills": extracted_skills,
        "skill_names": skill_names,
        "skills_by_category": skills_by_category,
        "detected_sections": detected_sections,
        "missing_sections": missing_sections,
        "action_verbs_found": action_verbs_used,
        "quantified_metrics_count": len(quantified_metrics),
        "strengths": strengths,
        "improvements": improvements,
        "preview_text": cleaned[:400],
    }
