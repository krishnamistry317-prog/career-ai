# CareerAI — Live 24/7 Cloud Deployment Guide (Render Blueprint)

Is project me `render.yaml` ready hai jo **teeno services** ko ek hi click me live HTTPS URL par deploy kar deta hai:
1. `careerai-ml` — Python FastAPI + scikit-learn + Groq AI (`openai/gpt-oss-120b`)
2. `careerai-api` — Node.js + Express API Gateway (JWT Auth + auto JSON fallback DB)
3. `careerai-web` — React + Vite Static Frontend (Always-free Static Site)

## Step 1: GitHub par Push Karo
1. GitHub (https://github.com/new) par ek naya **Private** (recommended) repo banao, jaise `career-ai`.
2. Project folder (`d:\career-ai`) me terminal kholo aur push karo:
   - `git remote add origin https://github.com/<your-username>/career-ai.git`
   - `git branch -M main`
   - `git push -u origin main`

*(Note: `.env` files already `.gitignore` me hain, isliye aapki secrets GitHub par upload nahi hongi.)*

## Step 2: Render par Live Karo (1-Click Blueprint)
1. https://dashboard.render.com par login karo (GitHub se Sign In karo).
2. **New +** → **Blueprint** click karo.
3. Apna `career-ai` GitHub repo select karo.
4. Render automatically `render.yaml` detect kar lega aur 3 services dikhayega (`careerai-ml`, `careerai-api`, `careerai-web`).
5. Jab Render **`GROQ_API_KEY`** maange, apni fresh Groq API key paste karo.
6. **Apply** click karo — 3–5 minutes me teeno services LIVE ho jayengi!

## Step 3: Apni Live Website Open Karo
Deploy complete hone ke baad `careerai-web` service ka URL open karo:
`https://careerai-web.onrender.com` (ya Render dwara diya gaya unique URL).

## Optional: Cloud MySQL Attach Karna (Persistent Production DB)
Default Render Blueprint `DB_USE_MYSQL=false` use karta hai (built-in JSON fallback store, zero extra cost, demo account + 38 skills + 10 jobs ready). Permanent cloud database ke liye (e.g. **Aiven MySQL** / **TiDB Cloud Serverless** / **Railway MySQL**), `careerai-api` ke Environment variables me ye set karo:
- `DB_USE_MYSQL=true`
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
