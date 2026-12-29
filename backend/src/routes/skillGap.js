import { Router } from "express";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { mlClient } from "../services/mlClient.js";

const router = Router();

router.get("/roles", async (_req, res, next) => {
  try {
    const data = await mlClient.roles();
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.get("/metrics", async (_req, res, next) => {
  try {
    const metrics = await mlClient.modelMetrics();
    return res.json(metrics);
  } catch (err) {
    return next(err);
  }
});

router.post("/predict", requireAuth, async (req, res, next) => {
  try {
    const user = await db.findUserById(req.user.id);
    const latestResume = await db.getLatestResume(req.user.id);
    const dbSkills = await db.getUserSkills(req.user.id);

    const target_role = req.body?.target_role || user?.target_role || "Full-Stack Software Engineer";
    const user_skills = Array.isArray(req.body?.user_skills)
      ? req.body.user_skills
      : dbSkills.map((s) => s.skill_name);
    const experience_years =
      req.body?.experience_years !== undefined
        ? Number(req.body.experience_years)
        : Number(latestResume?.experience_years ?? user?.experience_years ?? 1.0);
    const ats_score =
      req.body?.ats_score !== undefined
        ? Number(req.body.ats_score)
        : Number(latestResume?.ats_score ?? 70);

    const prediction = await mlClient.predictSkillGap({
      user_skills,
      target_role,
      experience_years,
      ats_score,
    });

    await db.updateUser(req.user.id, { target_role });
    const saved = await db.saveSkillGapAnalysis(req.user.id, prediction);

    return res.json({ prediction, saved_id: saved.id });
  } catch (err) {
    return next(err);
  }
});

router.get("/history", requireAuth, async (req, res, next) => {
  try {
    const latest = await db.getLatestSkillGap(req.user.id);
    const history = await db.getSkillGapHistory(req.user.id);
    return res.json({ latest, history });
  } catch (err) {
    return next(err);
  }
});

export default router;
