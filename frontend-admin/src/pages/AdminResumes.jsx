import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAdminResumeList } from "../services/adminResumeService";
import "../styles/admin-resume.css";

export default function AdminResumes() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const loadResumes = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await getAdminResumeList();
      setRows(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      console.error("Failed to load resumes:", err);

      setError(
        err?.response?.data?.message || "Failed to load student resumes."
      );

      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResumes();
  }, []);

  const filteredRows = useMemo(() => {
    const search = searchText.trim().toLowerCase();

    if (!search) return rows;

    return rows.filter((item) => {
      return (
        String(item.full_name || "").toLowerCase().includes(search) ||
        String(item.email || "").toLowerCase().includes(search) ||
        String(item.phone || "").toLowerCase().includes(search) ||
        String(item.score_label || "").toLowerCase().includes(search) ||
        String(item.selected_template || "").toLowerCase().includes(search)
      );
    });
  }, [rows, searchText]);

  const openSafeLink = (url) => {
    if (!url) return;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const getResumeId = (item) => {
    return (
      item?.resume_id ||
      item?.id ||
      item?.student_resume_id ||
      item?.resumeId
    );
  };

  const handleViewResume = (item) => {
    const resumeId = getResumeId(item);

    console.log("VIEW RESUME ITEM:", item);
    console.log("RESUME ID:", resumeId);

    if (!resumeId) {
      alert("Resume ID not found. Please check admin resume list API response.");
      return;
    }

    navigate(`/admin/resume/${resumeId}`);
  };

  return (
    <div className="adminResumesPage">
      <div className="adminHero glass">
        <div>
          <p className="heroEyebrow">Admin • Resume Review</p>
          <h1>Review student resumes and ATS scores</h1>
          <p className="heroSubtext">
            View student profile details, ATS score quality, selected template,
            and open full resume details for better placement guidance.
          </p>
        </div>

        <button type="button" className="secondaryBtn" onClick={loadResumes}>
          Refresh
        </button>
      </div>

      {error ? <div className="errorBox">{error}</div> : null}

      <div className="glass panel">
        <div className="adminResumeListHeader">
          <div>
            <h2>All Student Resumes</h2>
            <p className="heroSubtext">
              Showing {filteredRows.length} of {rows.length} resumes.
            </p>
          </div>

          <div className="adminResumeSearchBox">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search name, email, phone, label, template..."
            />

            {searchText ? (
              <button type="button" onClick={() => setSearchText("")}>
                Clear
              </button>
            ) : null}
          </div>
        </div>

        <div className="historyTableWrap">
          <table className="premiumTable">
            <thead>
              <tr>
                <th>Student Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Template</th>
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
                  <td colSpan="9">Loading resumes...</td>
                </tr>
              ) : filteredRows.length ? (
                filteredRows.map((item, index) => {
                  const resumeId = getResumeId(item);

                  return (
                    <tr key={resumeId || item.email || index}>
                      <td>{item.full_name || "—"}</td>
                      <td>{item.email || "—"}</td>
                      <td>{item.phone || "—"}</td>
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
                          onClick={() => handleViewResume(item)}
                        >
                          View Resume
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="9">
                    {searchText
                      ? "No resumes matched your search."
                      : "No resumes found."}
                  </td>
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