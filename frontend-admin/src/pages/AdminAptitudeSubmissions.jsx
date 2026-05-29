import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAdminAptitudeSubmissions } from "../services/adminAptitudeSubmissionService";
import "../styles/admin-aptitude-submissions.css";

export default function AdminAptitudeSubmissions() {
  const [submissions, setSubmissions] = useState([]);
  const [stats, setStats] = useState({
    totalAttempts: 0,
    submittedAttempts: 0,
    startedAttempts: 0,
    activeStudents: 0,
    averagePercentage: 0,
    bestPercentage: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchText, setSearchText] = useState("");
  const [status, setStatus] = useState("all");

  const navigate = useNavigate();

  const loadSubmissions = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await getAdminAptitudeSubmissions({
        search: searchText,
        status,
      });

      if (res?.success) {
        setStats(res.data?.stats || {});
        setSubmissions(
          Array.isArray(res.data?.submissions) ? res.data.submissions : []
        );
      } else {
        setError(res?.message || "Failed to load aptitude submissions.");
        setStats({});
        setSubmissions([]);
      }
    } catch (err) {
      console.error("LOAD APTITUDE SUBMISSIONS ERROR:", err);
      setError(
        err?.response?.data?.message || "Failed to load aptitude submissions."
      );
      setStats({});
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  const filteredSubmissions = useMemo(() => {
    const search = searchText.trim().toLowerCase();

    return submissions.filter((item) => {
      const matchesSearch =
        !search ||
        String(item.student_name || "").toLowerCase().includes(search) ||
        String(item.student_email || "").toLowerCase().includes(search) ||
        String(item.id || "").toLowerCase().includes(search) ||
        String(item.status || "").toLowerCase().includes(search);

      const matchesStatus =
        status === "all" ||
        String(item.status || "").toLowerCase() === status.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [submissions, searchText, status]);

  return (
    <div className="adminAptitudeSubmissionsPage">
      <section className="adminAptitudeHero">
        <div>
          <p className="adminAptitudeEyebrow">Admin • Aptitude</p>
          <h1>Student Aptitude Submissions</h1>
          <p>
            Review aptitude test attempts, scores, percentages, submitted
            answers, correct answers, and student-wise performance.
          </p>
        </div>

        <button
          type="button"
          className="adminAptitudeSecondaryBtn"
          onClick={loadSubmissions}
        >
          Refresh
        </button>
      </section>

      {error ? <div className="adminAptitudeError">{error}</div> : null}

      <section className="adminAptitudeStatsGrid">
        <div className="adminAptitudeStatCard">
          <span>Total Attempts</span>
          <strong>{loading ? "..." : stats?.totalAttempts || 0}</strong>
          <p>All aptitude tests started by students.</p>
        </div>

        <div className="adminAptitudeStatCard success">
          <span>Submitted</span>
          <strong>{loading ? "..." : stats?.submittedAttempts || 0}</strong>
          <p>Completed aptitude submissions.</p>
        </div>

        <div className="adminAptitudeStatCard warning">
          <span>Started</span>
          <strong>{loading ? "..." : stats?.startedAttempts || 0}</strong>
          <p>Tests started but not submitted.</p>
        </div>

        <div className="adminAptitudeStatCard">
          <span>Active Students</span>
          <strong>{loading ? "..." : stats?.activeStudents || 0}</strong>
          <p>Students who attempted aptitude tests.</p>
        </div>

        <div className="adminAptitudeStatCard">
          <span>Average Percentage</span>
          <strong>
            {loading ? "..." : `${stats?.averagePercentage || 0}%`}
          </strong>
          <p>Average percentage of submitted tests.</p>
        </div>

        <div className="adminAptitudeStatCard success">
          <span>Best Percentage</span>
          <strong>{loading ? "..." : `${stats?.bestPercentage || 0}%`}</strong>
          <p>Highest aptitude performance.</p>
        </div>
      </section>

      <section className="adminAptitudePanel">
        <div className="adminAptitudePanelHeader">
          <div>
            <h2>All Aptitude Submissions</h2>
            <p>
              Showing {filteredSubmissions.length} of {submissions.length}{" "}
              attempts.
            </p>
          </div>

          <div className="adminAptitudeFilters">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search student, email, test id, status..."
            />

            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All Status</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="STARTED">Started</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setSearchText("");
                setStatus("all");
              }}
            >
              Clear
            </button>
          </div>
        </div>

        <div className="adminAptitudeTableWrap">
          <table className="adminAptitudeTable">
            <thead>
              <tr>
                <th>Test ID</th>
                <th>Student</th>
                <th>Email</th>
                <th>Score</th>
                <th>Percentage</th>
                <th>Status</th>
                <th>Correct</th>
                <th>Wrong</th>
                <th>Unanswered</th>
                <th>Submitted</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="11">Loading aptitude submissions...</td>
                </tr>
              ) : filteredSubmissions.length ? (
                filteredSubmissions.map((item) => (
                  <tr key={item.id}>
                    <td>#{item.id}</td>
                    <td>{item.student_name || "Student"}</td>
                    <td>{item.student_email || "—"}</td>
                    <td>
                      {item.score ?? 0}/{item.total_marks ?? 0}
                    </td>
                    <td>{item.percentage ?? 0}%</td>
                    <td>
                      <span
                        className={`aptitudeStatusBadge ${getStatusClass(
                          item.status
                        )}`}
                      >
                        {item.status || "—"}
                      </span>
                    </td>
                    <td>{item.correct_count || 0}</td>
                    <td>{item.wrong_count || 0}</td>
                    <td>{item.unanswered_count || 0}</td>
                    <td>{formatDate(item.submitted_at || item.started_at)}</td>
                    <td>
                      <button
                        type="button"
                        className="adminAptitudePrimaryBtn small"
                        onClick={() =>
                          navigate(`/admin/aptitude-submissions/${item.id}`)
                        }
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="11">No aptitude submissions found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString();
}

function getStatusClass(value = "") {
  const key = String(value || "").toLowerCase();

  if (key === "submitted") return "submitted";
  if (key === "started") return "started";

  return "pending";
}