import React, { useEffect, useState } from "react";
import { Briefcase, Bookmark, MapPin, DollarSign, ArrowRight, Search } from "lucide-react";
import { api } from "../api";

export default function JobRecommendationsView({ onAnalyzeRole }) {
  const [jobs, setJobs] = useState([]);
  const [workMode, setWorkMode] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadRecommendations(mode = workMode) {
    setError("");
    setLoading(true);
    try {
      const res = await api.recommendJobs({ preferred_work_mode: mode, top_k: 12 });
      setJobs(res.recommendations || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRecommendations(workMode);
  }, [workMode]);

  async function handleToggleSave(job) {
    try {
      const res = await api.toggleSaveJob(job.id, job.match_score, job.explanation);
      setJobs((prev) =>
        prev.map((item) => (item.id === job.id ? { ...item, is_saved: res.is_saved } : item))
      );
    } catch (err) {
      setError(err.message);
    }
  }

  const filtered = jobs.filter((j) => {
    if (workMode !== "All" && j.work_mode !== workMode) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      j.title.toLowerCase().includes(q) ||
      j.company.toLowerCase().includes(q) ||
      j.description.toLowerCase().includes(q) ||
      (j.required_skills || []).some((s) => s.toLowerCase().includes(q))
    );
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <Briefcase size={18} /> Hybrid ML Job Recommendations
          </h3>
          <span className="chip chip-primary">TF-IDF Cosine + Skill Overlap + Experience Fit</span>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
            <Search
              size={16}
              style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-dim)" }}
            />
            <input
              className="input"
              style={{ paddingLeft: 36 }}
              placeholder="Filter by title, company, or skill (e.g. Python, React, MySQL)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", gap: 6 }}>
            {["All", "Remote", "Hybrid", "On-site"].map((mode) => (
              <button
                key={mode}
                type="button"
                className={`btn btn-sm ${workMode === mode ? "btn-primary" : ""}`}
                onClick={() => setWorkMode(mode)}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card">Scoring job opportunities against your skill profile...</div>
      ) : (
        <div className="grid-2">
          {filtered.map((job) => (
            <div key={job.id} className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: "1.05rem" }}>{job.title}</h4>
                  <div style={{ fontSize: "0.84rem", color: "var(--text-muted)", marginTop: 3 }}>
                    {job.company}
                  </div>
                </div>
                <span
                  className={`chip ${
                    job.match_score >= 70
                      ? "chip-success"
                      : job.match_score >= 45
                      ? "chip-accent"
                      : "chip-warning"
                  }`}
                >
                  {job.match_score}% Match
                </span>
              </div>

              <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: "0.8rem", color: "var(--text-muted)" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <MapPin size={14} /> {job.location} ({job.work_mode})
                </span>
                {job.salary_min && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <DollarSign size={14} /> ${Math.round(job.salary_min / 1000)}k - ${Math.round(job.salary_max / 1000)}k
                  </span>
                )}
                <span>
                  Exp: {job.experience_min}-{job.experience_max} yrs
                </span>
              </div>

              <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-muted)", lineHeight: 1.5 }}>
                {job.description}
              </p>

              <div
                style={{
                  padding: "9px 11px",
                  borderRadius: 9,
                  background: "rgba(99, 102, 241, 0.09)",
                  border: "1px solid rgba(99, 102, 241, 0.25)",
                  fontSize: "0.82rem",
                  color: "#c7d2fe",
                }}
              >
                {job.explanation}
              </div>

              <div className="chip-wrap">
                {(job.matched_skills || []).map((sk) => (
                  <span key={`m-${sk}`} className="chip chip-success">
                    {sk} ✓
                  </span>
                ))}
                {(job.missing_required_skills || []).map((sk) => (
                  <span key={`x-${sk}`} className="chip chip-danger">
                    {sk} (Gap)
                  </span>
                ))}
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginTop: "auto", paddingTop: 6 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${job.is_saved ? "btn-primary" : ""}`}
                  onClick={() => handleToggleSave(job)}
                >
                  <Bookmark size={14} />
                  {job.is_saved ? "Saved" : "Save Job"}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onAnalyzeRole(job.role_category || job.title)}
                >
                  Analyze Gap <ArrowRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
