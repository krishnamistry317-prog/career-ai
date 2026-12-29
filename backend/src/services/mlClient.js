import axios from "axios";
import FormData from "form-data";
import { config } from "../config.js";

const client = axios.create({
  baseURL: config.mlServiceUrl,
  timeout: 30000,
});

export const mlClient = {
  async health() {
    const { data } = await client.get("/health");
    return data;
  },
  async roles() {
    const { data } = await client.get("/roles");
    return data;
  },
  async modelMetrics() {
    const { data } = await client.get("/models/metrics");
    return data;
  },
  async analyzeResumeText(text, fileName = "pasted_resume.txt") {
    const { data } = await client.post("/analyze-resume", { text, file_name: fileName });
    return data;
  },
  async analyzeResumeFile(buffer, originalname, mimetype) {
    const form = new FormData();
    form.append("file", buffer, { filename: originalname, contentType: mimetype });
    const { data } = await client.post("/analyze-resume-file", form, {
      headers: form.getHeaders(),
    });
    return data;
  },
  async predictSkillGap(payload) {
    const { data } = await client.post("/predict-skill-gap", payload);
    return data;
  },
  async recommendJobs(payload) {
    const { data } = await client.post("/recommend-jobs", payload);
    return data;
  },
  async chat(payload) {
    const { data } = await client.post("/chat", payload);
    return data;
  },
};
