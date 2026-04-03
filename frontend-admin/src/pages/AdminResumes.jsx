import React, { useEffect, useState } from "react";
import API from "../services/api";
import "../styles/admin-resume.css";

export default function AdminResumes() {
  const [rows, setRows] = useState([]);

  const loadResumes = async () => {
    try {
      const res = await API.get("/resume/admin/list");
      setRows(res.data?.data || []);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadResumes();
  }, []);

  return (
    <div className="adminResumesPage">
      <div className="adminHero glass">
        <div>
          <p className="heroEyebrow">Admin • Resume Review</p>
          <h1>Review student resumes and ATS scores</h1>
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
                <th>ATS Score</th>
                <th>Label</th>
                <th>Analyzed At</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((item) => (
                  <tr key={item.resume_id}>
                    <td>{item.full_name}</td>
                    <td>{item.email}</td>
                    <td>{item.ats_score ?? "—"}</td>
                    <td>{item.score_label ?? "Not Analyzed"}</td>
                    <td>
                      {item.analyzed_at
                        ? new Date(item.analyzed_at).toLocaleString()
                        : "—"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5">No resumes found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}