import React, { useEffect, useState } from "react";
import API from "../services/api";
import "../styles/admin-resume.css";

export default function AdminResumeAnalytics() {
  const [summary, setSummary] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    try {
      setLoading(true);

      const res = await API.get("/resume/admin/analytics");

      setSummary(res.data?.data?.summary || null);
      setRecent(res.data?.data?.recent || []);
    } catch (error) {
      console.error("Failed to load admin resume analytics:", error);
      setSummary(null);
      setRecent([]);
    } finally {
      setLoading(false);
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
          <p className="heroSubtext">
            Monitor resume quality, average ATS score, top-performing profiles,
            and students who need improvement.
          </p>
        </div>
      </div>

      <div className="adminStatsGrid">
        <div className="glass statCardAdmin">
          <span>Total Analyzed</span>
          <strong>{loading ? "..." : summary?.total_analyzed ?? 0}</strong>
        </div>

        <div className="glass statCardAdmin">
          <span>Average ATS Score</span>
          <strong>{loading ? "..." : summary?.avg_ats_score ?? 0}</strong>
        </div>

        <div className="glass statCardAdmin">
          <span>Best ATS Score</span>
          <strong>{loading ? "..." : summary?.best_ats_score ?? 0}</strong>
        </div>

        <div className="glass statCardAdmin">
          <span>Lowest ATS Score</span>
          <strong>{loading ? "..." : summary?.lowest_ats_score ?? 0}</strong>
        </div>
      </div>

      <div className="adminStatsGrid">
        <div className="glass statCardAdmin">
          <span>Excellent</span>
          <strong>{loading ? "..." : summary?.excellent_count ?? 0}</strong>
        </div>

        <div className="glass statCardAdmin">
          <span>Strong</span>
          <strong>{loading ? "..." : summary?.strong_count ?? 0}</strong>
        </div>

        <div className="glass statCardAdmin">
          <span>Good</span>
          <strong>{loading ? "..." : summary?.good_count ?? 0}</strong>
        </div>

        <div className="glass statCardAdmin">
          <span>Basic</span>
          <strong>{loading ? "..." : summary?.basic_count ?? 0}</strong>
        </div>
      </div>

      <div className="glass panel">
        <h2>Analytics Summary</h2>
        <p>
          This section helps admins understand overall resume readiness of students
          based on ATS scoring. Students with lower scores can be guided to improve
          missing sections, weak areas, project descriptions, links, and role-based
          keywords for better placement readiness.
        </p>
      </div>

      <div className="glass panel">
        <h2>Recent Resume Analysis Activity</h2>

        <div className="historyTableWrap">
          <table className="premiumTable">
            <thead>
              <tr>
                <th>Student Name</th>
                <th>Email</th>
                <th>ATS Score</th>
                <th>Label</th>
                <th>Analyzed At</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5">Loading analytics...</td>
                </tr>
              ) : recent.length ? (
                recent.map((item, index) => (
                  <tr key={`${item.resume_id || item.email}-${index}`}>
                    <td>{item.full_name || "—"}</td>
                    <td>{item.email || "—"}</td>
                    <td>{item.ats_score ?? "—"}</td>
                    <td>{item.score_label || "—"}</td>
                    <td>
                      {item.analyzed_at
                        ? new Date(item.analyzed_at).toLocaleString()
                        : "—"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5">No recent analysis records found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}