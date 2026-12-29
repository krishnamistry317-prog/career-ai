import { Router } from "express";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { mlClient } from "../services/mlClient.js";

const router = Router();

router.get("/history", requireAuth, async (req, res, next) => {
  try {
    const session = await db.getOrCreateChatSession(req.user.id);
    const messages = await db.getChatMessages(session.id);
    return res.json({ session, messages });
  } catch (err) {
    return next(err);
  }
});

router.post("/message", requireAuth, async (req, res, next) => {
  try {
    const content = (req.body?.message || "").trim();
    if (!content) {
      return res.status(400).json({ error: "Message cannot be empty." });
    }

    const session = await db.getOrCreateChatSession(req.user.id, req.body?.session_id);
    const history = await db.getChatMessages(session.id);
    const userMsg = await db.addChatMessage(session.id, "user", content);

    const user = await db.findUserById(req.user.id);
    const latestResume = await db.getLatestResume(req.user.id);
    const skills = await db.getUserSkills(req.user.id);
    const latestGap = await db.getLatestSkillGap(req.user.id);
    const jobs = await db.getAllJobs();

    let topJobs = [];
    try {
      const recRes = await mlClient.recommendJobs({
        user_skills: skills.map((s) => s.skill_name),
        resume_text: latestResume?.raw_text || "",
        experience_years: Number(latestResume?.experience_years ?? user?.experience_years ?? 1.0),
        top_k: 3,
        jobs,
      });
      topJobs = recRes.recommendations || [];
    } catch {
      topJobs = [];
    }

    const context = {
      target_role: user?.target_role || "Full-Stack Software Engineer",
      experience_years: Number(latestResume?.experience_years ?? user?.experience_years ?? 1.0),
      skills: skills.map((s) => s.skill_name),
      ats_score: latestResume?.ats_score ?? null,
      resume_improvements: latestResume?.summary_json?.improvements || [],
      matched_skills: latestGap?.matched_skills?.required || [],
      missing_skills: latestGap?.missing_skills?.required || [],
      top_jobs: topJobs,
    };

    const aiResponse = await mlClient.chat({
      message: content,
      history: history.map((m) => ({ sender: m.sender, content: m.content })),
      context,
    });

    const assistantMsg = await db.addChatMessage(session.id, "assistant", aiResponse.reply, {
      suggestions: aiResponse.suggestions || [],
      engine: aiResponse.engine,
    });

    return res.json({
      session,
      user_message: userMsg,
      assistant_message: assistantMsg,
      suggestions: aiResponse.suggestions || [],
      engine: aiResponse.engine,
    });
  } catch (err) {
    return next(err);
  }
});

router.delete("/history", requireAuth, async (req, res, next) => {
  try {
    const session = await db.getOrCreateChatSession(req.user.id);
    await db.clearChatMessages(session.id);
    return res.json({ cleared: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
