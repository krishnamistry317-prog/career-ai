-- CareerAI - Intelligent Career Guidance Platform
-- MySQL 8.0+ Database Schema

CREATE DATABASE IF NOT EXISTS career_ai
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE career_ai;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  target_role VARCHAR(120) DEFAULT 'Full-Stack Software Engineer',
  experience_years DECIMAL(4,1) DEFAULT 0.0,
  location VARCHAR(120) DEFAULT 'Remote',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Normalized skills catalog
CREATE TABLE IF NOT EXISTS skills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  category VARCHAR(80) NOT NULL,
  description VARCHAR(255) NULL
);

-- Uploaded and analyzed resumes
CREATE TABLE IF NOT EXISTS resumes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  raw_text LONGTEXT NOT NULL,
  ats_score INT NOT NULL DEFAULT 0,
  experience_years DECIMAL(4,1) DEFAULT 0.0,
  education_level VARCHAR(120) NULL,
  summary_json JSON NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_resumes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_resumes_user_created (user_id, created_at)
);

-- Extracted user skills
CREATE TABLE IF NOT EXISTS user_skills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  skill_id INT NOT NULL,
  proficiency ENUM('beginner', 'intermediate', 'advanced') DEFAULT 'intermediate',
  source ENUM('resume', 'manual') DEFAULT 'resume',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_skill (user_id, skill_id),
  CONSTRAINT fk_user_skills_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_skills_skill FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
);

-- Job postings / target roles catalog
CREATE TABLE IF NOT EXISTS jobs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  company VARCHAR(150) NOT NULL,
  role_category VARCHAR(120) NOT NULL,
  location VARCHAR(120) NOT NULL,
  work_mode ENUM('Remote', 'Hybrid', 'On-site') DEFAULT 'Hybrid',
  experience_min DECIMAL(4,1) DEFAULT 0.0,
  experience_max DECIMAL(4,1) DEFAULT 5.0,
  salary_min INT NULL,
  salary_max INT NULL,
  currency VARCHAR(10) DEFAULT 'USD',
  description TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_jobs_role_category (role_category),
  INDEX idx_jobs_work_mode (work_mode)
);

-- Required and preferred skills per job
CREATE TABLE IF NOT EXISTS job_skills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  job_id INT NOT NULL,
  skill_id INT NOT NULL,
  importance ENUM('required', 'preferred') DEFAULT 'required',
  weight DECIMAL(3,2) DEFAULT 1.00,
  UNIQUE KEY uq_job_skill (job_id, skill_id),
  CONSTRAINT fk_job_skills_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
  CONSTRAINT fk_job_skills_skill FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
);

-- ML skill gap prediction history
CREATE TABLE IF NOT EXISTS skill_gap_analyses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  target_role VARCHAR(150) NOT NULL,
  readiness_score DECIMAL(5,2) NOT NULL,
  estimated_weeks DECIMAL(5,1) NOT NULL,
  matched_skills_json JSON NOT NULL,
  missing_skills_json JSON NOT NULL,
  roadmap_json JSON NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_gap_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_gap_user_created (user_id, created_at)
);

-- Saved / recommended jobs tracking
CREATE TABLE IF NOT EXISTS job_recommendations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  job_id INT NOT NULL,
  match_score DECIMAL(5,2) NOT NULL,
  is_saved BOOLEAN DEFAULT FALSE,
  explanation VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_job_rec (user_id, job_id),
  CONSTRAINT fk_job_rec_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_job_rec_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
);

-- AI Career Guidance Chat Sessions
CREATE TABLE IF NOT EXISTS chat_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(180) DEFAULT 'Career Guidance Session',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_chat_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- AI Career Guidance Chat Messages
CREATE TABLE IF NOT EXISTS chat_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id INT NOT NULL,
  sender ENUM('user', 'assistant') NOT NULL,
  content LONGTEXT NOT NULL,
  metadata_json JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_chat_messages_session FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE,
  INDEX idx_chat_session_created (session_id, created_at)
);
