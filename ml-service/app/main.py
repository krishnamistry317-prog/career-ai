"""FastAPI entrypoint for the CareerAI Python ML & NLP Service."""

from contextlib import asynccontextmanager
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .chatbot import generate_chat_reply, get_chatbot_status
from .recommender import recommend_jobs
from .resume_analyzer import analyze_resume_text, extract_text_from_bytes
from .skill_gap_model import ensure_models_loaded, get_model_metrics, predict_skill_gap
from .taxonomy import ROLE_PROFILES, SKILLS_CATALOG

load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_models_loaded()
    yield


app = FastAPI(
    title="CareerAI ML & NLP Service",
    version="1.0.0",
    description="Resume parsing, ML skill-gap prediction, job recommendations, and AI career coach.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ResumeTextRequest(BaseModel):
    text: str = Field(..., min_length=20)
    file_name: str = "pasted_resume.txt"


class SkillGapRequest(BaseModel):
    user_skills: List[str] = Field(default_factory=list)
    target_role: str = "Full-Stack Software Engineer"
    experience_years: float = 1.0
    ats_score: float = 70.0


class JobItem(BaseModel):
    id: int
    title: str
    company: str
    role_category: str = ""
    location: str = "Remote"
    work_mode: str = "Hybrid"
    experience_min: float = 0.0
    experience_max: float = 5.0
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    currency: str = "USD"
    description: str = ""
    required_skills: List[str] = Field(default_factory=list)
    preferred_skills: List[str] = Field(default_factory=list)


class RecommendRequest(BaseModel):
    user_skills: List[str] = Field(default_factory=list)
    resume_text: str = ""
    experience_years: float = 1.0
    preferred_work_mode: Optional[str] = None
    top_k: int = 10
    jobs: List[JobItem]


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    history: List[Dict[str, str]] = Field(default_factory=list)
    context: Dict[str, Any] = Field(default_factory=dict)


@app.get("/health")
def health() -> Dict[str, Any]:
    metrics = get_model_metrics()
    return {
        "status": "ok",
        "service": "careerai-ml-service",
        "models_loaded": True,
        "selected_classifier": metrics.get("readiness_classifier", {}).get("selected_model"),
        "selected_regressor": metrics.get("upskilling_regressor", {}).get("selected_model"),
        **get_chatbot_status(),
    }


@app.get("/roles")
def list_roles() -> Dict[str, Any]:
    return {
        "roles": list(ROLE_PROFILES.values()),
        "skills_count": len(SKILLS_CATALOG),
        "skills": [
            {"name": s["name"], "category": s["category"], "learning_hours": s["learning_hours"]}
            for s in SKILLS_CATALOG
        ],
    }


@app.get("/models/metrics")
def model_metrics() -> Dict[str, Any]:
    return get_model_metrics()


@app.post("/analyze-resume")
def analyze_resume_endpoint(payload: ResumeTextRequest) -> Dict[str, Any]:
    return analyze_resume_text(payload.text, payload.file_name)


@app.post("/analyze-resume-file")
async def analyze_resume_file_endpoint(file: UploadFile = File(...)) -> Dict[str, Any]:
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    text = extract_text_from_bytes(content, file.filename or "resume.txt")
    if len(text.strip()) < 20:
        raise HTTPException(
            status_code=400,
            detail="Could not extract readable text from file. Try a text-based PDF, DOCX, or paste text directly.",
        )
    result = analyze_resume_text(text, file.filename or "resume.pdf")
    result["raw_text"] = text
    return result


@app.post("/predict-skill-gap")
def predict_skill_gap_endpoint(payload: SkillGapRequest) -> Dict[str, Any]:
    return predict_skill_gap(
        user_skills=payload.user_skills,
        target_role=payload.target_role,
        experience_years=payload.experience_years,
        ats_score=payload.ats_score,
    )


@app.post("/recommend-jobs")
def recommend_jobs_endpoint(payload: RecommendRequest) -> Dict[str, Any]:
    jobs_dicts = [j.model_dump() for j in payload.jobs]
    ranked = recommend_jobs(
        user_skills=payload.user_skills,
        resume_text=payload.resume_text,
        experience_years=payload.experience_years,
        jobs=jobs_dicts,
        preferred_work_mode=payload.preferred_work_mode,
        top_k=payload.top_k,
    )
    return {"recommendations": ranked, "count": len(ranked)}


@app.post("/chat")
async def chat_endpoint(payload: ChatRequest) -> Dict[str, Any]:
    return await generate_chat_reply(
        message=payload.message,
        history=payload.history,
        context=payload.context,
    )
