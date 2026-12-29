"""Train and evaluate ML models for Skill Gap & Career Readiness prediction.

Follows strict featurization ordering:
- Splits into train and test BEFORE fitting any imputer, scaler, or encoder.
- Compares multiple candidate models with 5-fold cross-validation.
- Logs missing value handling and full evaluation metrics to artifacts/model_metrics.json.
"""

import json
from pathlib import Path
from typing import Any, Dict, List

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import (
    GradientBoostingClassifier,
    GradientBoostingRegressor,
    RandomForestClassifier,
    RandomForestRegressor,
)
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    mean_absolute_error,
    mean_squared_error,
    r2_score,
    roc_auc_score,
)
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from .taxonomy import ROLE_PROFILES, SKILL_BY_NAME, SKILLS_CATALOG

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
ARTIFACTS_DIR = BASE_DIR / "artifacts"

NUMERIC_FEATURES = [
    "required_match_ratio",
    "preferred_match_ratio",
    "missing_required_count",
    "missing_preferred_count",
    "total_user_skills",
    "experience_years",
    "experience_gap",
    "ats_score",
    "missing_learning_hours",
]
CATEGORICAL_FEATURES = ["target_role"]


def build_feature_row(
    user_skills: List[str],
    experience_years: float,
    ats_score: float,
    target_role: str,
) -> Dict[str, Any]:
    """Compute ML model features from candidate skills and target role."""
    profile = ROLE_PROFILES.get(target_role) or next(iter(ROLE_PROFILES.values()))
    user_set = {s.strip() for s in user_skills if s.strip()}

    req = profile["required_skills"]
    pref = profile["preferred_skills"]

    matched_req = [s for s in req if s in user_set]
    matched_pref = [s for s in pref if s in user_set]
    missing_req = [s for s in req if s not in user_set]
    missing_pref = [s for s in pref if s not in user_set]

    req_ratio = len(matched_req) / max(len(req), 1)
    pref_ratio = len(matched_pref) / max(len(pref), 1)

    missing_hours = sum(
        SKILL_BY_NAME[s]["learning_hours"] for s in missing_req if s in SKILL_BY_NAME
    ) + 0.5 * sum(
        SKILL_BY_NAME[s]["learning_hours"] for s in missing_pref if s in SKILL_BY_NAME
    )

    exp_gap = max(0.0, profile["target_experience_years"] - experience_years)

    return {
        "required_match_ratio": round(req_ratio, 4),
        "preferred_match_ratio": round(pref_ratio, 4),
        "missing_required_count": len(missing_req),
        "missing_preferred_count": len(missing_pref),
        "total_user_skills": len(user_set),
        "experience_years": experience_years,
        "experience_gap": round(exp_gap, 2),
        "ats_score": ats_score,
        "missing_learning_hours": round(missing_hours, 1),
        "target_role": profile["role"],
    }


def generate_career_dataset(n_samples: int = 2400, seed: int = 42) -> pd.DataFrame:
    """Generate a realistic candidate-to-role transition dataset with controlled noise."""
    rng = np.random.default_rng(seed)
    all_skill_names = [s["name"] for s in SKILLS_CATALOG]
    roles = list(ROLE_PROFILES.keys())
    rows: List[Dict[str, Any]] = []

    for _ in range(n_samples):
        role = str(rng.choice(roles))
        profile = ROLE_PROFILES[role]

        # Simulate diverse candidate readiness levels (junior, transitioning, strong fit)
        archetype = rng.choice(["early", "transitioning", "aligned"], p=[0.30, 0.40, 0.30])
        if archetype == "early":
            req_keep_p = rng.uniform(0.10, 0.45)
            pref_keep_p = rng.uniform(0.05, 0.30)
            exp_years = round(float(rng.uniform(0.0, 1.5)), 1)
            ats = float(rng.integers(38, 68))
        elif archetype == "transitioning":
            req_keep_p = rng.uniform(0.45, 0.80)
            pref_keep_p = rng.uniform(0.20, 0.60)
            exp_years = round(float(rng.uniform(0.5, 3.5)), 1)
            ats = float(rng.integers(55, 84))
        else:
            req_keep_p = rng.uniform(0.75, 1.0)
            pref_keep_p = rng.uniform(0.45, 0.95)
            exp_years = round(float(rng.uniform(1.5, 6.5)), 1)
            ats = float(rng.integers(72, 98))

        selected_skills = set()
        for s in profile["required_skills"]:
            if rng.random() < req_keep_p:
                selected_skills.add(s)
        for s in profile["preferred_skills"]:
            if rng.random() < pref_keep_p:
                selected_skills.add(s)

        # Add unrelated / adjacent skills
        extra_count = int(rng.integers(1, 6))
        for s in rng.choice(all_skill_names, size=extra_count, replace=False):
            selected_skills.add(str(s))

        feat = build_feature_row(list(selected_skills), exp_years, ats, role)

        # Latent readiness score with realistic variance
        latent_score = (
            0.55 * feat["required_match_ratio"]
            + 0.18 * feat["preferred_match_ratio"]
            + 0.14 * min(1.0, ats / 100.0)
            + 0.13 * max(0.0, 1.0 - feat["experience_gap"] / 3.0)
            + rng.normal(0.0, 0.05)
        )
        is_job_ready = int(latent_score >= 0.64 and feat["required_match_ratio"] >= 0.58)

        # Estimated upskilling weeks (assuming ~15 hrs/week focused study + projects)
        base_weeks = feat["missing_learning_hours"] / 14.5 + feat["experience_gap"] * 1.4
        noise_weeks = rng.normal(0.0, 1.1)
        estimated_weeks = round(float(max(1.0, base_weeks + noise_weeks)), 1)

        # Inject ~3% realistic missingness in optional telemetry fields
        if rng.random() < 0.03:
            feat["ats_score"] = np.nan
        if rng.random() < 0.025:
            feat["experience_years"] = np.nan

        feat["is_job_ready"] = is_job_ready
        feat["estimated_weeks"] = estimated_weeks
        rows.append(feat)

    return pd.DataFrame(rows)


def make_preprocessor() -> ColumnTransformer:
    """Create preprocessing pipeline (fit ONLY on training split)."""
    numeric_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )
    categorical_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("onehot", OneHotEncoder(handle_unknown="ignore")),
        ]
    )
    return ColumnTransformer(
        transformers=[
            ("num", numeric_transformer, NUMERIC_FEATURES),
            ("cat", categorical_transformer, CATEGORICAL_FEATURES),
        ]
    )


def train_and_save_models() -> Dict[str, Any]:
    """Train, compare, evaluate, and persist readiness & upskilling ML models."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

    df = generate_career_dataset()
    dataset_path = DATA_DIR / "career_transitions.csv"
    df.to_csv(dataset_path, index=False)

    missing_summary = {col: int(df[col].isna().sum()) for col in df.columns if df[col].isna().sum() > 0}

    feature_cols = NUMERIC_FEATURES + CATEGORICAL_FEATURES
    X = df[feature_cols]
    y_cls = df["is_job_ready"]
    y_reg = df["estimated_weeks"]

    # Strict featurization ordering: split BEFORE fitting any preprocessor
    X_train, X_test, y_cls_train, y_cls_test, y_reg_train, y_reg_test = train_test_split(
        X, y_cls, y_reg, test_size=0.20, random_state=42, stratify=y_cls
    )

    classifiers = {
        "LogisticRegression": LogisticRegression(max_iter=1000, random_state=42),
        "RandomForestClassifier": RandomForestClassifier(
            n_estimators=180, max_depth=8, random_state=42
        ),
        "GradientBoostingClassifier": GradientBoostingClassifier(
            n_estimators=150, learning_rate=0.08, max_depth=4, random_state=42
        ),
    }

    cls_results: Dict[str, Any] = {}
    best_cls_name = ""
    best_cls_auc = -1.0
    best_cls_pipeline = None

    for name, estimator in classifiers.items():
        pipe = Pipeline([("prep", make_preprocessor()), ("model", estimator)])
        cv_f1 = cross_val_score(pipe, X_train, y_cls_train, cv=5, scoring="f1").mean()
        pipe.fit(X_train, y_cls_train)
        preds = pipe.predict(X_test)
        probs = pipe.predict_proba(X_test)[:, 1]
        auc = float(roc_auc_score(y_cls_test, probs))
        f1 = float(f1_score(y_cls_test, preds))
        acc = float(accuracy_score(y_cls_test, preds))
        cm = confusion_matrix(y_cls_test, preds).tolist()

        cls_results[name] = {
            "cv_f1": round(float(cv_f1), 4),
            "test_accuracy": round(acc, 4),
            "test_f1": round(f1, 4),
            "test_roc_auc": round(auc, 4),
            "confusion_matrix": cm,
        }
        if auc > best_cls_auc:
            best_cls_auc = auc
            best_cls_name = name
            best_cls_pipeline = pipe

    regressors = {
        "Ridge": Ridge(alpha=1.0),
        "RandomForestRegressor": RandomForestRegressor(
            n_estimators=180, max_depth=10, random_state=42
        ),
        "GradientBoostingRegressor": GradientBoostingRegressor(
            n_estimators=160, learning_rate=0.07, max_depth=4, random_state=42
        ),
    }

    reg_results: Dict[str, Any] = {}
    best_reg_name = ""
    best_reg_mae = float("inf")
    best_reg_pipeline = None

    for name, estimator in regressors.items():
        pipe = Pipeline([("prep", make_preprocessor()), ("model", estimator)])
        cv_neg_mae = cross_val_score(
            pipe, X_train, y_reg_train, cv=5, scoring="neg_mean_absolute_error"
        ).mean()
        pipe.fit(X_train, y_reg_train)
        preds = pipe.predict(X_test)
        mae = float(mean_absolute_error(y_reg_test, preds))
        rmse = float(np.sqrt(mean_squared_error(y_reg_test, preds)))
        r2 = float(r2_score(y_reg_test, preds))

        reg_results[name] = {
            "cv_mae": round(float(-cv_neg_mae), 4),
            "test_mae_weeks": round(mae, 4),
            "test_rmse_weeks": round(rmse, 4),
            "test_r2": round(r2, 4),
        }
        if mae < best_reg_mae:
            best_reg_mae = mae
            best_reg_name = name
            best_reg_pipeline = pipe

    joblib.dump(best_cls_pipeline, ARTIFACTS_DIR / "readiness_pipeline.joblib")
    joblib.dump(best_reg_pipeline, ARTIFACTS_DIR / "weeks_pipeline.joblib")

    metrics_report = {
        "dataset_rows": len(df),
        "train_rows": len(X_train),
        "test_rows": len(X_test),
        "positive_class_rate": round(float(y_cls.mean()), 4),
        "missing_values_imputed_median": missing_summary,
        "readiness_classifier": {
            "selected_model": best_cls_name,
            "candidates": cls_results,
        },
        "upskilling_regressor": {
            "selected_model": best_reg_name,
            "candidates": reg_results,
        },
    }

    with open(ARTIFACTS_DIR / "model_metrics.json", "w", encoding="utf-8") as f:
        json.dump(metrics_report, f, indent=2)

    return metrics_report


if __name__ == "__main__":
    report = train_and_save_models()
    print(json.dumps(report, indent=2))
