import React, { useEffect, useState } from "react";
import {
  Target,
  Cpu,
  Plus,
  X,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { api } from "../api";

export default function SkillGapView({ initialRole, initialSkills, experienceYears, atsScore, onPredicted }) {
  const [roles, setRoles] = useState([]);
  const [catalogSkills, setCatalogSkills] = useState([]);
  const [targetRole, setTargetRole] = useState(initialRole || "Full-Stack Software Engineer");
  const [userSkills, setUserSkills] = useState(initialSkills || []);
  const [skillToAdd, setSkillToAdd] = useState("");
  const [expYears, setExpYears] = useState(experienceYears ?? 1.5);
  const [prediction, setPrediction] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [showMetrics, setShowMetrics] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialRole) setTargetRole(initialRole);
  }, [initialRole]);

  useEffect(() => {
    if (Array.isArray(initialSkills) && initialSkills.length > 0 && userSkills.length === 0) {
      setUserSkills(initialSkills);
    }
  }, [initialSkills]);

  useEffect(() => {
    Promise.all([api.roles(), api.modelMetrics()])
      .then(([rolesRes, metricsRes]) => {
        setRoles(rolesRes.roles || []);
        setCatalogSkills(rolesRes.skills || []);
        setMetrics(metricsRes);
      })
      .catch(() => {});
  }, []);

  async function runPrediction(roleOverride, skillsOverride) {
    setError("");
    setLoading(true);
    try {
      const res = await api.predictSkillGap({
        target_role: roleOverride || targetRole,
        user_skills: skillsOverride || userSkills,
        experience_years: Number(expYears),
        ats_score: Number(atsScore ?? 72),
      });
      setPrediction(res.prediction);
      onPredicted?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    runPrediction(targetRole, userSkills);
  }, []);

  function addSkill(name) {
    const clean = name.trim();
    if (!clean || userSkills.includes(clean)) return;
    const next = [...userSkills, clean];
    setUserSkills(next);
    setSkillToAdd("");
  }

  function removeSkill(name) {
    setUserSkills(userSkills.filter((s) => s !== name));
  }

  const availableToAdd = catalogSkills.filter((s) => !userSkills.includes(s.name));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <Target size={18} /> ML Skill Gap & Readiness Predictor
          </h3>
          {prediction?.model_info && (
            <span className="chip chip-primary mono">
              <Cpu size={13} /> {prediction.model_info.classifier} + {prediction.model_info.regressor}
              {prediction.model_info.roc_auc ? ` (AUC ${prediction.model_info.roc_auc})` : ""}
            </span>
          )}
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="grid-3" style={{ alignItems: "end" }}>
          <div>
            <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: 6 }}>
              Target Career Role
            </label>
            <select
              className="select"
              value={targetRole}
              onChange={(e) => {
                setTargetRole(e.target.value);
                runPrediction(e.target.value, userSkills);
              }}
            >
              {(roles.length ? roles : [{ role: targetRole }]).map((r) => (
                <option key={r.role} value={r.role}>
                  {r.role}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: 6 }}>
              Experience (Years)
            </label>
            <input
              className="input"
              type="number"
              min="0"
              max="20"
              step="0.5"
              value={expYears}
              onChange={(e) => setExpYears(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => runPrediction()}
            disabled={loading}
          >
            {loading ? "Predicting..." : "Run ML Skill Gap Prediction"}
          </button>
        </div>

        <div style={{ marginTop: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
              Your Active Skills ({userSkills.length}) — simulate adding/removing skills & re-run prediction:
            </span>
            <div style={{ display: "flex", gap: 6 }}>
              <select
                className="select"
                style={{ width: 220, padding: "6px 10px", fontSize: "0.82rem" }}
                value={skillToAdd}
                onChange={(e) => setSkillToAdd(e.target.value)}
              >
                <option value="">+ Add skill to simulate...</option>
                {availableToAdd.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name} ({s.category})
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => addSkill(skillToAdd)}
                disabled={!skillToAdd}
              >
                <Plus size={14} /> Add
              </button>
            </div>
          </div>

          <div className="chip-wrap">
            {userSkills.map((sk) => (
              <span key={sk} className="chip chip-accent">
                {sk}
                <button
                  type="button"
                  onClick={() => removeSkill(sk)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "inherit",
                    cursor: "pointer",
                    padding: 0,
                    display: "grid",
                    placeItems: "center",
                  }}
                  title={`Remove ${sk}`}
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>

      {prediction && (
        <>
          <div className="grid-3">
            <div className="card stat-card">
              <div className="stat-label">Predicted Readiness</div>
              <div className="stat-value" style={{ color: "var(--success)" }}>
                {prediction.readiness_score}%
              </div>
              <div className="stat-sub">
                Tier: <strong>{prediction.readiness_tier}</strong> • {prediction.salary_band}
              </div>
            </div>

            <div className="card stat-card">
              <div className="stat-label">Estimated Upskilling Time</div>
              <div className="stat-value" style={{ color: "var(--warning)" }}>
                {prediction.estimated_weeks} weeks
              </div>
              <div className="stat-sub">Predicted by {prediction.model_info?.regressor} (~14 hrs/wk)</div>
            </div>

            <div className="card stat-card">
              <div className="stat-label">Required Skill Coverage</div>
              <div className="stat-value" style={{ color: "var(--accent)" }}>
                {prediction.required_coverage_pct}%
              </div>
              <div className="stat-sub">Preferred bonus coverage: {prediction.preferred_coverage_pct}%</div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Matched vs. Missing Skills</h3>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: 6 }}>
                    Matched Required Skills
                  </div>
                  <div className="chip-wrap">
                    {prediction.matched_skills.required.length ? (
                      prediction.matched_skills.required.map((sk) => (
                        <span key={sk} className="chip chip-success">
                          <CheckCircle2 size={13} /> {sk}
                        </span>
                      ))
                    ) : (
                      <span style={{ color: "var(--text-dim)", fontSize: "0.85rem" }}>None matched yet</span>
                    )}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: 6 }}>
                    Critical Missing Skills (Required)
                  </div>
                  <div className="chip-wrap">
                    {prediction.missing_skills.required.length ? (
                      prediction.missing_skills.required.map((sk) => (
                        <span key={sk} className="chip chip-danger">
                          <AlertTriangle size={13} /> {sk}
                        </span>
                      ))
                    ) : (
                      <span className="chip chip-success">All required skills covered!</span>
                    )}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: 6 }}>
                    Recommended Bonus Skills (Preferred)
                  </div>
                  <div className="chip-wrap">
                    {prediction.missing_skills.preferred.length ? (
                      prediction.missing_skills.preferred.map((sk) => (
                        <span key={sk} className="chip chip-warning">
                          {sk}
                        </span>
                      ))
                    ) : (
                      <span className="chip chip-success">All preferred skills covered!</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <BookOpen size={18} /> Personalized Learning Roadmap
                </h3>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {(prediction.roadmap || []).map((step, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: "1px solid var(--border)",
                      background: "rgba(15, 23, 42, 0.7)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <strong style={{ color: "var(--accent)", fontSize: "0.9rem" }}>{step.phase}</strong>
                      <span className={`chip ${step.priority === "Required" ? "chip-danger" : "chip-primary"}`}>
                        {step.priority} • ~{step.estimated_hours}h
                      </span>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: "0.88rem", marginTop: 6 }}>
                      {step.skills.join(" + ")}
                    </div>
                    <p style={{ margin: "4px 0 6px", fontSize: "0.82rem", color: "var(--text-muted)" }}>
                      {step.focus}
                    </p>
                    <div style={{ fontSize: "0.78rem", color: "#c7d2fe" }}>
                      Resources: {(step.resources || []).join(" | ")}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {metrics && (
        <div className="card">
          <div className="card-header" style={{ marginBottom: showMetrics ? 14 : 0 }}>
            <h3 className="card-title">
              <Cpu size={17} /> ML Model Training & Evaluation Benchmarks ({metrics.dataset_rows} samples)
            </h3>
            <button type="button" className="btn btn-sm" onClick={() => setShowMetrics((v) => !v)}>
              {showMetrics ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              {showMetrics ? "Hide Metrics" : "Inspect Metrics"}
            </button>
          </div>

          {showMetrics && (
            <div className="grid-2">
              <div>
                <div style={{ fontSize: "0.84rem", fontWeight: 600, marginBottom: 8 }}>
                  Readiness Classifier Comparison (Selected: {metrics.readiness_classifier?.selected_model})
                </div>
                <table className="table-simple">
                  <thead>
                    <tr>
                      <th>Model</th>
                      <th>5-Fold CV F1</th>
                      <th>Test Acc</th>
                      <th>ROC-AUC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(metrics.readiness_classifier?.candidates || {}).map(([name, m]) => (
                      <tr key={name}>
                        <td>{name}</td>
                        <td className="mono">{m.cv_f1}</td>
                        <td className="mono">{m.test_accuracy}</td>
                        <td className="mono">{m.test_roc_auc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <div style={{ fontSize: "0.84rem", fontWeight: 600, marginBottom: 8 }}>
                  Upskilling Regressor Comparison (Selected: {metrics.upskilling_regressor?.selected_model})
                </div>
                <table className="table-simple">
                  <thead>
                    <tr>
                      <th>Model</th>
                      <th>CV MAE</th>
                      <th>Test MAE</th>
                      <th>Test R²</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(metrics.upskilling_regressor?.candidates || {}).map(([name, m]) => (
                      <tr key={name}>
                        <td>{name}</td>
                        <td className="mono">{m.cv_mae}w</td>
                        <td className="mono">{m.test_mae_weeks}w</td>
                        <td className="mono">{m.test_r2}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
