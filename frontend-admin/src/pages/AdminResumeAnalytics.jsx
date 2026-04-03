import React, { useEffect, useState } from "react";
import API from "../services/api";
import "../styles/admin-resume.css";

export default function AdminResumeAnalytics() {
  const [summary, setSummary] = useState(null);

  const loadAnalytics = async () => {
    try {
      const res = await API.get("/resume/admin/analytics");
      setSummary(res.data?.data || null);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  return (
    <div className="adminResumesPage">
      <div className="adminHero glass">
        <div>
          <p className="heroEyebrow">Admin • Resume Analytics</p>
          <h1>Track ATS performance across all students</h1>
        </div>
      </div>

      <div className="adminStatsGrid">
        <div className="glass statCardAdmin">
          <span>Total Analyzed</span>
          <strong>{summary?.total_analyzed ?? 0}</strong>
        </div>

        <div className="glass statCardAdmin">
          <span>Average ATS Score</span>
          <strong>{summary?.avg_ats_score ?? 0}</strong>
        </div>

        <div className="glass statCardAdmin">
          <span>Best ATS Score</span>
          <strong>{summary?.best_ats_score ?? 0}</strong>
        </div>

        <div className="glass statCardAdmin">
          <span>Lowest ATS Score</span>
          <strong>{summary?.lowest_ats_score ?? 0}</strong>
        </div>
      </div>

      <div className="glass panel">
        <h2>Analytics Summary</h2>
        <p>
          This section helps admins understand overall resume readiness of students
          based on ATS scoring. Students with lower scores can be guided to improve
          missing sections, keywords, and project descriptions.
        </p>
      </div>
    </div>
  );
}