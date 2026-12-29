import dotenv from "dotenv";

dotenv.config();

function normalizeBaseUrl(rawUrl, fallback) {
  const cleaned = (rawUrl || fallback).trim().replace(/\/$/, "");
  if (!cleaned) return fallback;
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  return `https://${cleaned}`;
}

export const config = {
  port: Number(process.env.PORT || 5000),
  mlServiceUrl: normalizeBaseUrl(process.env.ML_SERVICE_URL, "http://127.0.0.1:8001"),
  jwtSecret: process.env.JWT_SECRET || "careerai-dev-secret-change-in-production",
  corsOrigin: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim()).filter(Boolean)
    : true,
  db: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "career_ai",
    useMysql: process.env.DB_USE_MYSQL || "auto",
  },
};
