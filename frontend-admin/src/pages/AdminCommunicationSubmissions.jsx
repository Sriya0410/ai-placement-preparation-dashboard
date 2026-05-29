import React, { useEffect, useMemo, useState } from "react";
import { getAdminCommunicationSubmissions } from "../services/adminCommunicationSubmissionService";
import "../styles/admin-communication-submissions.css";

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

export default function AdminCommunicationSubmissions() {
  const [submissions, setSubmissions] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [scoreFilter, setScoreFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadSubmissions = async () => {
    try {
      setLoading(true);
      setMessage("");

      const res = await getAdminCommunicationSubmissions();
      setSubmissions(Array.isArray(res?.data) ? res.data : []);
    } catch (error) {
      console.error("LOAD COMMUNICATION SUBMISSIONS ERROR:", error);
      setMessage(
        error?.response?.data?.message ||
          "Failed to load communication submissions."
      );
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  const analytics = useMemo(() => {
    const total = submissions.length;

    const avgOverall = total
      ? safeNumber(
          submissions.reduce(
            (sum, item) => sum + safeNumber(item.overall_score),
            0
          ) / total
        )
      : 0;

    const avgConfidence = total
      ? safeNumber(
          submissions.reduce(
            (sum, item) => sum + safeNumber(item.confidence_score),
            0
          ) / total
        )
      : 0;

    const avgClarity = total
      ? safeNumber(
          submissions.reduce(
            (sum, item) => sum + safeNumber(item.clarity_score),
            0
          ) / total
        )
      : 0;

    const strongCount = submissions.filter(
      (item) => safeNumber(item.overall_score) >= 80
    ).length;

    const needsWorkCount = submissions.filter(
      (item) => safeNumber(item.overall_score) < 60
    ).length;

    return {
      total,
      avgOverall,
      avgConfidence,
      avgClarity,
      strongCount,
      needsWorkCount,
    };
  }, [submissions]);

  const filteredSubmissions = useMemo(() => {
    const search = searchText.trim().toLowerCase();

    return submissions.filter((item) => {
      const score = safeNumber(item.overall_score);

      const matchesSearch =
        !search ||
        String(item.name || "").toLowerCase().includes(search) ||
        String(item.email || "").toLowerCase().includes(search) ||
        String(item.topic || "").toLowerCase().includes(search);

      const matchesScore =
        scoreFilter === "all" ||
        (scoreFilter === "strong" && score >= 80) ||
        (scoreFilter === "moderate" && score >= 60 && score < 80) ||
        (scoreFilter === "weak" && score < 60);

      return matchesSearch && matchesScore;
    });
  }, [submissions, searchText, scoreFilter]);

  return (
    <div className="adminCommunicationPage">
      <section className="adminCommunicationHero">
        <div>
          <p className="adminCommunicationEyebrow">Admin • Communication</p>
          <h1>Communication Submissions</h1>
          <p>
            Review student speaking practice attempts, confidence score, clarity
            score, overall performance, and students who need improvement.
          </p>
        </div>

        <button
          type="button"
          className="adminCommunicationSecondaryBtn"
          onClick={loadSubmissions}
        >
          Refresh
        </button>
      </section>

      {message ? <div className="adminCommunicationMessage">{message}</div> : null}

      <section className="adminCommunicationStatsGrid">
        <div className="adminCommunicationStatCard">
          <span>Total Attempts</span>
          <strong>{loading ? "..." : analytics.total}</strong>
          <p>Total communication practice submissions.</p>
        </div>

        <div className="adminCommunicationStatCard success">
          <span>Average Overall</span>
          <strong>{loading ? "..." : `${analytics.avgOverall}%`}</strong>
          <p>Average overall communication score.</p>
        </div>

        <div className="adminCommunicationStatCard">
          <span>Average Confidence</span>
          <strong>{loading ? "..." : `${analytics.avgConfidence}%`}</strong>
          <p>Average confidence score.</p>
        </div>

        <div className="adminCommunicationStatCard">
          <span>Average Clarity</span>
          <strong>{loading ? "..." : `${analytics.avgClarity}%`}</strong>
          <p>Average clarity score.</p>
        </div>

        <div className="adminCommunicationStatCard success">
          <span>Strong Students</span>
          <strong>{loading ? "..." : analytics.strongCount}</strong>
          <p>Students scoring 80% and above.</p>
        </div>

        <div className="adminCommunicationStatCard danger">
          <span>Needs Work</span>
          <strong>{loading ? "..." : analytics.needsWorkCount}</strong>
          <p>Students scoring below 60%.</p>
        </div>
      </section>

      <section className="adminCommunicationPanel">
        <div className="adminCommunicationPanelHeader">
          <div>
            <h2>All Communication Reports</h2>
            <p>
              Showing {filteredSubmissions.length} of {submissions.length}{" "}
              submissions.
            </p>
          </div>

          <div className="adminCommunicationFilters">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search name, email, topic..."
            />

            <select
              value={scoreFilter}
              onChange={(e) => setScoreFilter(e.target.value)}
            >
              <option value="all">All Scores</option>
              <option value="strong">Strong 80+</option>
              <option value="moderate">Moderate 60-79</option>
              <option value="weak">Needs Work Below 60</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setSearchText("");
                setScoreFilter("all");
              }}
            >
              Clear
            </button>
          </div>
        </div>

        <div className="adminCommunicationTableWrap">
          <table className="adminCommunicationTable">
            <thead>
              <tr>
                <th>Student</th>
                <th>Email</th>
                <th>Topic</th>
                <th>Overall</th>
                <th>Confidence</th>
                <th>Clarity</th>
                <th>Status</th>
                <th>Attempt Date</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8">Loading communication submissions...</td>
                </tr>
              ) : filteredSubmissions.length ? (
                filteredSubmissions.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name || "Student"}</td>
                    <td>{item.email || "—"}</td>
                    <td>{item.topic || "Speaking Practice"}</td>
                    <td>{safeNumber(item.overall_score)}%</td>
                    <td>{safeNumber(item.confidence_score)}%</td>
                    <td>{safeNumber(item.clarity_score)}%</td>
                    <td>
                      <span
                        className={`communicationScorePill ${getStatusClass(
                          item.overall_score
                        )}`}
                      >
                        {getStatusLabel(item.overall_score)}
                      </span>
                    </td>
                    <td>{formatDateTime(item.attempt_date || item.created_at)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8">No communication submissions found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}