import React, { useEffect, useMemo, useState } from "react";
import { getAdminMockInterviewSubmissions } from "../services/adminMockInterviewSubmissionService";
import "../styles/admin-mock-submissions.css";

const safeNumber = (value) => {
  const num = Number(value || 0);
  return Number.isNaN(num) ? 0 : Number(num.toFixed(2));
};

const formatDateTime = (dateValue) => {
  if (!dateValue) return "Not Available";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "Not Available";

  return date.toLocaleString();
};

const getStatusLabel = (score) => {
  const value = safeNumber(score);

  if (value >= 80) return "Strong";
  if (value >= 60) return "Moderate";
  return "Needs Work";
};

const getStatusClass = (score) => {
  const value = safeNumber(score);

  if (value >= 80) return "strong";
  if (value >= 60) return "moderate";
  return "weak";
};

const getModeLabel = (mode) => {
  if (!mode) return "Unknown";
  return String(mode).replaceAll("_", " ");
};

export default function AdminMockInterviewSubmissions() {
  const [submissions, setSubmissions] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [modeFilter, setModeFilter] = useState("all");
  const [scoreFilter, setScoreFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadSubmissions = async () => {
    try {
      setLoading(true);
      setMessage("");

      const res = await getAdminMockInterviewSubmissions();
      setSubmissions(Array.isArray(res?.data) ? res.data : []);
    } catch (error) {
      console.error("LOAD MOCK INTERVIEW SUBMISSIONS ERROR:", error);
      setMessage(
        error?.response?.data?.message ||
          "Failed to load mock interview submissions."
      );
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  const completedSubmissions = useMemo(() => {
    return submissions.filter((item) => item.completed_at);
  }, [submissions]);

  const analytics = useMemo(() => {
    const total = submissions.length;
    const completed = completedSubmissions.length;
    const inProgress = total - completed;

    const avgOverall = completed
      ? safeNumber(
          completedSubmissions.reduce(
            (sum, item) => sum + safeNumber(item.overall_score),
            0
          ) / completed
        )
      : 0;

    const avgCommunication = completed
      ? safeNumber(
          completedSubmissions.reduce(
            (sum, item) => sum + safeNumber(item.communication_score),
            0
          ) / completed
        )
      : 0;

    const avgTechnical = completed
      ? safeNumber(
          completedSubmissions.reduce(
            (sum, item) => sum + safeNumber(item.technical_score),
            0
          ) / completed
        )
      : 0;

    const needsWorkCount = completedSubmissions.filter(
      (item) => safeNumber(item.overall_score) < 60
    ).length;

    return {
      total,
      completed,
      inProgress,
      avgOverall,
      avgCommunication,
      avgTechnical,
      needsWorkCount,
    };
  }, [submissions, completedSubmissions]);

  const modeOptions = useMemo(() => {
    const modes = new Set();

    submissions.forEach((item) => {
      if (item.mode) {
        modes.add(String(item.mode));
      }
    });

    return Array.from(modes);
  }, [submissions]);

  const filteredSubmissions = useMemo(() => {
    const search = searchText.trim().toLowerCase();

    return submissions.filter((item) => {
      const score = safeNumber(item.overall_score);
      const completed = Boolean(item.completed_at);

      const matchesSearch =
        !search ||
        String(item.name || "").toLowerCase().includes(search) ||
        String(item.email || "").toLowerCase().includes(search) ||
        String(item.mode || "").toLowerCase().includes(search);

      const matchesMode =
        modeFilter === "all" ||
        String(item.mode || "").toLowerCase() === modeFilter.toLowerCase();

      const matchesScore =
        scoreFilter === "all" ||
        (scoreFilter === "strong" && completed && score >= 80) ||
        (scoreFilter === "moderate" &&
          completed &&
          score >= 60 &&
          score < 80) ||
        (scoreFilter === "weak" && completed && score < 60) ||
        (scoreFilter === "in_progress" && !completed);

      return matchesSearch && matchesMode && matchesScore;
    });
  }, [submissions, searchText, modeFilter, scoreFilter]);

  return (
    <div className="adminMockSubmissionsPage">
      <section className="adminMockHero">
        <div>
          <p className="adminMockEyebrow">Admin • Mock Interview</p>
          <h1>Mock Interview Submissions</h1>
          <p>
            Review mock interview attempts, HR/technical mode, communication
            score, technical score, problem-solving score, and readiness status.
          </p>
        </div>

        <button
          type="button"
          className="adminMockSecondaryBtn"
          onClick={loadSubmissions}
        >
          Refresh
        </button>
      </section>

      {message ? <div className="adminMockMessage">{message}</div> : null}

      <section className="adminMockStatsGrid">
        <div className="adminMockStatCard">
          <span>Total Attempts</span>
          <strong>{loading ? "..." : analytics.total}</strong>
          <p>Total mock interviews started.</p>
        </div>

        <div className="adminMockStatCard success">
          <span>Completed</span>
          <strong>{loading ? "..." : analytics.completed}</strong>
          <p>Completed mock interviews.</p>
        </div>

        <div className="adminMockStatCard warning">
          <span>In Progress</span>
          <strong>{loading ? "..." : analytics.inProgress}</strong>
          <p>Mock interviews not completed yet.</p>
        </div>

        <div className="adminMockStatCard success">
          <span>Average Overall</span>
          <strong>{loading ? "..." : `${analytics.avgOverall}%`}</strong>
          <p>Average overall interview score.</p>
        </div>

        <div className="adminMockStatCard">
          <span>Average Technical</span>
          <strong>{loading ? "..." : `${analytics.avgTechnical}%`}</strong>
          <p>Average technical score.</p>
        </div>

        <div className="adminMockStatCard danger">
          <span>Needs Work</span>
          <strong>{loading ? "..." : analytics.needsWorkCount}</strong>
          <p>Completed interviews scoring below 60%.</p>
        </div>
      </section>

      <section className="adminMockPanel">
        <div className="adminMockPanelHeader">
          <div>
            <h2>All Mock Interview Reports</h2>
            <p>
              Showing {filteredSubmissions.length} of {submissions.length}{" "}
              submissions.
            </p>
          </div>

          <div className="adminMockFilters">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search name, email, mode..."
            />

            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
            >
              <option value="all">All Modes</option>
              {modeOptions.map((mode) => (
                <option value={mode} key={mode}>
                  {getModeLabel(mode)}
                </option>
              ))}
            </select>

            <select
              value={scoreFilter}
              onChange={(e) => setScoreFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="strong">Strong 80+</option>
              <option value="moderate">Moderate 60-79</option>
              <option value="weak">Needs Work Below 60</option>
              <option value="in_progress">In Progress</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setSearchText("");
                setModeFilter("all");
                setScoreFilter("all");
              }}
            >
              Clear
            </button>
          </div>
        </div>

        <div className="adminMockTableWrap">
          <table className="adminMockTable">
            <thead>
              <tr>
                <th>Student</th>
                <th>Email</th>
                <th>Mode</th>
                <th>Overall</th>
                <th>Communication</th>
                <th>Technical</th>
                <th>Problem Solving</th>
                <th>Status</th>
                <th>Completed</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9">Loading mock interview submissions...</td>
                </tr>
              ) : filteredSubmissions.length ? (
                filteredSubmissions.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name || "Student"}</td>
                    <td>{item.email || "—"}</td>
                    <td>{getModeLabel(item.mode)}</td>
                    <td>{safeNumber(item.overall_score)}%</td>
                    <td>{safeNumber(item.communication_score)}%</td>
                    <td>{safeNumber(item.technical_score)}%</td>
                    <td>{safeNumber(item.problem_solving_score)}%</td>
                    <td>
                      {item.completed_at ? (
                        <span
                          className={`mockScorePill ${getStatusClass(
                            item.overall_score
                          )}`}
                        >
                          {getStatusLabel(item.overall_score)}
                        </span>
                      ) : (
                        <span className="mockScorePill pending">
                          In Progress
                        </span>
                      )}
                    </td>
                    <td>
                      {item.completed_at
                        ? formatDateTime(item.completed_at)
                        : "In Progress"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9">No mock interview submissions found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}