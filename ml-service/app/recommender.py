"""Hybrid ML Job Recommendation Engine using TF-IDF + Skill Overlap + Experience Fit."""

from typing import Any, Dict, List, Optional

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def recommend_jobs(
    user_skills: List[str],
    resume_text: str,
    experience_years: float,
    jobs: List[Dict[str, Any]],
    preferred_work_mode: Optional[str] = None,
    top_k: int = 10,
) -> List[Dict[str, Any]]:
    """Rank jobs using hybrid TF-IDF semantic similarity and weighted skill overlap."""
    if not jobs:
        return []

    user_skill_set = {s.strip().lower() for s in user_skills if s.strip()}
    candidate_doc = " ".join(user_skills) + " " + (resume_text or "")
    candidate_doc = candidate_doc.strip() or "software developer python javascript sql"

    job_docs = [
        f"{j.get('title', '')} {j.get('role_category', '')} "
        f"{' '.join(j.get('required_skills', []))} {' '.join(j.get('preferred_skills', []))} "
        f"{j.get('description', '')}"
        for j in jobs
    ]

    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
    tfidf_matrix = vectorizer.fit_transform([candidate_doc] + job_docs)
    similarities = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()

    ranked: List[Dict[str, Any]] = []
    for idx, job in enumerate(jobs):
        req_skills = job.get("required_skills", [])
        pref_skills = job.get("preferred_skills", [])

        matched_req = [s for s in req_skills if s.lower() in user_skill_set]
        matched_pref = [s for s in pref_skills if s.lower() in user_skill_set]
        missing_req = [s for s in req_skills if s.lower() not in user_skill_set]
        missing_pref = [s for s in pref_skills if s.lower() not in user_skill_set]

        req_ratio = len(matched_req) / max(len(req_skills), 1)
        pref_ratio = len(matched_pref) / max(len(pref_skills), 1)

        exp_min = float(job.get("experience_min", 0.0) or 0.0)
        exp_max = float(job.get("experience_max", 5.0) or 5.0)
        if exp_min <= experience_years <= exp_max:
            exp_fit = 1.0
        elif experience_years < exp_min:
            exp_fit = max(0.25, 1.0 - (exp_min - experience_years) * 0.25)
        else:
            exp_fit = max(0.65, 1.0 - (experience_years - exp_max) * 0.1)

        tfidf_sim = float(similarities[idx])
        mode_bonus = (
            0.05
            if preferred_work_mode
            and preferred_work_mode != "All"
            and job.get("work_mode", "").lower() == preferred_work_mode.lower()
            else 0.0
        )

        # Weighted hybrid score (0-100)
        raw_score = (
            0.52 * req_ratio
            + 0.16 * pref_ratio
            + 0.18 * min(1.0, tfidf_sim * 2.1)
            + 0.14 * exp_fit
            + mode_bonus
        )
        match_score = round(min(99.0, max(12.0, raw_score * 100.0)), 1)

        if matched_req:
            explanation = (
                f"Matches {len(matched_req)}/{len(req_skills)} required skills "
                f"({', '.join(matched_req[:4])})"
            )
            if missing_req:
                explanation += f"; learn {', '.join(missing_req[:2])} to maximize offer odds."
            else:
                explanation += " — strong core alignment!"
        else:
            explanation = (
                f"Adjacent transition role; build {', '.join(missing_req[:3])} "
                f"to unlock {job.get('title')}."
            )

        ranked.append(
            {
                **job,
                "match_score": match_score,
                "matched_skills": matched_req + matched_pref,
                "missing_required_skills": missing_req,
                "missing_preferred_skills": missing_pref,
                "score_breakdown": {
                    "required_skill_match": round(req_ratio * 100, 1),
                    "preferred_skill_match": round(pref_ratio * 100, 1),
                    "semantic_similarity": round(min(1.0, tfidf_sim * 2.1) * 100, 1),
                    "experience_fit": round(exp_fit * 100, 1),
                },
                "explanation": explanation,
            }
        )

    ranked.sort(key=lambda x: x["match_score"], reverse=True)
    return ranked[:top_k]
