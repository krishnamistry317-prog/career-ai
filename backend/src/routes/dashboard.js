import { Router } from "express";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { mlClient } from "../services/mlClient.js";

const router = Router();

router.get("/summary", requireAuth, async (req, res, next) => {
  try {
    const user = await db.findUserById(req.user.id);
    const skills = await db.getUserSkills(req.user.id);
    const latestResume = await db.getLatestResume(req.user.id);
    const latestGap = await db.getLatestSkillGap(req.user.id);
    const gapHistory = await db.getSkillGapHistory(req.user.id);
    const jobs = await db.getAllJobs();
    const savedJobIds = await db.getSavedJobIds(req.user.id);

    const skillNames = skills.map((s) => s.skill_name);
    const exp = Number(latestResume?.experience_years ?? user?.experience_years ?? 1.0);
    const ats = Number(latestResume?.ats_score ?? 70);

    let liveGap = latestGap;
    if (!liveGap) {
      liveGap = await mlClient.predictSkillGap({
        user_skills: skillNames,
        target_role: user?.target_role || "Full-Stack Software Engineer",
        experience_years: exp,
        ats_score: ats,
      });
    }

    const recs = await mlClient.recommendJobs({
      user_skills: skillNames,
      resume_text: latestResume?.raw_text || "",
      experience_years: exp,
      top_k: 4,
      jobs,
    });

    const categoryCounts = {};
    for (const s of skills) {
      const cat = s.category || "Other";
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    }

    return res.json({
      user,
      skills,
      skills_by_category: categoryCounts,
      latest_resume: latestResume,
      skill_gap: liveGap,
      gap_history: gapHistory,
      top_recommendations: recs.recommendations || [],
      saved_jobs_count: savedJobIds.length,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
