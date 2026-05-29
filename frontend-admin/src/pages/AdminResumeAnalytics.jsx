import React, { useEffect, useMemo, useState } from "react";
import { getAdminResumeAnalytics } from "../services/adminResumeService";
import "../styles/admin-resume.css";

export default function AdminResumeAnalytics() {
  const [summary, setSummary] = useState(null);
  const [recent, setRecent] = useState([]);
  const [labelStats, setLabelStats] = useState([]);
  const [templateStats, setTemplateStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await getAdminResumeAnalytics();
      const data = res?.data || {};

      setSummary(data.summary || null);
      setRecent(Array.isArray(data.recent) ? data.recent : []);
      setLabelStats(Array.isArray(data.labelStats) ? data.labelStats : []);
      setTemplateStats(
        Array.isArray(data.templateStats) ? data.templateStats : []
      );
    } catch (err) {
      console.error("Failed to load admin resume analytics:", err);

      setError(
        err?.response?.data?.message ||
          "Failed to load admin resume analytics."
      );

      setSummary(null);
      setRecent([]);
      setLabelStats([]);
      setTemplateStats([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const totalResumes = Number(summary?.total_resumes || 0);
  const totalAnalyzed = Number(summary?.total_analyzed || 0);

  const notAnalyzed = useMemo(() => {
    return Math.max(totalResumes - totalAnalyzed, 0);
  }, [totalResumes, totalAnalyzed]);

  return (
    <div className="adminResumesPage">
      <div className="adminHero glass">
        <div>
          <p className="heroEyebrow">Admin • Resume Analytics</p>
          <h1>Resume ATS Analytics Dashboard</h1>
          <p className="heroSubtext">
            Track student resume quality, ATS score distribution, selected
            templates, latest score updates, and students who need resume
            improvement.
          </p>
        </div>

        <button type="button" className="secondaryBtn" onClick={loadAnalytics}>
          Refresh
        </button>
      </div>

      {error ? <div className="errorBox">{error}</div> : null}

      <div className="adminStatsGrid">
        <div className="glass statCardAdmin">
          <span>Total Resumes</span>
          <strong>{loading ? "..." : totalResumes}</strong>
          <p>Students who saved or uploaded resume data.</p>
        </div>

        <div className="glass statCardAdmin">
          <span>Total Analyzed</span>
          <strong>{loading ? "..." : totalAnalyzed}</strong>
          <p>Students with latest ATS score available.</p>
        </div>

        <div className="glass statCardAdmin">
          <span>Not Analyzed</span>
          <strong>{loading ? "..." : notAnalyzed}</strong>
          <p>Students who still need resume analysis.</p>
        </div>

        <div className="glass statCardAdmin">
          <span>Average ATS Score</span>
          <strong>{loading ? "..." : summary?.avg_ats_score ?? 0}</strong>
          <p>Average ATS score across analyzed resumes.</p>
        </div>
      </div>

      <div className="adminStatsGrid">
        <div className="glass statCardAdmin">
          <span>Best ATS Score</span>
          <strong>{loading ? "..." : summary?.best_ats_score ?? 0}</strong>
          <p>Highest resume score among students.</p>
        </div>

        <div className="glass statCardAdmin">
          <span>Lowest ATS Score</span>
          <strong>{loading ? "..." : summary?.lowest_ats_score ?? 0}</strong>
          <p>Lowest resume score needing attention.</p>
        </div>

        <div className="glass statCardAdmin">
          <span>Excellent Resumes</span>
          <strong>{loading ? "..." : summary?.excellent_count ?? 0}</strong>
          <p>ATS score label marked as Excellent.</p>
        </div>

        <div className="glass statCardAdmin">
          <span>Needs Improvement</span>
          <strong>{loading ? "..." : summary?.improvement_count ?? 0}</strong>
          <p>Basic or Poor resumes needing fixes.</p>
        </div>
      </div>

      <div className="adminResumeAnalyticsGrid">
        <div className="glass panel">
          <h2>Score Label Distribution</h2>
          <p className="heroSubtext">
            Shows how many students fall under each ATS score label.
          </p>

          <div className="resumeAnalyticsMiniList">
            {loading ? (
              <div className="resumeAnalyticsMiniItem">
                Loading label stats...
              </div>
            ) : labelStats.length ? (
              labelStats.map((item) => (
                <div
                  className="resumeAnalyticsMiniItem"
                  key={item.score_label || "not-labeled"}
                >
                  <span>{item.score_label || "Not Labeled"}</span>
                  <strong>{item.total || 0}</strong>
                </div>
              ))
            ) : (
              <div className="resumeAnalyticsMiniItem">
                No score label data available.
              </div>
            )}
          </div>
        </div>

        <div className="glass panel">
          <h2>Template Usage</h2>
          <p className="heroSubtext">
            Shows which resume templates are used by students.
          </p>

          <div className="resumeAnalyticsMiniList">
            {loading ? (
              <div className="resumeAnalyticsMiniItem">
                Loading template stats...
              </div>
            ) : templateStats.length ? (
              templateStats.map((item) => (
                <div
                  className="resumeAnalyticsMiniItem"
                  key={item.selected_template || "modern"}
                >
                  <span>{formatTemplateName(item.selected_template)}</span>
                  <strong>{item.total || 0}</strong>
                </div>
              ))
            ) : (
              <div className="resumeAnalyticsMiniItem">
                No template usage data available.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="glass panel">
        <h2>Analytics Summary</h2>
        <p>
          This page uses the same resume score records generated for students.
          Admin can monitor how many students completed resume analysis, check
          ATS score quality, identify weak resumes, and guide students to improve
          missing sections, weak areas, project descriptions, portfolio links,
          and role-based keywords.
        </p>
      </div>

      <div className="glass panel">
        <h2>Latest ATS Score Records</h2>
        <p className="heroSubtext">
          These are the latest resume analyses completed by students. Each
          record shows template, ATS score, label, and analyzed date.
        </p>

        <div className="historyTableWrap">
          <table className="premiumTable">
            <thead>
              <tr>
                <th>Student Name</th>
                <th>Email</th>
                <th>Template</th>
                <th>ATS Score</th>
                <th>Label</th>
                <th>Analyzed At</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6">Loading analytics...</td>
                </tr>
              ) : recent.length ? (
                recent.map((item, index) => (
                  <tr key={`${item.resume_id || item.email}-${index}`}>
                    <td>{item.full_name || item.name || "—"}</td>
                    <td>{item.email || "—"}</td>
                    <td>{formatTemplateName(item.selected_template)}</td>
                    <td>{item.ats_score ?? "—"}</td>
                    <td>
                      <span
                        className={`scoreBadge ${
                          item.score_label
                            ? String(item.score_label).toLowerCase()
                            : "not-analyzed"
                        }`}
                      >
                        {item.score_label || "Not Analyzed"}
                      </span>
                    </td>
                    <td>
                      {item.analyzed_at
                        ? new Date(item.analyzed_at).toLocaleString()
                        : "—"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6">No latest ATS score records found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function formatTemplateName(value = "") {
  const key = String(value || "modern").toLowerCase();

  if (key === "minimal") return "Minimal ATS";
  if (key === "executive") return "Executive Elite";
  if (key === "ats") return "ATS Simple";
  if (key === "sidebar") return "Sidebar Pro";

  return "Modern Luxe";
}