import bcrypt from "bcryptjs";
import { Router } from "express";
import { db } from "../db.js";
import { requireAuth, signToken } from "../middleware/auth.js";

const router = Router();

router.post("/register", async (req, res, next) => {
  try {
    const { full_name, email, password, target_role, experience_years, location } = req.body || {};
    if (!full_name || !email || !password) {
      return res.status(400).json({ error: "full_name, email, and password are required." });
    }
    const existing = await db.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }
    const password_hash = await bcrypt.hash(password, 10);
    const user = await db.createUser({
      full_name,
      email,
      password_hash,
      target_role,
      experience_years,
      location,
    });
    const token = signToken(user);
    return res.status(201).json({ token, user });
  } catch (err) {
    return next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }
    const user = await db.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    const safeUser = await db.findUserById(user.id);
    const token = signToken(safeUser);
    return res.json({ token, user: safeUser });
  } catch (err) {
    return next(err);
  }
});

router.post("/demo", async (_req, res, next) => {
  try {
    let user = await db.findUserByEmail("demo@careerai.dev");
    if (!user) {
      const password_hash = await bcrypt.hash("demo1234", 10);
      user = await db.createUser({
        full_name: "Aarav Sharma",
        email: "demo@careerai.dev",
        password_hash,
        target_role: "Full-Stack Software Engineer",
        experience_years: 1.5,
        location: "Bengaluru / Remote",
      });
    }
    const safeUser = await db.findUserById(user.id);
    const token = signToken(safeUser);
    return res.json({ token, user: safeUser });
  } catch (err) {
    return next(err);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await db.findUserById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found." });
    const skills = await db.getUserSkills(req.user.id);
    return res.json({ user, skills });
  } catch (err) {
    return next(err);
  }
});

router.patch("/me", requireAuth, async (req, res, next) => {
  try {
    const { full_name, target_role, experience_years, location, skills } = req.body || {};
    const user = await db.updateUser(req.user.id, { full_name, target_role, experience_years, location });
    let updatedSkills = null;
    if (Array.isArray(skills)) {
      updatedSkills = await db.replaceUserSkills(req.user.id, skills, "manual");
    } else {
      updatedSkills = await db.getUserSkills(req.user.id);
    }
    return res.json({ user, skills: updatedSkills });
  } catch (err) {
    return next(err);
  }
});

export default router;
