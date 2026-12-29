"""ML Skill Gap Prediction and Personalized Learning Roadmap Generator."""

import json
import math
from pathlib import Path
from typing import Any, Dict, List

import joblib
import pandas as pd

from .taxonomy import ROLE_PROFILES, SKILL_BY_NAME
from .train_model import (
    ARTIFACTS_DIR,
    CATEGORICAL_FEATURES,
    NUMERIC_FEATURES,
    build_feature_row,
    train_and_save_models,
)

_readiness_model = None
_weeks_model = None
_metrics_cache: Dict[str, Any] = {}


def ensure_models_loaded() -> None:
    """Load serialized scikit-learn pipelines, training them if missing."""
    global _readiness_model, _weeks_model, _metrics_cache
    cls_path = ARTIFACTS_DIR / "readiness_pipeline.joblib"
    reg_path = ARTIFACTS_DIR / "weeks_pipeline.joblib"
    metrics_path = ARTIFACTS_DIR / "model_metrics.json"

    if not cls_path.exists() or not reg_path.exists():
        _metrics_cache = train_and_save_models()

    if _readiness_model is None:
        _readiness_model = joblib.load(cls_path)
    if _weeks_model is None:
        _weeks_model = joblib.load(reg_path)
    if not _metrics_cache and metrics_path.exists():
        with open(metrics_path, "r", encoding="utf-8") as f:
            _metrics_cache = json.load(f)


def get_model_metrics() -> Dict[str, Any]:
    """Return evaluation metrics of the trained ML models."""
    ensure_models_loaded()
    return _metrics_cache


def _build_roadmap(missing_required: List[str], missing_preferred: List[str], target_role: str) -> List[Dict[str, Any]]:
    """Build a structured week-by-week upskilling plan prioritized by skill impact."""
    prioritized = [(s, "Required") for s in missing_required] + [(s, "Preferred") for s in missing_preferred]
    if not prioritized:
        return [
            {
                "phase": "Week 1 - Interview & Portfolio Polish",
                "skills": [target_role],
                "priority": "Capstone",
                "estimated_hours": 10,
                "focus": f"Build a production-ready capstone for {target_role}, write clean README/tests, and practice system design & behavioral interviews.",
                "resources": ["Mock Technical Interviews", "System Design Primer"],
            }
        ]

    roadmap: List[Dict[str, Any]] = []
    current_week = 1
    weekly_capacity = 14.0

    batch: List[str] = []
    batch_hours = 0
    batch_priority = "Required"
    batch_resources: List[str] = []

    for skill_name, priority in prioritized:
        info = SKILL_BY_NAME.get(skill_name)
        hours = info["learning_hours"] if info else 16
        resource = info["resource"] if info else f"{skill_name} Official Documentation"

        if batch and (batch_hours + hours > weekly_capacity * 1.6 or len(batch) >= 2):
            span_weeks = max(1, math.ceil(batch_hours / weekly_capacity))
            end_week = current_week + span_weeks - 1
            week_label = f"Week {current_week}" if span_weeks == 1 else f"Weeks {current_week}-{end_week}"
            roadmap.append(
                {
                    "phase": week_label,
                    "skills": batch,
                    "priority": batch_priority,
                    "estimated_hours": batch_hours,
                    "focus": f"Master {', '.join(batch)} through hands-on mini-projects aligned with {target_role}.",
                    "resources": batch_resources,
                }
            )
            current_week = end_week + 1
            batch = []
            batch_hours = 0
            batch_resources = []
            batch_priority = priority

        if not batch:
            batch_priority = priority
        batch.append(skill_name)
        batch_hours += hours
        batch_resources.append(resource)

    if batch:
        span_weeks = max(1, math.ceil(batch_hours / weekly_capacity))
        end_week = current_week + span_weeks - 1
        week_label = f"Week {current_week}" if span_weeks == 1 else f"Weeks {current_week}-{end_week}"
        roadmap.append(
            {
                "phase": week_label,
                "skills": batch,
                "priority": batch_priority,
                "estimated_hours": batch_hours,
                "focus": f"Complete {', '.join(batch)} and integrate them into a portfolio project for {target_role}.",
                "resources": batch_resources,
            }
        )

    return roadmap


def predict_skill_gap(
    user_skills: List[str],
    target_role: str,
    experience_years: float = 1.0,
    ats_score: float = 70.0,
) -> Dict[str, Any]:
    """Predict readiness probability, missing skills, upskilling timeline, and learning plan."""
    ensure_models_loaded()

    profile = ROLE_PROFILES.get(target_role) or ROLE_PROFILES["Full-Stack Software Engineer"]
    resolved_role = profile["role"]

    feat = build_feature_row(
        user_skills=user_skills,
        experience_years=experience_years,
        ats_score=ats_score,
        target_role=resolved_role,
    )

    X_input = pd.DataFrame([feat])[NUMERIC_FEATURES + CATEGORICAL_FEATURES]
    ready_prob = float(_readiness_model.predict_proba(X_input)[0][1])
    pred_weeks = float(max(1.0, _weeks_model.predict(X_input)[0]))

    user_set = {s.strip() for s in user_skills if s.strip()}
    matched_required = [s for s in profile["required_skills"] if s in user_set]
    matched_preferred = [s for s in profile["preferred_skills"] if s in user_set]
    missing_required = [s for s in profile["required_skills"] if s not in user_set]
    missing_preferred = [s for s in profile["preferred_skills"] if s not in user_set]

    readiness_score = round(ready_prob * 100.0, 1)
    if readiness_score >= 78:
        readiness_tier = "Job-Ready"
    elif readiness_score >= 52:
        readiness_tier = "Near-Ready"
    elif readiness_score >= 28:
        readiness_tier = "Developing"
    else:
        readiness_tier = "Foundation"

    missing_details = []
    for skill_name in missing_required:
        info = SKILL_BY_NAME.get(skill_name)
        missing_details.append(
            {
                "name": skill_name,
                "priority": "Critical (Required)",
                "category": info["category"] if info else "Core",
                "learning_hours": info["learning_hours"] if info else 20,
                "resource": info["resource"] if info else "Official Docs",
            }
        )
    for skill_name in missing_preferred:
        info = SKILL_BY_NAME.get(skill_name)
        missing_details.append(
            {
                "name": skill_name,
                "priority": "Recommended (Preferred)",
                "category": info["category"] if info else "Core",
                "learning_hours": info["learning_hours"] if info else 16,
                "resource": info["resource"] if info else "Official Docs",
            }
        )

    return {
        "target_role": resolved_role,
        "role_description": profile["description"],
        "salary_band": profile["salary_band"],
        "readiness_score": readiness_score,
        "readiness_tier": readiness_tier,
        "estimated_weeks": round(pred_weeks, 1),
        "required_coverage_pct": round(feat["required_match_ratio"] * 100.0, 1),
        "preferred_coverage_pct": round(feat["preferred_match_ratio"] * 100.0, 1),
        "matched_skills": {
            "required": matched_required,
            "preferred": matched_preferred,
        },
        "missing_skills": {
            "required": missing_required,
            "preferred": missing_preferred,
            "detailed": missing_details,
        },
        "roadmap": _build_roadmap(missing_required, missing_preferred, resolved_role),
        "model_info": {
            "classifier": _metrics_cache.get("readiness_classifier", {}).get("selected_model", "ML Classifier"),
            "regressor": _metrics_cache.get("upskilling_regressor", {}).get("selected_model", "ML Regressor"),
            "roc_auc": _metrics_cache.get("readiness_classifier", {})
            .get("candidates", {})
            .get(_metrics_cache.get("readiness_classifier", {}).get("selected_model", ""), {})
            .get("test_roc_auc"),
        },
    }
