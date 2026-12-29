const TOKEN_KEY = "careerai_token";

function resolveApiBase() {
  const raw = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/$/, "");
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://${raw}`;
}

const API_BASE = resolveApiBase();

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}/api${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  health: () => request("/health"),
  demoLogin: () => request("/auth/demo", { method: "POST" }),
  login: (email, password) =>
    request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (payload) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  me: () => request("/auth/me"),
  updateProfile: (payload) =>
    request("/auth/me", { method: "PATCH", body: JSON.stringify(payload) }),

  dashboardSummary: () => request("/dashboard/summary"),

  analyzeResumeFile: (file) => {
    const form = new FormData();
    form.append("file", file);
    return request("/resumes/analyze", { method: "POST", body: form });
  },
  analyzeResumeText: (text, file_name = "pasted_resume.txt") =>
    request("/resumes/analyze", {
      method: "POST",
      body: JSON.stringify({ text, file_name }),
    }),
  latestResume: () => request("/resumes/latest"),

  roles: () => request("/skill-gap/roles"),
  modelMetrics: () => request("/skill-gap/metrics"),
  predictSkillGap: (payload) =>
    request("/skill-gap/predict", { method: "POST", body: JSON.stringify(payload) }),
  skillGapHistory: () => request("/skill-gap/history"),

  recommendJobs: (payload = {}) =>
    request("/jobs/recommend", { method: "POST", body: JSON.stringify(payload) }),
  toggleSaveJob: (jobId, match_score, explanation) =>
    request(`/jobs/${jobId}/save`, {
      method: "POST",
      body: JSON.stringify({ match_score, explanation }),
    }),

  chatHistory: () => request("/chat/history"),
  sendChatMessage: (message, session_id) =>
    request("/chat/message", {
      method: "POST",
      body: JSON.stringify({ message, session_id }),
    }),
  clearChat: () => request("/chat/history", { method: "DELETE" }),
};
