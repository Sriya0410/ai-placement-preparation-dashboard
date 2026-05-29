import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getAdminCodingSubmissionById } from "../services/adminCodingSubmissionService";
import "../styles/admin-code-submissions.css";

export default function AdminCodeSubmissionView() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSubmission = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await getAdminCodingSubmissionById(id);

      if (res?.success) {
        setSubmission(res.data || null);
      } else {
        setError(res?.message || "Failed to load submission.");
        setSubmission(null);
      }
    } catch (err) {
      console.error("LOAD SUBMISSION DETAIL ERROR:", err);
      setError(
        err?.response?.data?.message || "Failed to load submission details."
      );
      setSubmission(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmission();
  }, [id]);

  const code = useMemo(() => {
    return (
      submission?.source_code ||
      submission?.submitted_code ||
      submission?.code ||
      submission?.solution_code ||
      ""
    );
  }, [submission]);

  if (loading) {
    return (
      <div className="adminCodeSubmissionsPage">
        <div className="adminCodePanel">Loading submission details...</div>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="adminCodeSubmissionsPage">
        <div className="adminCodePanel">
          <h2>Submission Not Found</h2>
          <p>{error || "Requested submission could not be found."}</p>
          <button
            type="button"
            className="adminCodeSecondaryBtn"
            onClick={() => navigate("/admin/code-submissions")}
          >
            Back to Submissions
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="adminCodeSubmissionsPage">
      <section className="adminCodeHero">
        <div>
          <p className="adminCodeEyebrow">Admin • Coding Review</p>
          <h1>Submission Detail Review</h1>
          <p>
            Review student code, verdict, execution result, problem details, and
            test case performance.
          </p>
        </div>

        <div className="adminCodeHeroActions">
          <button
            type="button"
            className="adminCodeSecondaryBtn"
            onClick={loadSubmission}
          >
            Refresh
          </button>

          <button
            type="button"
            className="adminCodeSecondaryBtn"
            onClick={() => navigate("/admin/code-submissions")}
          >
            Back
          </button>
        </div>
      </section>

      {error ? <div className="adminCodeError">{error}</div> : null}

      <section className="adminCodeDetailGrid">
        <div className="adminCodePanel">
          <h2>Student Details</h2>

          <div className="adminCodeInfoList">
            <div>
              <span>Name</span>
              <strong>{submission.student_name || "Student"}</strong>
            </div>

            <div>
              <span>Email</span>
              <strong>{submission.student_email || "—"}</strong>
            </div>

            <div>
              <span>User ID</span>
              <strong>{submission.user_id || "—"}</strong>
            </div>
          </div>
        </div>

        <div className="adminCodePanel">
          <h2>Submission Result</h2>

          <div className="adminCodeInfoList">
            <div>
              <span>Verdict</span>
              <strong>
                <span className={`adminCodeBadge ${getVerdictClass(submission.verdict)}`}>
                  {submission.verdict || "Submitted"}
                </span>
              </strong>
            </div>

            <div>
              <span>Passed Test Cases</span>
              <strong>
                {submission.passed_count ?? 0}/{submission.total_count ?? 0}
              </strong>
            </div>

            <div>
              <span>Language</span>
              <strong>{formatLanguage(submission.language)}</strong>
            </div>

            <div>
              <span>Execution Time</span>
              <strong>{submission.execution_time_ms ?? "—"} ms</strong>
            </div>

            <div>
              <span>Memory Used</span>
              <strong>{submission.memory_used_kb ?? "—"} KB</strong>
            </div>

            <div>
              <span>Submitted At</span>
              <strong>{formatDate(submission.created_at)}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="adminCodePanel">
        <h2>Problem Details</h2>

        <div className="adminCodeProblemHeader">
          <div>
            <h3>{submission.problem_title || "Problem"}</h3>
            <p>
              {submission.category_name || "General"} •{" "}
              {submission.problem_difficulty || "Difficulty"}
            </p>
          </div>

          <span className="adminCodeBadge pending">
            Problem ID: {submission.problem_id}
          </span>
        </div>

        {submission.problem_description ? (
          <div className="adminCodeTextBlock">
            <h4>Description</h4>
            <p>{submission.problem_description}</p>
          </div>
        ) : null}

        {submission.input_format ? (
          <div className="adminCodeTextBlock">
            <h4>Input Format</h4>
            <pre>{submission.input_format}</pre>
          </div>
        ) : null}

        {submission.output_format ? (
          <div className="adminCodeTextBlock">
            <h4>Output Format</h4>
            <pre>{submission.output_format}</pre>
          </div>
        ) : null}
      </section>

      <section className="adminCodePanel">
        <div className="adminCodePanelHeader">
          <div>
            <h2>Submitted Code</h2>
            <p>Code submitted by the student for this problem.</p>
          </div>
        </div>

        <pre className="adminCodeViewer">
          {code || "Submitted code is not available in this record."}
        </pre>
      </section>

      {submission.error_message || submission.stderr ? (
        <section className="adminCodePanel">
          <h2>Error Details</h2>
          <pre className="adminCodeViewer error">
            {submission.error_message || submission.stderr}
          </pre>
        </section>
      ) : null}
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