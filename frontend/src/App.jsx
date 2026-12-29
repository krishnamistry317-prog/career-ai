import React, { useEffect, useState } from "react";
import { api, getStoredToken, setStoredToken } from "./api";
import AuthModal from "./components/AuthModal";
import ChatbotView from "./components/ChatbotView";
import DashboardView from "./components/DashboardView";
import JobRecommendationsView from "./components/JobRecommendationsView";
import ResumeAnalyzerView from "./components/ResumeAnalyzerView";
import Sidebar from "./components/Sidebar";
import SkillGapView from "./components/SkillGapView";

const TAB_HEADERS = {
  dashboard: {
    title: "Career Intelligence Overview",
    subtitle: "Your live ATS score, ML readiness prediction, and top job recommendations.",
  },
  resume: {
    title: "NLP Resume Analyzer",
    subtitle: "Extract skills, evaluate ATS structure, and receive targeted resume feedback.",
  },
  "skill-gap": {
    title: "ML Skill Gap Predictor",
    subtitle: "Trained classification & regression models predict readiness and upskilling timelines.",
  },
  jobs: {
    title: "Hybrid Job Recommendations",
    subtitle: "TF-IDF semantic matching combined with weighted skill overlap and experience fit.",
  },
  chat: {
    title: "AI Career Guidance Coach",
    subtitle: "Personalized career advice grounded in your resume, gaps, and matched roles.",
  },
};

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [health, setHealth] = useState(null);
  const [selectedRoleForGap, setSelectedRoleForGap] = useState(null);

  async function refreshHealth() {
    try {
      const h = await api.health();
      setHealth(h);
    } catch {
      setHealth(null);
    }
  }

  async function refreshSummary() {
    setLoadingSummary(true);
    try {
      const data = await api.dashboardSummary();
      setSummary(data);
      if (data.user) setUser(data.user);
    } catch {
      // ignore
    } finally {
      setLoadingSummary(false);
    }
  }

  useEffect(() => {
    refreshHealth();
    const token = getStoredToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    api
      .me()
      .then((res) => {
        setUser(res.user);
        return refreshSummary();
      })
      .catch(() => {
        setStoredToken(null);
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  function handleAuthenticated(loggedInUser) {
    setUser(loggedInUser);
    refreshSummary();
  }

  function handleLogout() {
    setStoredToken(null);
    setUser(null);
    setSummary(null);
  }

  if (checkingAuth) {
    return (
      <div className="auth-screen">
        <div className="card">Connecting to CareerAI services...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthModal onAuthenticated={handleAuthenticated} />;
  }

  const header = TAB_HEADERS[activeTab] || TAB_HEADERS.dashboard;
  const skillNames = (summary?.skills || []).map((s) => s.skill_name);

  return (
    <div className="app-shell">
      <Sidebar activeTab={activeTab} onSelectTab={setActiveTab} user={user} onLogout={handleLogout} />

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-title">
            <h2>{header.title}</h2>
            <p>{header.subtitle}</p>
          </div>
          <div className="status-pills">
            <span className="status-pill">
              <span className={`status-dot ${health?.ml_service?.status === "ok" ? "" : "warn"}`} />
              ML: {health?.ml_service?.selected_classifier || "Connecting..."}
            </span>
            <span className="status-pill">
              <span className={`status-dot ${health?.database_mode === "mysql" ? "" : "warn"}`} />
              DB: {health?.database_mode === "mysql" ? "MySQL Connected" : "Local Fallback Store"}
            </span>
          </div>
        </header>

        <main className="content-wrap">
          {activeTab === "dashboard" && (
            <DashboardView summary={summary} loading={loadingSummary} onNavigate={setActiveTab} />
          )}
          {activeTab === "resume" && (
            <ResumeAnalyzerView
              latestResume={summary?.latest_resume}
              onAnalyzed={() => {
                refreshSummary();
              }}
            />
          )}
          {activeTab === "skill-gap" && (
            <SkillGapView
              initialRole={selectedRoleForGap || user?.target_role}
              initialSkills={skillNames}
              experienceYears={summary?.latest_resume?.experience_years ?? user?.experience_years}
              atsScore={summary?.latest_resume?.ats_score}
              onPredicted={() => {
                refreshSummary();
              }}
            />
          )}
          {activeTab === "jobs" && (
            <JobRecommendationsView
              onAnalyzeRole={(roleName) => {
                setSelectedRoleForGap(roleName);
                setActiveTab("skill-gap");
              }}
            />
          )}
          {activeTab === "chat" && (
            <ChatbotView skillsCount={skillNames.length} targetRole={user?.target_role} />
          )}
        </main>
      </div>
    </div>
  );
}
