# CareerAI — Intelligent Career Guidance Platform

Full-stack AI/ML career guidance platform built with **React.js + Python (FastAPI & scikit-learn) + Node.js (Express) + MySQL**.

## Features
1. **AI Career Guidance Chatbot** — Context-aware career coach grounded on your extracted resume skills, ATS score, ML skill-gap predictions, and top matched jobs. Supports optional Gemini (`GEMINI_API_KEY`) or OpenAI (`OPENAI_API_KEY`) API keys, with a full built-in local career-coaching engine fallback.
2. **NLP Resume Analyzer** — Supports `.pdf`, `.docx`, `.txt`, and pasted text. Extracts canonical skills, education level, experience years, contact/profile links, action verbs, quantified impact metrics, and computes a transparent 100-point ATS breakdown.
3. **ML Skill Gap Predictor** — Trained `scikit-learn` classification (`RandomForestClassifier`) & regression (`Ridge`) pipelines predicting role readiness probability (`%`), estimated upskilling timeline (weeks), missing required/preferred skills, and a week-by-week learning roadmap.
4. **Hybrid Job Recommendation System** — Combines TF-IDF cosine similarity, weighted skill overlap, experience-range fit, and work-mode filters to rank roles with clear explanations.

## Project Structure
- `database/` — `schema.sql` & `seed.sql` for MySQL 8.0+
- `ml-service/` — Python FastAPI + scikit-learn + pypdf + python-docx service (port `8001`)
- `backend/` — Node.js + Express + `mysql2` API gateway with JWT auth and graceful local JSON fallback (port `5000`)
- `frontend/` — React.js + Vite dashboard (port `5173`)

## Setup & Run

### 1. MySQL Database (Optional for local dev — auto-falls back if MySQL isn't running)
```sql
SOURCE database/schema.sql;
SOURCE database/seed.sql;
```
Copy `backend/.env.example` to `backend/.env` and configure `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`.

### 2. Python ML Service (port 8001)
```powershell
cd ml-service
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```
*(To retrain ML models: `.\.venv\Scripts\python.exe -m app.train_model`)*

### 3. Node.js Backend (port 5000)
```powershell
cd backend
npm.cmd start
```

### 4. React.js Frontend (port 5173)
```powershell
cd frontend
npm.cmd run dev
```

Or launch all three services together using `.\start-dev.ps1`.
