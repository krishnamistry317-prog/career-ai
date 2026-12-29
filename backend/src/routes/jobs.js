import { Router } from "express";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { mlClient } from "../services/mlClient.js";

const router = Router();

router.get("/", async (_req, res, next) => {
  try {
    const jobs = await db.getAllJobs();
    return res.json({ jobs });
  } catch (err) {
    return next(err);
  }
});

router.post("/recommend", requireAuth, async (req, res, next) => {
  try {
    const user = await db.findUserById(req.user.id);
    const latestResume = await db.getLatestResume(req.user.id);
    const dbSkills = await db.getUserSkills(req.user.id);
    const jobs = await db.getAllJobs();
    const savedIds = new Set(await db.getSavedJobIds(req.user.id));

    const user_skills = Array.isArray(req.body?.user_skills)
      ? req.body.user_skills
      : dbSkills.map((s) => s.skill_name);
    const experience_years =
      req.body?.experience_years !== undefined
        ? Number(req.body.experience_years)
        : Number(latestResume?.experience_years ?? user?.experience_years ?? 1.0);
    const preferred_work_mode = req.body?.preferred_work_mode || "All";

    const result = await mlClient.recommendJobs({
      user_skills,
      resume_text: latestResume?.raw_text || "",
      experience_years,
      preferred_work_mode,
      top_k: Number(req.body?.top_k || 10),
      jobs,
    });

    const recommendations = (result.recommendations || []).map((job) => ({
      ...job,
      is_saved: savedIds.has(job.id),
    }));

    return res.json({ recommendations, count: recommendations.length });
  } catch (err) {
    return next(err);
  }
});

router.post("/:jobId/save", requireAuth, async (req, res, next) => {
  try {
    const jobId = Number(req.params.jobId);
    const is_saved = await db.toggleSavedJob(
      req.user.id,
      jobId,
      Number(req.body?.match_score || 0),
      req.body?.explanation || ""
    );
    return res.json({ job_id: jobId, is_saved });
  } catch (err) {
    return next(err);
  }
});

export default router;
