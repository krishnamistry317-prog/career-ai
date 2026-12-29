import React, { useState } from "react";
import { Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
import { api, setStoredToken } from "../api";

export default function AuthModal({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [targetRole, setTargetRole] = useState("Full-Stack Software Engineer");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data =
        mode === "login"
          ? await api.login(email, password)
          : await api.register({ full_name: fullName, email, password, target_role: targetRole });
      setStoredToken(data.token);
      onAuthenticated(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDemo() {
    setError("");
    setLoading(true);
    try {
      const data = await api.demoLogin();
      setStoredToken(data.token);
      onAuthenticated(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand" style={{ padding: "0 0 18px" }}>
          <div className="brand-icon">
            <Sparkles size={20} />
          </div>
          <div>
            <h1>CareerAI</h1>
            <span>Intelligent Career Guidance Platform</span>
          </div>
        </div>

        <p style={{ margin: "0 0 18px", color: "var(--text-muted)", fontSize: "0.9rem", lineHeight: 1.5 }}>
          Analyze your resume with NLP, predict skill gaps with trained ML models, discover ranked job matches, and chat with your AI career coach.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: "100%", marginBottom: 16, padding: "11px 16px" }}
          onClick={handleDemo}
          disabled={loading}
        >
          <ShieldCheck size={17} />
          Continue with Demo Account (One-Click)
          <ArrowRight size={16} />
        </button>

        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          <button
            type="button"
            className={`btn btn-sm ${mode === "login" ? "btn-primary" : ""}`}
            style={{ flex: 1 }}
            onClick={() => setMode("login")}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === "register" ? "btn-primary" : ""}`}
            style={{ flex: 1 }}
            onClick={() => setMode("register")}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 11 }}>
          {mode === "register" && (
            <>
              <input
                className="input"
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <select
                className="select"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
              >
                <option value="Full-Stack Software Engineer">Full-Stack Software Engineer</option>
                <option value="Machine Learning Engineer">Machine Learning Engineer</option>
                <option value="Applied AI & LLM Engineer">Applied AI & LLM Engineer</option>
                <option value="Data Scientist">Data Scientist</option>
                <option value="Backend Developer (Node.js / Python)">Backend Developer (Node.js / Python)</option>
                <option value="Frontend React Engineer">Frontend React Engineer</option>
                <option value="Cloud & DevOps Engineer">Cloud & DevOps Engineer</option>
                <option value="Data Analyst">Data Analyst</option>
              </select>
            </>
          )}
          <input
            className="input"
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className="input"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit" className="btn" disabled={loading}>
            {loading ? "Please wait..." : mode === "login" ? "Sign In with Email" : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
