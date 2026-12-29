-- CareerAI Seed Data for MySQL 8.0+
USE career_ai;

-- Demo user (password: demo1234 -> bcrypt placeholder; Node backend creates demo user with real bcrypt hash)
INSERT IGNORE INTO users (id, full_name, email, password_hash, target_role, experience_years, location)
VALUES
  (1, 'Aarav Sharma', 'demo@careerai.dev', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Full-Stack Software Engineer', 2.0, 'Bengaluru / Remote');

-- Core Skills Taxonomy
INSERT IGNORE INTO skills (name, category, description) VALUES
  ('Python', 'Programming Languages', 'General-purpose language for backend, data science, and ML'),
  ('JavaScript', 'Programming Languages', 'Core language for frontend and Node.js backend development'),
  ('TypeScript', 'Programming Languages', 'Typed superset of JavaScript for scalable web apps'),
  ('SQL', 'Databases', 'Relational database querying and schema design'),
  ('MySQL', 'Databases', 'Open-source relational database management system'),
  ('PostgreSQL', 'Databases', 'Advanced open-source relational database'),
  ('MongoDB', 'Databases', 'Document-oriented NoSQL database'),
  ('Redis', 'Databases', 'In-memory key-value data store and caching engine'),
  ('React.js', 'Frontend', 'Component-based library for interactive web UIs'),
  ('Next.js', 'Frontend', 'React framework for SSR and full-stack web apps'),
  ('HTML5', 'Frontend', 'Semantic web markup language'),
  ('CSS3', 'Frontend', 'Web styling, Flexbox, Grid, and responsive design'),
  ('Tailwind CSS', 'Frontend', 'Utility-first CSS framework'),
  ('Node.js', 'Backend', 'JavaScript runtime for scalable network and API services'),
  ('Express.js', 'Backend', 'Minimalist Node.js web framework for REST APIs'),
  ('FastAPI', 'Backend', 'High-performance Python async web framework'),
  ('Django', 'Backend', 'Batteries-included Python web framework'),
  ('REST APIs', 'Backend', 'Design and implementation of RESTful web services'),
  ('GraphQL', 'Backend', 'Typed query language and runtime for APIs'),
  ('Machine Learning', 'AI & ML', 'Supervised, unsupervised learning, and predictive modeling'),
  ('Scikit-learn', 'AI & ML', 'Python ML library for classification, regression, and clustering'),
  ('Pandas', 'AI & ML', 'Data manipulation and analysis library in Python'),
  ('NumPy', 'AI & ML', 'Numerical computing with multi-dimensional arrays'),
  ('TensorFlow', 'AI & ML', 'Deep learning framework for neural networks'),
  ('PyTorch', 'AI & ML', 'Dynamic deep learning and research framework'),
  ('NLP', 'AI & ML', 'Natural language processing and text analytics'),
  ('LLMs & Prompt Engineering', 'AI & ML', 'Building applications with large language models and RAG'),
  ('Data Visualization', 'Data & Analytics', 'Storytelling with charts, dashboards, and BI tools'),
  ('Docker', 'Cloud & DevOps', 'Containerization for reproducible app deployments'),
  ('Kubernetes', 'Cloud & DevOps', 'Container orchestration and autoscaling'),
  ('AWS', 'Cloud & DevOps', 'Amazon Web Services cloud infrastructure'),
  ('GCP', 'Cloud & DevOps', 'Google Cloud Platform infrastructure and data services'),
  ('CI/CD', 'Cloud & DevOps', 'Automated testing, build, and deployment pipelines'),
  ('Git', 'Engineering Practices', 'Distributed version control and collaboration'),
  ('System Design', 'Engineering Practices', 'Scalable distributed architecture and trade-offs'),
  ('Unit Testing', 'Engineering Practices', 'Automated testing with Jest, Pytest, or Vitest'),
  ('Cybersecurity Fundamentals', 'Security', 'OWASP Top 10, authentication, and secure coding'),
  ('Agile / Scrum', 'Product & Collaboration', 'Iterative delivery and sprint planning');

-- Jobs Catalog
INSERT IGNORE INTO jobs (id, title, company, role_category, location, work_mode, experience_min, experience_max, salary_min, salary_max, description) VALUES
  (1, 'Full-Stack Software Engineer', 'NovaCloud Systems', 'Full-Stack Software Engineer', 'Bengaluru, India', 'Hybrid', 1.0, 4.0, 18000, 34000, 'Build responsive React.js interfaces, Node.js/Express REST APIs, and optimize MySQL relational queries for SaaS workflows.'),
  (2, 'Junior AI & ML Engineer', 'InsightPulse AI', 'Machine Learning Engineer', 'Remote', 'Remote', 0.0, 3.0, 20000, 38000, 'Train and deploy Scikit-learn and NLP models in Python with FastAPI microservices, feature pipelines, and LLM integrations.'),
  (3, 'Python Backend & Data Engineer', 'FinStream Analytics', 'Backend Developer', 'Hyderabad, India', 'Hybrid', 1.0, 4.0, 17000, 32000, 'Design high-throughput FastAPI services, SQL/MySQL data pipelines, and containerized Docker deployments.'),
  (4, 'Frontend React Developer', 'PixelForge Studio', 'Frontend Developer', 'Pune, India', 'Remote', 0.5, 3.0, 14000, 26000, 'Craft accessible React.js and TypeScript web applications with Tailwind CSS, state management, and unit tests.'),
  (5, 'Data Scientist - Predictive Analytics', 'QuantLeap Labs', 'Data Scientist', 'Bengaluru, India', 'Hybrid', 1.0, 4.0, 22000, 42000, 'Perform exploratory data analysis with Pandas and NumPy, build regression and classification models in Scikit-learn, and communicate insights.'),
  (6, 'Node.js API Engineer', 'CartWave Commerce', 'Backend Developer', 'Mumbai, India', 'On-site', 1.5, 4.5, 18000, 35000, 'Architect scalable Node.js and Express.js microservices backed by MySQL and Redis caching with CI/CD automation.'),
  (7, 'Applied NLP & LLM Engineer', 'SynthMind Technologies', 'AI Engineer', 'Remote', 'Remote', 1.0, 4.0, 25000, 48000, 'Build conversational AI assistants, semantic search, and prompt evaluation pipelines using Python, FastAPI, PyTorch, and LLMs.'),
  (8, 'Cloud & DevOps Engineer', 'ScaleGrid Infra', 'Cloud & DevOps Engineer', 'Chennai, India', 'Hybrid', 2.0, 5.0, 22000, 44000, 'Automate CI/CD pipelines, manage Docker and Kubernetes clusters on AWS/GCP, and ensure high availability.'),
  (9, 'Associate Data Analyst', 'MetricBridge Consulting', 'Data Analyst', 'Delhi NCR, India', 'Hybrid', 0.0, 2.0, 11000, 20000, 'Write complex SQL queries on MySQL/PostgreSQL, analyze business KPIs in Python/Pandas, and create executive visualizations.'),
  (10, 'Full-Stack TypeScript & Python Engineer', 'Veloce HealthTech', 'Full-Stack Software Engineer', 'Remote', 'Remote', 2.0, 5.0, 26000, 50000, 'Lead end-to-end product features across Next.js/React, Node.js, Python ML endpoints, and MySQL with strong system design.');

-- Job Skill Requirements
INSERT IGNORE INTO job_skills (job_id, skill_id, importance, weight)
SELECT 1, id, 'required', 1.00 FROM skills WHERE name IN ('React.js', 'Node.js', 'Express.js', 'MySQL', 'JavaScript', 'REST APIs', 'Git')
UNION ALL
SELECT 1, id, 'preferred', 0.60 FROM skills WHERE name IN ('TypeScript', 'Docker', 'Unit Testing')
UNION ALL
SELECT 2, id, 'required', 1.00 FROM skills WHERE name IN ('Python', 'Machine Learning', 'Scikit-learn', 'Pandas', 'NumPy', 'FastAPI')
UNION ALL
SELECT 2, id, 'preferred', 0.65 FROM skills WHERE name IN ('NLP', 'LLMs & Prompt Engineering', 'Docker', 'SQL')
UNION ALL
SELECT 3, id, 'required', 1.00 FROM skills WHERE name IN ('Python', 'FastAPI', 'SQL', 'MySQL', 'REST APIs', 'Docker')
UNION ALL
SELECT 3, id, 'preferred', 0.60 FROM skills WHERE name IN ('Redis', 'Unit Testing', 'CI/CD', 'AWS')
UNION ALL
SELECT 4, id, 'required', 1.00 FROM skills WHERE name IN ('React.js', 'JavaScript', 'TypeScript', 'HTML5', 'CSS3', 'Git')
UNION ALL
SELECT 4, id, 'preferred', 0.60 FROM skills WHERE name IN ('Tailwind CSS', 'Next.js', 'Unit Testing')
UNION ALL
SELECT 5, id, 'required', 1.00 FROM skills WHERE name IN ('Python', 'Pandas', 'NumPy', 'Scikit-learn', 'Machine Learning', 'SQL', 'Data Visualization')
UNION ALL
SELECT 5, id, 'preferred', 0.60 FROM skills WHERE name IN ('NLP', 'TensorFlow', 'Git')
UNION ALL
SELECT 6, id, 'required', 1.00 FROM skills WHERE name IN ('Node.js', 'Express.js', 'JavaScript', 'MySQL', 'REST APIs', 'Git')
UNION ALL
SELECT 6, id, 'preferred', 0.65 FROM skills WHERE name IN ('Redis', 'Docker', 'CI/CD', 'System Design')
UNION ALL
SELECT 7, id, 'required', 1.00 FROM skills WHERE name IN ('Python', 'NLP', 'LLMs & Prompt Engineering', 'FastAPI', 'Machine Learning')
UNION ALL
SELECT 7, id, 'preferred', 0.65 FROM skills WHERE name IN ('PyTorch', 'Docker', 'REST APIs', 'Git')
UNION ALL
SELECT 8, id, 'required', 1.00 FROM skills WHERE name IN ('Docker', 'Kubernetes', 'CI/CD', 'AWS', 'Git')
UNION ALL
SELECT 8, id, 'preferred', 0.65 FROM skills WHERE name IN ('GCP', 'Python', 'System Design', 'Cybersecurity Fundamentals')
UNION ALL
SELECT 9, id, 'required', 1.00 FROM skills WHERE name IN ('SQL', 'MySQL', 'Python', 'Pandas', 'Data Visualization')
UNION ALL
SELECT 9, id, 'preferred', 0.55 FROM skills WHERE name IN ('PostgreSQL', 'NumPy', 'Git')
UNION ALL
SELECT 10, id, 'required', 1.00 FROM skills WHERE name IN ('React.js', 'TypeScript', 'Node.js', 'Python', 'MySQL', 'System Design')
UNION ALL
SELECT 10, id, 'preferred', 0.65 FROM skills WHERE name IN ('Next.js', 'Docker', 'AWS', 'Unit Testing');
