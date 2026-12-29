import { Router } from "express";
import multer from "multer";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { mlClient } from "../services/mlClient.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.post("/analyze", requireAuth, upload.single("file"), async (req, res, next) => {
  try {
    let analysis;
    let rawText = req.body?.text || "";
    let fileName = req.body?.file_name || "pasted_resume.txt";

    if (req.file) {
      analysis = await mlClient.analyzeResumeFile(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );
      rawText = analysis.raw_text || analysis.preview_text || "";
      fileName = req.file.originalname;
    } else {
      if (!rawText || rawText.trim().length < 20) {
        return res.status(400).json({ error: "Provide a PDF/DOCX/TXT file or at least 20 characters of resume text." });
      }
      analysis = await mlClient.analyzeResumeText(rawText, fileName);
    }

    const saved = await db.saveResume(req.user.id, {
      file_name: fileName,
      raw_text: rawText,
      ats_score: analysis.ats_score,
      experience_years: analysis.experience_years,
      education_level: analysis.education_level,
      summary_json: analysis,
    });

    await db.replaceUserSkills(req.user.id, analysis.skill_names || [], "resume");
    await db.updateUser(req.user.id, {
      experience_years: analysis.experience_years,
    });

    const skills = await db.getUserSkills(req.user.id);
    return res.json({ resume: saved, analysis, skills });
  } catch (err) {
    return next(err);
  }
});

router.get("/latest", requireAuth, async (req, res, next) => {
  try {
    const resume = await db.getLatestResume(req.user.id);
    const skills = await db.getUserSkills(req.user.id);
    return res.json({ resume, skills });
  } catch (err) {
    return next(err);
  }
});

export default router;
