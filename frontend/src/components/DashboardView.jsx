import React from "react";
import {
  FileText,
  Gauge,
  Clock,
  Briefcase,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from "lucide-react";

export default function DashboardView({ summary, loading, onNavigate }) {
  if (loading && !summary) {
    return <div className="card">Loading your CareerAI intelligence dashboard...</div>;
  }

  const resume = summary?.latest_resume;
  const gap = summary?.skill_gap;
  const skills = summary?.skills || [];
  const categories = summary?.skills_by_category || {};
  const topJobs = summary?.top_recommendations || [];
  const topMatch = topJobs[0];

  const maxCatCount = Math.max(1, ...Object.values(categories));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="grid-4">
        <div className="card stat-card">
          <div className="stat-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <FileText size={14} /> Resume ATS Score
          </div>
          <div className="stat-value" style={{ color: "var(--accent)" }}>
            {resume ? `${resume.ats_score}/100` : "Not Analyzed"}
          </div>
          <div className="stat-sub">
            {resume ? `${resume.file_name} • ${resume.experience_years} yrs exp` : "Upload a resume to score"}
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Gauge size={14} /> ML Role Readiness
          </div>
          <div className="stat-value" style={{ color: "var(--success)" }}>
            {gap ? `${gap.readiness_score}%` : "--"}
          </div>
          <div className="stat-sub">
            {gap ? `${gap.readiness_tier} for ${gap.target_role}` : "Run skill gap analysis"}
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Clock size={14} /> Est. Upskilling Time
          </div>
          <div className="stat-value" style={{ color: "var(--warning)" }}>
            {gap ? `${gap.estimated_weeks} wks` : "--"}
          </div>
          <div className="stat-sub">
            {gap?.missing_skills?.required?.length
              ? `${gap.missing_skills.required.length} critical skills to learn`
              : "All core role skills covered"}
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Briefcase size={14} /> Top Job Fit
          </div>
          <div className="stat-value" style={{ color: "#a5b4fc" }}>
            {topMatch ? `${topMatch.match_score}%` : "--"}
          </div>
          <div className="stat-sub">
            {topMatch ? `${topMatch.title} (${topMatch.company})` : "No job matches yet"}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Your Detected Skills ({skills.length})</h3>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate("resume")}>
              Update via Resume <ArrowRight size={14} />
            </button>
          </div>
          {Object.keys(categories).length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
              No skills detected yet. Upload your resume or add skills in the ML Skill Gap tab.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {Object.entries(categories).map(([cat, count]) => (
                <div key={cat}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem", marginBottom: 5 }}>
                    <span>{cat}</span>
                    <span className="mono" style={{ color: "var(--accent)" }}>
                      {count}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.round((count / maxCatCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="chip-wrap" style={{ marginTop: 16 }}>
            {skills.slice(0, 14).map((s) => (
              <span key={s.skill_name} className="chip chip-primary">
                {s.skill_name}
              </span>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Skill Gap Snapshot</h3>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate("skill-gap")}>
              Full ML Predictor <ArrowRight size={14} />
            </button>
          </div>

          {gap ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: 8 }}>
                  Matched Required Skills
                </div>
                <div className="chip-wrap">
                  {(gap.matched_skills?.required || []).length ? (
                    gap.matched_skills.required.map((sk) => (
                      <span key={sk} className="chip chip-success">
                        <CheckCircle2 size={13} /> {sk}
                      </span>
                    ))
                  ) : (
                    <span style={{ color: "var(--text-dim)", fontSize: "0.85rem" }}>None yet</span>
                  )}
                </div>
              </div>

              <div>
                <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: 8 }}>
                  Priority Missing Skills
                </div>
                <div className="chip-wrap">
                  {(gap.missing_skills?.required || []).length ? (
                    gap.missing_skills.required.map((sk) => (
                      <span key={sk} className="chip chip-danger">
                        <AlertTriangle size={13} /> {sk}
                      </span>
                    ))
                  ) : (
                    <span className="chip chip-success">Zero critical gaps!</span>
                  )}
                </div>
              </div>

              <div
                style={{
                  marginTop: 4,
                  padding: 12,
                  borderRadius: 10,
                  background: "rgba(99, 102, 241, 0.1)",
                  border: "1px solid rgba(99, 102, 241, 0.28)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <div style={{ fontSize: "0.86rem" }}>
                  <strong style={{ color: "#c7d2fe" }}>Need a study plan?</strong> Ask CareerAI Coach to tailor a 4-week schedule.
                </div>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate("chat")}>
                  <Sparkles size={14} /> Ask Coach
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Top Recommended Roles</h3>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate("jobs")}>
            Explore All Matches <ArrowRight size={14} />
          </button>
        </div>
        <div className="grid-2">
          {topJobs.map((job) => (
            <div
              key={job.id}
              style={{
                padding: 14,
                borderRadius: 12,
                border: "1px solid var(--border)",
                background: "rgba(15, 23, 42, 0.65)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{job.title}</div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    {job.company} • {job.location} ({job.work_mode})
                  </div>
                </div>
                <span className="chip chip-accent">{job.match_score}% Match</span>
              </div>
              <p style={{ margin: "8px 0 0", fontSize: "0.82rem", color: "var(--text-muted)" }}>{job.explanation}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
