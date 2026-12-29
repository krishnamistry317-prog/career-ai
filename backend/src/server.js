import cors from "cors";
import express from "express";
import { config } from "./config.js";
import { getDbMode, initDb } from "./db.js";
import authRoutes from "./routes/auth.js";
import chatRoutes from "./routes/chat.js";
import dashboardRoutes from "./routes/dashboard.js";
import jobsRoutes from "./routes/jobs.js";
import resumesRoutes from "./routes/resumes.js";
import skillGapRoutes from "./routes/skillGap.js";
import { mlClient } from "./services/mlClient.js";

const app = express();

app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", async (_req, res) => {
  let mlStatus = { status: "unavailable" };
  try {
    mlStatus = await mlClient.health();
  } catch (err) {
    mlStatus = { status: "unreachable", detail: err.message };
  }
  res.json({
    status: "ok",
    service: "careerai-backend",
    database_mode: getDbMode(),
    ml_service: mlStatus,
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/resumes", resumesRoutes);
app.use("/api/skill-gap", skillGapRoutes);
app.use("/api/jobs", jobsRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.use((err, _req, res, _next) => {
  const status = err.response?.status || err.status || 500;
  const message =
    err.response?.data?.detail ||
    err.response?.data?.error ||
    err.message ||
    "Internal server error";
  console.error("[CareerAI API Error]", status, message);
  res.status(status).json({ error: message });
});

async function start() {
  await initDb();
  app.listen(config.port, () => {
    console.log(`[CareerAI API] Running on http://127.0.0.1:${config.port} (DB: ${getDbMode()})`);
  });
}

start().catch((err) => {
  console.error("Failed to start CareerAI backend:", err);
  process.exit(1);
});
