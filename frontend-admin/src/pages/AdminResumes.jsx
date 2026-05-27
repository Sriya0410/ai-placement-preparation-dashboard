import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import "../styles/admin-resume.css";

export default function AdminResumes() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadResumes = async () => {
    try {
      setLoading(true);
      const res = await API.get("/resume/admin/list");
      setRows(res.data?.data || []);
    } catch (error) {
      console.error("Failed to load resumes:", error);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResumes();
  }, []);

  const openSafeLink = (url) => {
    if (!url) return;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="adminResumesPage">
      <div className="adminHero glass">
        <div>
          <p className="heroEyebrow">Admin • Resume Review</p>
          <h1>Review student resumes and ATS scores</h1>
          <p className="heroSubtext">
            View student profile details, ATS score quality, and open full resume
            details for better placement guidance.
          </p>
        </div>
      </div>

      <div className="glass panel">
        <h2>All Student Resumes</h2>

        <div className="historyTableWrap">
          <table className="premiumTable">
            <thead>
              <tr>
                <th>Student Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>ATS Score</th>
                <th>Label</th>
                <th>Links</th>
                <th>Analyzed At</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8">Loading resumes...</td>
                </tr>
              ) : rows.length ? (
                rows.map((item) => (
                  <tr key={item.resume_id}>
                    <td>{item.full_name || "—"}</td>
                    <td>{item.email || "—"}</td>
                    <td>{item.phone || "—"}</td>
                    <td>{item.ats_score ?? "—"}</td>
                    <td>
                      <span
                        className={`scoreBadge ${
                          item.score_label
                            ? item.score_label.toLowerCase()
                            : "not-analyzed"
                        }`}
                      >
                        {item.score_label || "Not Analyzed"}
                      </span>
                    </td>
                    <td>
                      <div className="adminLinkGroup">
                        {item.linkedin_url ? (
                          <button
                            type="button"
                            className="tableLinkBtn"
                            onClick={() => openSafeLink(item.linkedin_url)}
                          >
                            LinkedIn
                          </button>
                        ) : null}

                        {item.github_url ? (
                          <button
                            type="button"
                            className="tableLinkBtn"
                            onClick={() => openSafeLink(item.github_url)}
                          >
                            GitHub
                          </button>
                        ) : null}

                        {item.portfolio_url ? (
                          <button
                            type="button"
                            className="tableLinkBtn"
                            onClick={() => openSafeLink(item.portfolio_url)}
                          >
                            Portfolio
                          </button>
                        ) : null}

                        {!item.linkedin_url &&
                        !item.github_url &&
                        !item.portfolio_url ? (
                          <span>—</span>
                        ) : null}
                      </div>
                    </td>
                    <td>
                      {item.analyzed_at
                        ? new Date(item.analyzed_at).toLocaleString()
                        : "—"}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="primaryBtn smallBtn"
                        onClick={() => navigate(`/admin/resume/${item.resume_id}`)}
                      >
                        View Resume
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8">No resumes found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}