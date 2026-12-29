import React from "react";
import {
  LayoutDashboard,
  FileSearch,
  Target,
  Briefcase,
  Bot,
  Sparkles,
  LogOut,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Overview", icon: LayoutDashboard },
  { id: "resume", label: "Resume Analyzer", icon: FileSearch },
  { id: "skill-gap", label: "ML Skill Gap", icon: Target },
  { id: "jobs", label: "Job Matches", icon: Briefcase },
  { id: "chat", label: "AI Career Coach", icon: Bot },
];

export default function Sidebar({ activeTab, onSelectTab, user, onLogout }) {
  return (
    <aside className="sidebar">
      <div>
        <div className="brand">
          <div className="brand-icon">
            <Sparkles size={20} />
          </div>
          <div>
            <h1>CareerAI</h1>
            <span>ML Career Guidance</span>
          </div>
        </div>

        <nav className="nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-btn ${activeTab === item.id ? "active" : ""}`}
                onClick={() => onSelectTab(item.id)}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-footer">
        {user && (
          <div className="user-pill">
            <div className="user-pill-name">{user.full_name}</div>
            <div className="user-pill-role">{user.target_role || "Career Explorer"}</div>
          </div>
        )}
        <button type="button" className="btn btn-ghost btn-sm" onClick={onLogout}>
          <LogOut size={15} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
