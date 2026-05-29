import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAdminCodingSubmissions } from "../services/adminCodingSubmissionService";
import "../styles/admin-code-submissions.css";

export default function AdminCodeSubmissions() {
  const [submissions, setSubmissions] = useState([]);
  const [stats, setStats] = useState({
    totalSubmissions: 0,
    acceptedSubmissions: 0,
    failedSubmissions: 0,
    activeStudents: 0,
    attemptedProblems: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchText, setSearchText] = useState("");
  const [verdict, setVerdict] = useState("all");
  const [language, setLanguage] = useState("all");

  const navigate = useNavigate();

  const loadSubmissions = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await getAdminCodingSubmissions({
        search: searchText,
        verdict,
        language,
      });

      if (res?.success) {
        setStats(res.data?.stats || {});
        setSubmissions(Array.isArray(res.data?.submissions) ? res.data.submissions : []);
      } else {
        setError(res?.message || "Failed to load coding submissions.");
        setStats({});
        setSubmissions([]);
      }
    } catch (err) {
      console.error("LOAD CODING SUBMISSIONS ERROR:", err);
      setError(
        err?.response?.data?.message || "Failed to load coding submissions."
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
        String(item.problem_title || "").toLowerCase().includes(search) ||
        String(item.language || "").toLowerCase().includes(search) ||
        String(item.verdict || "").toLowerCase().includes(search);

      const matchesVerdict =
        verdict === "all" ||
        String(item.verdict || "").toLowerCase() === verdict.toLowerCase();

      const matchesLanguage =
        language === "all" ||
        String(item.language || "").toLowerCase() === language.toLowerCase();

      return matchesSearch && matchesVerdict && matchesLanguage;
    });
  }, [submissions, searchText, verdict, language]);

  const acceptedRate = useMemo(() => {
    const total = Number(stats?.totalSubmissions || 0);
    const accepted = Number(stats?.acceptedSubmissions || 0);

    if (!total) return 0;

    return Number(((accepted / total) * 100).toFixed(2));
  }, [stats]);

  return (
    <div className="adminCodeSubmissionsPage">
      <section className="adminCodeHero">
        <div>
          <p className="adminCodeEyebrow">Admin • Coding</p>
          <h1>Student Code Submissions</h1>
          <p>
            Review submitted code, verdicts, language usage, solved attempts,
            execution time, and student-wise coding performance.
          </p>
        </div>

        <button type="button" className="adminCodeSecondaryBtn" onClick={loadSubmissions}>
          Refresh
        </button>
      </section>

      {error ? <div className="adminCodeError">{error}</div> : null}

      <section className="adminCodeStatsGrid">
        <div className="adminCodeStatCard">
          <span>Total Submissions</span>
          <strong>{loading ? "..." : stats?.totalSubmissions || 0}</strong>
          <p>All submitted coding attempts.</p>
        </div>

        <div className="adminCodeStatCard success">
          <span>Accepted</span>
          <strong>{loading ? "..." : stats?.acceptedSubmissions || 0}</strong>
          <p>Submissions with accepted verdict.</p>
        </div>

        <div className="adminCodeStatCard danger">
          <span>Failed Attempts</span>
          <strong>{loading ? "..." : stats?.failedSubmissions || 0}</strong>
          <p>Wrong answer, runtime error, or failed submissions.</p>
        </div>

        <div className="adminCodeStatCard">
          <span>Acceptance Rate</span>
          <strong>{loading ? "..." : `${acceptedRate}%`}</strong>
          <p>Accepted submissions percentage.</p>
        </div>

        <div className="adminCodeStatCard">
          <span>Active Students</span>
          <strong>{loading ? "..." : stats?.activeStudents || 0}</strong>
          <p>Students who submitted at least once.</p>
        </div>

        <div className="adminCodeStatCard">
          <span>Attempted Problems</span>
          <strong>{loading ? "..." : stats?.attemptedProblems || 0}</strong>
          <p>Problems attempted by students.</p>
        </div>
      </section>

      <section className="adminCodePanel">
        <div className="adminCodePanelHeader">
          <div>
            <h2>All Code Submissions</h2>
            <p>
              Showing {filteredSubmissions.length} of {submissions.length} submissions.
            </p>
          </div>

          <div className="adminCodeFilters">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search student, email, problem, language..."
            />

            <select value={verdict} onChange={(e) => setVerdict(e.target.value)}>
              <option value="all">All Verdicts</option>
              <option value="accepted">Accepted</option>
              <option value="wrong answer">Wrong Answer</option>
              <option value="runtime error">Runtime Error</option>
              <option value="compilation error">Compilation Error</option>
            </select>

            <select value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="all">All Languages</option>
              <option value="python">Python</option>
              <option value="c">C</option>
              <option value="cpp">C++</option>
              <option value="java">Java</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setSearchText("");
                setVerdict("all");
                setLanguage("all");
              }}
            >
              Clear
            </button>
          </div>
        </div>

        <div className="adminCodeTableWrap">
          <table className="adminCodeTable">
            <thead>
              <tr>
                <th>Student</th>
                <th>Email</th>
                <th>Problem</th>
                <th>Difficulty</th>
                <th>Language</th>
                <th>Verdict</th>
                <th>Passed</th>
                <th>Time</th>
                <th>Submitted</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="10">Loading submissions...</td>
                </tr>
              ) : filteredSubmissions.length ? (
                filteredSubmissions.map((item) => (
                  <tr key={item.id}>
                    <td>{item.student_name || "Student"}</td>
                    <td>{item.student_email || "—"}</td>
                    <td>{item.problem_title || "Problem"}</td>
                    <td>{item.problem_difficulty || "—"}</td>
                    <td>{formatLanguage(item.language)}</td>
                    <td>
                      <span className={`adminCodeBadge ${getVerdictClass(item.verdict)}`}>
                        {item.verdict || "Submitted"}
                      </span>
                    </td>
                    <td>
                      {item.passed_count ?? 0}/{item.total_count ?? 0}
                    </td>
                    <td>{item.execution_time_ms ?? "—"} ms</td>
                    <td>{formatDate(item.created_at)}</td>
                    <td>
                      <button
                        type="button"
                        className="adminCodePrimaryBtn small"
                        onClick={() => navigate(`/admin/code-submissions/${item.id}`)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="10">No coding submissions found.</td>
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

function formatLanguage(value = "") {
  const key = String(value || "").toLowerCase();

  if (key === "cpp") return "C++";
  if (key === "c") return "C";
  if (key === "java") return "Java";
  if (key === "python") return "Python";

  return value || "—";
}

function getVerdictClass(value = "") {
  const key = String(value || "").toLowerCase();

  if (key.includes("accepted")) return "accepted";
  if (key.includes("wrong")) return "wrong";
  if (key.includes("runtime")) return "runtime";
  if (key.includes("compile")) return "compile";

  return "pending";
}