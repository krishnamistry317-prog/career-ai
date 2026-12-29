"""Shared skills taxonomy and career role profiles for CareerAI."""

from typing import Dict, List, TypedDict


class SkillInfo(TypedDict):
    name: str
    category: str
    aliases: List[str]
    learning_hours: int
    resource: str


SKILLS_CATALOG: List[SkillInfo] = [
    {
        "name": "Python",
        "category": "Programming Languages",
        "aliases": ["python", "python3", "py"],
        "learning_hours": 35,
        "resource": "Real Python & Automate the Boring Stuff + FastAPI docs",
    },
    {
        "name": "JavaScript",
        "category": "Programming Languages",
        "aliases": ["javascript", "js", "es6", "ecmascript"],
        "learning_hours": 35,
        "resource": "JavaScript.info & MDN Web Docs",
    },
    {
        "name": "TypeScript",
        "category": "Programming Languages",
        "aliases": ["typescript", "ts"],
        "learning_hours": 20,
        "resource": "TypeScript Handbook & Total TypeScript",
    },
    {
        "name": "SQL",
        "category": "Databases",
        "aliases": ["sql", "structured query language", "tsql", "pl/sql"],
        "learning_hours": 25,
        "resource": "Mode SQL Tutorial & SQLBolt",
    },
    {
        "name": "MySQL",
        "category": "Databases",
        "aliases": ["mysql", "mysql8"],
        "learning_hours": 18,
        "resource": "MySQL 8.0 Reference & Indexing/Query Optimization Labs",
    },
    {
        "name": "PostgreSQL",
        "category": "Databases",
        "aliases": ["postgresql", "postgres", "psql"],
        "learning_hours": 18,
        "resource": "PostgreSQL Tutorial & PGExercises",
    },
    {
        "name": "MongoDB",
        "category": "Databases",
        "aliases": ["mongodb", "mongo", "mongoose"],
        "learning_hours": 16,
        "resource": "MongoDB University M001 & Schema Design Patterns",
    },
    {
        "name": "Redis",
        "category": "Databases",
        "aliases": ["redis", "caching"],
        "learning_hours": 12,
        "resource": "Redis University RU101",
    },
    {
        "name": "React.js",
        "category": "Frontend",
        "aliases": ["react.js", "reactjs", "react"],
        "learning_hours": 35,
        "resource": "Official React Docs (react.dev) & Hooks Architecture",
    },
    {
        "name": "Next.js",
        "category": "Frontend",
        "aliases": ["next.js", "nextjs"],
        "learning_hours": 24,
        "resource": "Next.js App Router Official Learn Course",
    },
    {
        "name": "HTML5",
        "category": "Frontend",
        "aliases": ["html5", "html"],
        "learning_hours": 12,
        "resource": "MDN HTML Accessibility & Semantic Markup",
    },
    {
        "name": "CSS3",
        "category": "Frontend",
        "aliases": ["css3", "css", "scss", "sass"],
        "learning_hours": 18,
        "resource": "web.dev Learn CSS & Flexbox/Grid Froggy",
    },
    {
        "name": "Tailwind CSS",
        "category": "Frontend",
        "aliases": ["tailwind css", "tailwindcss", "tailwind"],
        "learning_hours": 10,
        "resource": "Tailwind CSS Official Docs",
    },
    {
        "name": "Node.js",
        "category": "Backend",
        "aliases": ["node.js", "nodejs", "node"],
        "learning_hours": 30,
        "resource": "Node.js Docs & Event Loop / Async Patterns",
    },
    {
        "name": "Express.js",
        "category": "Backend",
        "aliases": ["express.js", "expressjs", "express"],
        "learning_hours": 18,
        "resource": "Express.js Routing, Middleware & Error Handling Guide",
    },
    {
        "name": "FastAPI",
        "category": "Backend",
        "aliases": ["fastapi", "fast api"],
        "learning_hours": 18,
        "resource": "FastAPI Official Tutorial & Pydantic v2",
    },
    {
        "name": "Django",
        "category": "Backend",
        "aliases": ["django", "drf", "django rest framework"],
        "learning_hours": 28,
        "resource": "Django Official Docs & Django REST Framework",
    },
    {
        "name": "REST APIs",
        "category": "Backend",
        "aliases": ["rest api", "rest apis", "restful", "openapi", "swagger"],
        "learning_hours": 14,
        "resource": "RESTful API Design Best Practices & OpenAPI Spec",
    },
    {
        "name": "GraphQL",
        "category": "Backend",
        "aliases": ["graphql", "apollo"],
        "learning_hours": 16,
        "resource": "How to GraphQL & Apollo Docs",
    },
    {
        "name": "Machine Learning",
        "category": "AI & ML",
        "aliases": ["machine learning", "ml", "supervised learning", "predictive modeling"],
        "learning_hours": 45,
        "resource": "Google ML Crash Course & Hands-On ML with Scikit-Learn",
    },
    {
        "name": "Scikit-learn",
        "category": "AI & ML",
        "aliases": ["scikit-learn", "sklearn", "scikit learn"],
        "learning_hours": 24,
        "resource": "Scikit-learn User Guide (Pipelines, Cross-Validation)",
    },
    {
        "name": "Pandas",
        "category": "AI & ML",
        "aliases": ["pandas", "dataframe"],
        "learning_hours": 20,
        "resource": "Kaggle Pandas Micro-Course & Effective Pandas",
    },
    {
        "name": "NumPy",
        "category": "AI & ML",
        "aliases": ["numpy"],
        "learning_hours": 14,
        "resource": "NumPy Quickstart & Vectorized Computing",
    },
    {
        "name": "TensorFlow",
        "category": "AI & ML",
        "aliases": ["tensorflow", "keras", "tf"],
        "learning_hours": 35,
        "resource": "TensorFlow Core Tutorials & Keras Guide",
    },
    {
        "name": "PyTorch",
        "category": "AI & ML",
        "aliases": ["pytorch", "torch"],
        "learning_hours": 35,
        "resource": "PyTorch 60-Minute Blitz & Deep Learning Practice",
    },
    {
        "name": "NLP",
        "category": "AI & ML",
        "aliases": ["nlp", "natural language processing", "spacy", "nltk", "tfidf", "tf-idf"],
        "learning_hours": 28,
        "resource": "Hugging Face NLP Course & spaCy 101",
    },
    {
        "name": "LLMs & Prompt Engineering",
        "category": "AI & ML",
        "aliases": [
            "llm",
            "llms",
            "prompt engineering",
            "rag",
            "langchain",
            "generative ai",
            "genai",
            "openai",
            "gemini",
        ],
        "learning_hours": 24,
        "resource": "DeepLearning.AI Prompt Engineering & RAG Systems",
    },
    {
        "name": "Data Visualization",
        "category": "Data & Analytics",
        "aliases": ["data visualization", "matplotlib", "seaborn", "plotly", "power bi", "tableau"],
        "learning_hours": 18,
        "resource": "Storytelling with Data & Plotly/Matplotlib Gallery",
    },
    {
        "name": "Docker",
        "category": "Cloud & DevOps",
        "aliases": ["docker", "dockerfile", "docker compose", "containers"],
        "learning_hours": 18,
        "resource": "Docker Getting Started & Multi-Stage Builds",
    },
    {
        "name": "Kubernetes",
        "category": "Cloud & DevOps",
        "aliases": ["kubernetes", "k8s", "helm"],
        "learning_hours": 32,
        "resource": "Kubernetes Official Basics & KodeKloud Labs",
    },
    {
        "name": "AWS",
        "category": "Cloud & DevOps",
        "aliases": ["aws", "amazon web services", "ec2", "s3", "lambda"],
        "learning_hours": 32,
        "resource": "AWS Cloud Practitioner & Solutions Architect Labs",
    },
    {
        "name": "GCP",
        "category": "Cloud & DevOps",
        "aliases": ["gcp", "google cloud", "google cloud platform", "bigquery", "cloud run"],
        "learning_hours": 28,
        "resource": "Google Cloud Skills Boost & Cloud Run Labs",
    },
    {
        "name": "CI/CD",
        "category": "Cloud & DevOps",
        "aliases": ["ci/cd", "cicd", "github actions", "jenkins", "gitlab ci"],
        "learning_hours": 16,
        "resource": "GitHub Actions Official Docs & Pipeline Automation",
    },
    {
        "name": "Git",
        "category": "Engineering Practices",
        "aliases": ["git", "github", "gitlab", "version control"],
        "learning_hours": 10,
        "resource": "Pro Git Book & Learn Git Branching",
    },
    {
        "name": "System Design",
        "category": "Engineering Practices",
        "aliases": ["system design", "microservices", "distributed systems", "scalability"],
        "learning_hours": 35,
        "resource": "System Design Primer (GitHub) & Designing Data-Intensive Apps",
    },
    {
        "name": "Unit Testing",
        "category": "Engineering Practices",
        "aliases": ["unit testing", "jest", "pytest", "vitest", "mocha", "tdd"],
        "learning_hours": 16,
        "resource": "Pytest / Jest Testing Best Practices",
    },
    {
        "name": "Cybersecurity Fundamentals",
        "category": "Security",
        "aliases": ["cybersecurity", "owasp", "oauth", "jwt", "security"],
        "learning_hours": 22,
        "resource": "OWASP Top 10 & PortSwigger Web Security Academy",
    },
    {
        "name": "Agile / Scrum",
        "category": "Product & Collaboration",
        "aliases": ["agile", "scrum", "kanban", "jira"],
        "learning_hours": 8,
        "resource": "Scrum Guide & Agile Engineering Practices",
    },
]

SKILL_BY_NAME: Dict[str, SkillInfo] = {s["name"]: s for s in SKILLS_CATALOG}


class RoleProfile(TypedDict):
    role: str
    category: str
    required_skills: List[str]
    preferred_skills: List[str]
    target_experience_years: float
    salary_band: str
    description: str


ROLE_PROFILES: Dict[str, RoleProfile] = {
    "Full-Stack Software Engineer": {
        "role": "Full-Stack Software Engineer",
        "category": "Software Engineering",
        "required_skills": ["React.js", "JavaScript", "Node.js", "Express.js", "MySQL", "REST APIs", "Git"],
        "preferred_skills": ["TypeScript", "Docker", "Unit Testing", "System Design", "Tailwind CSS"],
        "target_experience_years": 2.0,
        "salary_band": "$85k - $135k / ₹12L - ₹26L",
        "description": "Designs and builds end-to-end web applications across React frontends, Node.js APIs, and relational MySQL databases.",
    },
    "Machine Learning Engineer": {
        "role": "Machine Learning Engineer",
        "category": "AI & ML",
        "required_skills": ["Python", "Machine Learning", "Scikit-learn", "Pandas", "NumPy", "FastAPI", "SQL"],
        "preferred_skills": ["NLP", "PyTorch", "Docker", "LLMs & Prompt Engineering", "Git"],
        "target_experience_years": 2.0,
        "salary_band": "$105k - $165k / ₹16L - ₹35L",
        "description": "Develops, validates, and deploys production ML pipelines, feature stores, and inference APIs.",
    },
    "Applied AI & LLM Engineer": {
        "role": "Applied AI & LLM Engineer",
        "category": "AI & ML",
        "required_skills": ["Python", "NLP", "LLMs & Prompt Engineering", "FastAPI", "Machine Learning", "REST APIs"],
        "preferred_skills": ["PyTorch", "Docker", "React.js", "Redis", "Git"],
        "target_experience_years": 2.0,
        "salary_band": "$110k - $175k / ₹18L - ₹40L",
        "description": "Builds conversational agents, RAG architectures, semantic search, and model evaluation systems.",
    },
    "Data Scientist": {
        "role": "Data Scientist",
        "category": "Data & Analytics",
        "required_skills": ["Python", "Pandas", "NumPy", "Scikit-learn", "Machine Learning", "SQL", "Data Visualization"],
        "preferred_skills": ["MySQL", "NLP", "TensorFlow", "Git"],
        "target_experience_years": 2.0,
        "salary_band": "$95k - $150k / ₹14L - ₹30L",
        "description": "Turns noisy enterprise data into statistical insights, predictive models, and clear business recommendations.",
    },
    "Backend Developer (Node.js / Python)": {
        "role": "Backend Developer (Node.js / Python)",
        "category": "Software Engineering",
        "required_skills": ["Node.js", "Express.js", "Python", "MySQL", "REST APIs", "Git"],
        "preferred_skills": ["FastAPI", "Redis", "Docker", "CI/CD", "Unit Testing", "System Design"],
        "target_experience_years": 2.0,
        "salary_band": "$85k - $140k / ₹12L - ₹28L",
        "description": "Architects resilient APIs, authentication, database schemas, caching, and automated CI/CD services.",
    },
    "Frontend React Engineer": {
        "role": "Frontend React Engineer",
        "category": "Software Engineering",
        "required_skills": ["React.js", "JavaScript", "TypeScript", "HTML5", "CSS3", "Git"],
        "preferred_skills": ["Tailwind CSS", "Next.js", "REST APIs", "Unit Testing"],
        "target_experience_years": 1.5,
        "salary_band": "$80k - $130k / ₹10L - ₹24L",
        "description": "Builds fast, accessible, responsive web interfaces and component libraries.",
    },
    "Cloud & DevOps Engineer": {
        "role": "Cloud & DevOps Engineer",
        "category": "Cloud & DevOps",
        "required_skills": ["Docker", "Kubernetes", "CI/CD", "AWS", "Git", "Python"],
        "preferred_skills": ["GCP", "System Design", "Cybersecurity Fundamentals", "MySQL"],
        "target_experience_years": 3.0,
        "salary_band": "$100k - $160k / ₹15L - ₹32L",
        "description": "Automates cloud infrastructure, container orchestration, observability, and zero-downtime deployments.",
    },
    "Data Analyst": {
        "role": "Data Analyst",
        "category": "Data & Analytics",
        "required_skills": ["SQL", "MySQL", "Python", "Pandas", "Data Visualization"],
        "preferred_skills": ["PostgreSQL", "NumPy", "Git", "Agile / Scrum"],
        "target_experience_years": 1.0,
        "salary_band": "$65k - $105k / ₹8L - ₹18L",
        "description": "Queries relational databases, builds KPI dashboards, and uncovers product and revenue trends.",
    },
}
