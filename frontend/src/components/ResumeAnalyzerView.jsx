import React, { useRef, useState } from "react";
import { Upload, FileText, CheckCircle2, AlertCircle, Sparkles } from "lucide-react";
import { api } from "../api";

const SAMPLE_FULLSTACK_RESUME = `Aarav Sharma
Email: aarav.sharma@example.com | Phone: +91 98765 43210
GitHub: github.com/aaravsharma | LinkedIn: linkedin.com/in/aaravsharma

SUMMARY
Full-Stack Software Engineer with 2 years of experience building scalable React.js and Node.js web applications backed by MySQL and REST APIs.

EXPERIENCE
Software Engineer | WebPulse Technologies (2024 - 2026)
- Built interactive customer analytics dashboards using React.js, JavaScript, HTML5, and CSS3, serving 15,000+ monthly users.
- Developed Express.js and Node.js REST APIs with MySQL indexing that reduced query latency by 42%.
- Automated unit testing with Jest and collaborated in Agile/Scrum sprints using Git.

PROJECTS
Smart Inventory Tracker
- Implemented backend services with Python, FastAPI, and PostgreSQL; containerized deployments using Docker.

EDUCATION
B.Tech in Computer Science and Engineering (2020 - 2024)

SKILLS
JavaScript, React.js, Node.js, Express.js, MySQL, Python, REST APIs, Git, HTML5, CSS3, Unit Testing`;

const SAMPLE_ML_RESUME = `Priya Nair
priya.nair@example.com | github.com/priyanair | linkedin.com/in/priyanair

SUMMARY
Aspiring Machine Learning Engineer with 1.5 years of experience in Python, Scikit-learn, Pandas, and NLP pipelines.

EXPERIENCE
Data Science Intern -> Junior Analyst | DataCraft Labs (2024 - 2026)
- Trained classification and regression models in Python and Scikit-learn, improving churn prediction F1-score by 18%.
- Built ETL workflows using Pandas, NumPy, and SQL on MySQL databases for 500k+ customer records.
- Created interactive data visualization reports and deployed a FastAPI inference service.

EDUCATION
B.E. in Artificial Intelligence & Data Science (2024)

SKILLS
Python, Machine Learning, Scikit-learn, Pandas, NumPy, SQL, MySQL, FastAPI, NLP, Data Visualization, Git`;

export default function ResumeAnalyzerView({ latestResume, onAnalyzed }) {
  const fileInputRef = useRef(null);
  const [text, setText] = useState(latestResume?.raw_text || "");
  const [analysis, setAnalysis] = useState(latestResume?.summary_json || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setLoading(true);
    try {
      const res = await api.analyzeResumeFile(file);
      setAnalysis(res.analysis);
      setText(res.analysis.raw_text || res.resume?.raw_text || "");
      onAnalyzed?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  }

  async function handleAnalyzeText(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.analyzeResumeText(text, "pasted_resume.txt");
      setAnalysis(res.analysis);
      onAnalyzed?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Upload size={18} /> Upload or Paste Resume
            </h3>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setText(SAMPLE_FULLSTACK_RESUME)}
              >
                Sample Full-Stack
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setText(SAMPLE_ML_RESUME)}
              >
                Sample ML
              </button>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <div
            className="dropzone"
            onClick={() => fileInputRef.current?.click()}
            style={{ marginBottom: 14 }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt"
              style={{ display: "none" }}
              onChange={handleFileSelect}
            />
            <FileText size={28} style={{ color: "var(--accent)", marginBottom: 6 }} />
            <div style={{ fontWeight: 600, fontSize: "0.94rem" }}>
              Click to upload PDF, DOCX, or TXT resume
            </div>
            <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: 4 }}>
              NLP engine extracts skills, experience years, education, and ATS structure
            </div>
          </div>

          <form onSubmit={handleAnalyzeText} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <textarea
              className="textarea"
              placeholder="Or paste your resume text here..."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={loading || text.trim().length < 20}>
              <Sparkles size={16} />
              {loading ? "Analyzing Resume with NLP..." : "Analyze Resume Text"}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">ATS & Readiness Breakdown</h3>
            {analysis && (
              <span className="chip chip-accent mono">
                {analysis.word_count} words • {analysis.experience_years} yrs exp
              </span>
            )}
          </div>

          {!analysis ? (
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
              Upload a file or load one of the sample resumes on the left to inspect ATS scoring, extracted skills, and actionable improvements.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <div
                  style={{
                    width: 88,
                    height: 88,
                    borderRadius: "50%",
                    display: "grid",
                    placeItems: "center",
                    background: `conic-gradient(var(--accent) ${analysis.ats_score * 3.6}deg, rgba(148,163,184,0.16) 0deg)`,
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      width: 70,
                      height: 70,
                      borderRadius: "50%",
                      background: "var(--bg-elevated)",
                      display: "grid",
                      placeItems: "center",
                      fontWeight: 800,
                      fontSize: "1.25rem",
                    }}
                  >
                    {analysis.ats_score}
                  </div>
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                    {analysis.ats_score >= 80
                      ? "Strong ATS-Ready Resume"
                      : analysis.ats_score >= 60
                      ? "Good Foundation — Room to Optimize"
                      : "Needs Key Structural & Skill Upgrades"}
                  </div>
                  <div style={{ fontSize: "0.84rem", color: "var(--text-muted)", marginTop: 4 }}>
                    Education: <strong>{analysis.education_level}</strong> • Metrics detected:{" "}
                    <strong>{analysis.quantified_metrics_count}</strong>
                  </div>
                  <div className="chip-wrap" style={{ marginTop: 8 }}>
                    {analysis.contact?.email && <span className="chip chip-success">Email ✓</span>}
                    {analysis.contact?.github && <span className="chip chip-success">GitHub ✓</span>}
                    {analysis.contact?.linkedin && <span className="chip chip-success">LinkedIn ✓</span>}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                {[
                  ["Skills Coverage", analysis.score_breakdown?.skills_coverage || 0, 35],
                  ["Section Structure", analysis.score_breakdown?.section_structure || 0, 25],
                  ["Impact & Action Verbs", analysis.score_breakdown?.impact_and_verbs || 0, 20],
                  ["Contact & Profile Links", analysis.score_breakdown?.contact_and_links || 0, 15],
                  ["Length Balance", analysis.score_breakdown?.length_balance || 0, 5],
                ].map(([label, val, max]) => (
                  <div key={label}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: 4 }}>
                      <span>{label}</span>
                      <span className="mono">
                        {val}/{max}
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${Math.round((val / max) * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {analysis && (
        <div className="grid-2">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Extracted Skills by Category</h3>
              <span className="chip chip-primary">{analysis.skill_names?.length || 0} skills synced</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {Object.entries(analysis.skills_by_category || {}).map(([category, items]) => (
                <div key={category}>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: 6 }}>{category}</div>
                  <div className="chip-wrap">
                    {items.map((sk) => (
                      <span key={sk} className="chip chip-accent">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Strengths & Improvement Tips</h3>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {(analysis.strengths || []).map((item, i) => (
                <div key={`s-${i}`} style={{ display: "flex", gap: 9, fontSize: "0.88rem", color: "#a7f3d0" }}>
                  <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{item}</span>
                </div>
              ))}
              {(analysis.improvements || []).map((item, i) => (
                <div key={`i-${i}`} style={{ display: "flex", gap: 9, fontSize: "0.88rem", color: "#fde68a" }}>
                  <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
