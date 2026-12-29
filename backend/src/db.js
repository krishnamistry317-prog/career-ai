import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";
import { config } from "./config.js";
import { runMysqlSetup } from "./initDb.js";
import { SEED_JOBS, SEED_SKILLS } from "./seedData.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FALLBACK_DIR = path.resolve(__dirname, "../data");
const FALLBACK_FILE = path.join(FALLBACK_DIR, "fallback_db.json");

let pool = null;
let mode = "initializing";
let fallbackState = null;

function createInitialFallbackState() {
  const demoHash = bcrypt.hashSync("demo1234", 10);
  return {
    counters: {
      users: 1,
      resumes: 0,
      skill_gap_analyses: 0,
      chat_sessions: 0,
      chat_messages: 0,
    },
    users: [
      {
        id: 1,
        full_name: "Aarav Sharma",
        email: "demo@careerai.dev",
        password_hash: demoHash,
        target_role: "Full-Stack Software Engineer",
        experience_years: 1.5,
        location: "Bengaluru / Remote",
        created_at: new Date().toISOString(),
      },
    ],
    skills: SEED_SKILLS,
    user_skills: [
      { user_id: 1, skill_name: "JavaScript", category: "Programming Languages", proficiency: "intermediate", source: "manual" },
      { user_id: 1, skill_name: "React.js", category: "Frontend", proficiency: "intermediate", source: "manual" },
      { user_id: 1, skill_name: "Python", category: "Programming Languages", proficiency: "intermediate", source: "manual" },
      { user_id: 1, skill_name: "SQL", category: "Databases", proficiency: "intermediate", source: "manual" },
      { user_id: 1, skill_name: "Git", category: "Engineering Practices", proficiency: "intermediate", source: "manual" },
    ],
    resumes: [],
    jobs: SEED_JOBS,
    job_recommendations: [],
    skill_gap_analyses: [],
    chat_sessions: [],
    chat_messages: [],
  };
}

function loadFallback() {
  fs.mkdirSync(FALLBACK_DIR, { recursive: true });
  if (fs.existsSync(FALLBACK_FILE)) {
    try {
      fallbackState = JSON.parse(fs.readFileSync(FALLBACK_FILE, "utf8"));
      return;
    } catch {
      // Recreate if corrupted
    }
  }
  fallbackState = createInitialFallbackState();
  saveFallback();
}

function saveFallback() {
  fs.mkdirSync(FALLBACK_DIR, { recursive: true });
  fs.writeFileSync(FALLBACK_FILE, JSON.stringify(fallbackState, null, 2), "utf8");
}

function safeJsonParse(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "object") return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

export async function initDb() {
  if (config.db.useMysql !== "false") {
    try {
      let testPool = mysql.createPool({
        host: config.db.host,
        port: config.db.port,
        user: config.db.user,
        password: config.db.password,
        database: config.db.database,
        waitForConnections: true,
        connectionLimit: 10,
      });
      try {
        await testPool.query("SELECT 1 FROM users LIMIT 1");
      } catch (innerErr) {
        if (innerErr.code === "ER_BAD_DB_ERROR" || innerErr.code === "ER_NO_SUCH_TABLE") {
          await testPool.end().catch(() => {});
          await runMysqlSetup();
          testPool = mysql.createPool({
            host: config.db.host,
            port: config.db.port,
            user: config.db.user,
            password: config.db.password,
            database: config.db.database,
            waitForConnections: true,
            connectionLimit: 10,
          });
          await testPool.query("SELECT 1");
        } else {
          throw innerErr;
        }
      }
      pool = testPool;
      mode = "mysql";
      console.log(`[CareerAI DB] Connected to MySQL (${config.db.host}:${config.db.port}/${config.db.database})`);
      return;
    } catch (err) {
      if (config.db.useMysql === "true") {
        throw new Error(`MySQL connection failed: ${err.message}`);
      }
      console.warn(`[CareerAI DB] MySQL unavailable (${err.code || err.message}); using local JSON store fallback.`);
    }
  }
  loadFallback();
  mode = "local-json-fallback";
}

export function getDbMode() {
  return mode;
}

export const db = {
  async findUserByEmail(email) {
    const normalized = email.trim().toLowerCase();
    if (mode === "mysql") {
      const [rows] = await pool.query("SELECT * FROM users WHERE email = ? LIMIT 1", [normalized]);
      return rows[0] || null;
    }
    return fallbackState.users.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  async findUserById(id) {
    if (mode === "mysql") {
      const [rows] = await pool.query(
        "SELECT id, full_name, email, target_role, experience_years, location, created_at FROM users WHERE id = ? LIMIT 1",
        [id]
      );
      return rows[0] || null;
    }
    const user = fallbackState.users.find((u) => u.id === Number(id));
    if (!user) return null;
    const { password_hash, ...safe } = user;
    return safe;
  },

  async createUser({ full_name, email, password_hash, target_role, experience_years, location }) {
    const normalized = email.trim().toLowerCase();
    if (mode === "mysql") {
      const [res] = await pool.query(
        `INSERT INTO users (full_name, email, password_hash, target_role, experience_years, location)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          full_name,
          normalized,
          password_hash,
          target_role || "Full-Stack Software Engineer",
          experience_years || 0,
          location || "Remote",
        ]
      );
      return this.findUserById(res.insertId);
    }
    const id = ++fallbackState.counters.users;
    const newUser = {
      id,
      full_name,
      email: normalized,
      password_hash,
      target_role: target_role || "Full-Stack Software Engineer",
      experience_years: Number(experience_years || 0),
      location: location || "Remote",
      created_at: new Date().toISOString(),
    };
    fallbackState.users.push(newUser);
    saveFallback();
    const { password_hash: _ignored, ...safe } = newUser;
    return safe;
  },

  async updateUser(userId, fields) {
    if (mode === "mysql") {
      const updates = [];
      const values = [];
      for (const key of ["full_name", "target_role", "experience_years", "location"]) {
        if (fields[key] !== undefined) {
          updates.push(`${key} = ?`);
          values.push(fields[key]);
        }
      }
      if (updates.length) {
        values.push(userId);
        await pool.query(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`, values);
      }
      return this.findUserById(userId);
    }
    const user = fallbackState.users.find((u) => u.id === Number(userId));
    if (!user) return null;
    for (const key of ["full_name", "target_role", "experience_years", "location"]) {
      if (fields[key] !== undefined) user[key] = fields[key];
    }
    saveFallback();
    const { password_hash, ...safe } = user;
    return safe;
  },

  async saveResume(userId, { file_name, raw_text, ats_score, experience_years, education_level, summary_json }) {
    if (mode === "mysql") {
      const [res] = await pool.query(
        `INSERT INTO resumes (user_id, file_name, raw_text, ats_score, experience_years, education_level, summary_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          file_name,
          raw_text,
          ats_score,
          experience_years,
          education_level,
          JSON.stringify(summary_json),
        ]
      );
      return { id: res.insertId, user_id: userId, file_name, ats_score, experience_years, education_level, summary_json };
    }
    const id = ++fallbackState.counters.resumes;
    const rec = {
      id,
      user_id: Number(userId),
      file_name,
      raw_text,
      ats_score,
      experience_years,
      education_level,
      summary_json,
      created_at: new Date().toISOString(),
    };
    fallbackState.resumes.push(rec);
    saveFallback();
    return rec;
  },

  async getLatestResume(userId) {
    if (mode === "mysql") {
      const [rows] = await pool.query(
        "SELECT * FROM resumes WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 1",
        [userId]
      );
      if (!rows[0]) return null;
      return { ...rows[0], summary_json: safeJsonParse(rows[0].summary_json, {}) };
    }
    const list = fallbackState.resumes.filter((r) => r.user_id === Number(userId));
    return list.length ? list[list.length - 1] : null;
  },

  async replaceUserSkills(userId, skillNames, source = "resume") {
    const unique = [...new Set(skillNames.map((s) => s.trim()).filter(Boolean))];
    if (mode === "mysql") {
      await pool.query("DELETE FROM user_skills WHERE user_id = ? AND source = ?", [userId, source]);
      if (unique.length) {
        for (const name of unique) {
          let [skillRows] = await pool.query("SELECT id FROM skills WHERE name = ? LIMIT 1", [name]);
          let skillId = skillRows[0]?.id;
          if (!skillId) {
            const [ins] = await pool.query(
              "INSERT INTO skills (name, category) VALUES (?, ?)",
              [name, "Other"]
            );
            skillId = ins.insertId;
          }
          await pool.query(
            `INSERT INTO user_skills (user_id, skill_id, proficiency, source)
             VALUES (?, ?, 'intermediate', ?)
             ON DUPLICATE KEY UPDATE source = VALUES(source)`,
            [userId, skillId, source]
          );
        }
      }
      return this.getUserSkills(userId);
    }

    fallbackState.user_skills = fallbackState.user_skills.filter(
      (us) => !(us.user_id === Number(userId) && us.source === source)
    );
    const existingSet = new Set(
      fallbackState.user_skills.filter((us) => us.user_id === Number(userId)).map((us) => us.skill_name)
    );
    for (const name of unique) {
      if (existingSet.has(name)) continue;
      const catalogSkill = fallbackState.skills.find((s) => s.name.toLowerCase() === name.toLowerCase());
      fallbackState.user_skills.push({
        user_id: Number(userId),
        skill_name: catalogSkill ? catalogSkill.name : name,
        category: catalogSkill ? catalogSkill.category : "Other",
        proficiency: "intermediate",
        source,
      });
    }
    saveFallback();
    return this.getUserSkills(userId);
  },

  async getUserSkills(userId) {
    if (mode === "mysql") {
      const [rows] = await pool.query(
        `SELECT s.name AS skill_name, s.category, us.proficiency, us.source
         FROM user_skills us
         JOIN skills s ON s.id = us.skill_id
         WHERE us.user_id = ?
         ORDER BY s.category, s.name`,
        [userId]
      );
      return rows;
    }
    return fallbackState.user_skills.filter((us) => us.user_id === Number(userId));
  },

  async getAllJobs() {
    if (mode === "mysql") {
      const [jobs] = await pool.query("SELECT * FROM jobs ORDER BY id ASC");
      const [jobSkills] = await pool.query(
        `SELECT js.job_id, s.name AS skill_name, js.importance
         FROM job_skills js
         JOIN skills s ON s.id = js.skill_id`
      );
      const map = new Map();
      for (const js of jobSkills) {
        if (!map.has(js.job_id)) map.set(js.job_id, { required: [], preferred: [] });
        map.get(js.job_id)[js.importance === "preferred" ? "preferred" : "required"].push(js.skill_name);
      }
      return jobs.map((j) => ({
        ...j,
        experience_min: Number(j.experience_min),
        experience_max: Number(j.experience_max),
        required_skills: map.get(j.id)?.required || [],
        preferred_skills: map.get(j.id)?.preferred || [],
      }));
    }
    return fallbackState.jobs;
  },

  async getSavedJobIds(userId) {
    if (mode === "mysql") {
      const [rows] = await pool.query(
        "SELECT job_id FROM job_recommendations WHERE user_id = ? AND is_saved = TRUE",
        [userId]
      );
      return rows.map((r) => r.job_id);
    }
    return fallbackState.job_recommendations
      .filter((r) => r.user_id === Number(userId) && r.is_saved)
      .map((r) => r.job_id);
  },

  async toggleSavedJob(userId, jobId, matchScore = 0, explanation = "") {
    if (mode === "mysql") {
      const [rows] = await pool.query(
        "SELECT id, is_saved FROM job_recommendations WHERE user_id = ? AND job_id = ? LIMIT 1",
        [userId, jobId]
      );
      if (rows[0]) {
        const nextSaved = !rows[0].is_saved;
        await pool.query("UPDATE job_recommendations SET is_saved = ? WHERE id = ?", [nextSaved, rows[0].id]);
        return nextSaved;
      }
      await pool.query(
        "INSERT INTO job_recommendations (user_id, job_id, match_score, is_saved, explanation) VALUES (?, ?, ?, TRUE, ?)",
        [userId, jobId, matchScore, explanation]
      );
      return true;
    }
    const existing = fallbackState.job_recommendations.find(
      (r) => r.user_id === Number(userId) && r.job_id === Number(jobId)
    );
    if (existing) {
      existing.is_saved = !existing.is_saved;
      saveFallback();
      return existing.is_saved;
    }
    fallbackState.job_recommendations.push({
      user_id: Number(userId),
      job_id: Number(jobId),
      match_score: matchScore,
      is_saved: true,
      explanation,
    });
    saveFallback();
    return true;
  },

  async saveSkillGapAnalysis(userId, analysis) {
    if (mode === "mysql") {
      const [res] = await pool.query(
        `INSERT INTO skill_gap_analyses
          (user_id, target_role, readiness_score, estimated_weeks, matched_skills_json, missing_skills_json, roadmap_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          analysis.target_role,
          analysis.readiness_score,
          analysis.estimated_weeks,
          JSON.stringify(analysis.matched_skills),
          JSON.stringify(analysis.missing_skills),
          JSON.stringify(analysis.roadmap),
        ]
      );
      return { id: res.insertId, ...analysis, created_at: new Date().toISOString() };
    }
    const id = ++fallbackState.counters.skill_gap_analyses;
    const item = {
      id,
      user_id: Number(userId),
      ...analysis,
      created_at: new Date().toISOString(),
    };
    fallbackState.skill_gap_analyses.push(item);
    saveFallback();
    return item;
  },

  async getLatestSkillGap(userId) {
    if (mode === "mysql") {
      const [rows] = await pool.query(
        "SELECT * FROM skill_gap_analyses WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 1",
        [userId]
      );
      if (!rows[0]) return null;
      return {
        ...rows[0],
        readiness_score: Number(rows[0].readiness_score),
        estimated_weeks: Number(rows[0].estimated_weeks),
        matched_skills: safeJsonParse(rows[0].matched_skills_json, {}),
        missing_skills: safeJsonParse(rows[0].missing_skills_json, {}),
        roadmap: safeJsonParse(rows[0].roadmap_json, []),
      };
    }
    const list = fallbackState.skill_gap_analyses.filter((g) => g.user_id === Number(userId));
    return list.length ? list[list.length - 1] : null;
  },

  async getSkillGapHistory(userId) {
    if (mode === "mysql") {
      const [rows] = await pool.query(
        "SELECT id, target_role, readiness_score, estimated_weeks, created_at FROM skill_gap_analyses WHERE user_id = ? ORDER BY created_at DESC LIMIT 10",
        [userId]
      );
      return rows;
    }
    return fallbackState.skill_gap_analyses
      .filter((g) => g.user_id === Number(userId))
      .slice(-10)
      .reverse()
      .map((g) => ({
        id: g.id,
        target_role: g.target_role,
        readiness_score: g.readiness_score,
        estimated_weeks: g.estimated_weeks,
        created_at: g.created_at,
      }));
  },

  async getOrCreateChatSession(userId, sessionId = null) {
    if (mode === "mysql") {
      if (sessionId) {
        const [rows] = await pool.query(
          "SELECT * FROM chat_sessions WHERE id = ? AND user_id = ? LIMIT 1",
          [sessionId, userId]
        );
        if (rows[0]) return rows[0];
      }
      const [existing] = await pool.query(
        "SELECT * FROM chat_sessions WHERE user_id = ? ORDER BY id DESC LIMIT 1",
        [userId]
      );
      if (existing[0]) return existing[0];
      const [ins] = await pool.query(
        "INSERT INTO chat_sessions (user_id, title) VALUES (?, ?)",
        [userId, "CareerAI Guidance Session"]
      );
      return { id: ins.insertId, user_id: userId, title: "CareerAI Guidance Session" };
    }
    if (sessionId) {
      const found = fallbackState.chat_sessions.find(
        (s) => s.id === Number(sessionId) && s.user_id === Number(userId)
      );
      if (found) return found;
    }
    const existing = fallbackState.chat_sessions.filter((s) => s.user_id === Number(userId));
    if (existing.length) return existing[existing.length - 1];
    const id = ++fallbackState.counters.chat_sessions;
    const session = {
      id,
      user_id: Number(userId),
      title: "CareerAI Guidance Session",
      created_at: new Date().toISOString(),
    };
    fallbackState.chat_sessions.push(session);
    saveFallback();
    return session;
  },

  async getChatMessages(sessionId) {
    if (mode === "mysql") {
      const [rows] = await pool.query(
        "SELECT id, session_id, sender, content, metadata_json, created_at FROM chat_messages WHERE session_id = ? ORDER BY id ASC",
        [sessionId]
      );
      return rows.map((r) => ({ ...r, metadata: safeJsonParse(r.metadata_json, null) }));
    }
    return fallbackState.chat_messages.filter((m) => m.session_id === Number(sessionId));
  },

  async addChatMessage(sessionId, sender, content, metadata = null) {
    if (mode === "mysql") {
      const [res] = await pool.query(
        "INSERT INTO chat_messages (session_id, sender, content, metadata_json) VALUES (?, ?, ?, ?)",
        [sessionId, sender, content, metadata ? JSON.stringify(metadata) : null]
      );
      return { id: res.insertId, session_id: sessionId, sender, content, metadata, created_at: new Date().toISOString() };
    }
    const id = ++fallbackState.counters.chat_messages;
    const msg = {
      id,
      session_id: Number(sessionId),
      sender,
      content,
      metadata,
      created_at: new Date().toISOString(),
    };
    fallbackState.chat_messages.push(msg);
    saveFallback();
    return msg;
  },

  async clearChatMessages(sessionId) {
    if (mode === "mysql") {
      await pool.query("DELETE FROM chat_messages WHERE session_id = ?", [sessionId]);
      return;
    }
    fallbackState.chat_messages = fallbackState.chat_messages.filter((m) => m.session_id !== Number(sessionId));
    saveFallback();
  },
};
