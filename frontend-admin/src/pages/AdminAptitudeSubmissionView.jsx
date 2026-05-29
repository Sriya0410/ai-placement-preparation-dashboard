import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getAdminAptitudeSubmissionById } from "../services/adminAptitudeSubmissionService";
import "../styles/admin-aptitude-submissions.css";

export default function AdminAptitudeSubmissionView() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [result, setResult] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSubmission = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await getAdminAptitudeSubmissionById(id);

      if (res?.success) {
        setResult(res.data?.result || null);
        setAnswers(Array.isArray(res.data?.answers) ? res.data.answers : []);
      } else {
        setError(res?.message || "Failed to load aptitude submission.");
        setResult(null);
        setAnswers([]);
      }
    } catch (err) {
      console.error("LOAD APTITUDE SUBMISSION DETAIL ERROR:", err);
      setError(
        err?.response?.data?.message ||
          "Failed to load aptitude submission details."
      );
      setResult(null);
      setAnswers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmission();
  }, [id]);

  const summary = useMemo(() => {
    const total = answers.length;
    const correct = answers.filter((item) => Number(item.is_correct) === 1)
      .length;
    const answered = answers.filter((item) => item.selected_option).length;
    const wrong = answered - correct;
    const unanswered = total - answered;

    return { total, correct, wrong, unanswered };
  }, [answers]);

  if (loading) {
    return (
      <div className="adminAptitudeSubmissionsPage">
        <div className="adminAptitudePanel">Loading aptitude submission...</div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="adminAptitudeSubmissionsPage">
        <div className="adminAptitudePanel">
          <h2>Submission Not Found</h2>
          <p>{error || "Requested aptitude submission could not be found."}</p>

          <button
            type="button"
            className="adminAptitudeSecondaryBtn"
            onClick={() => navigate("/admin/aptitude-submissions")}
          >
            Back to Submissions
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="adminAptitudeSubmissionsPage">
      <section className="adminAptitudeHero">
        <div>
          <p className="adminAptitudeEyebrow">Admin • Aptitude Review</p>
          <h1>Aptitude Submission Detail</h1>
          <p>
            Review student aptitude score, answer choices, correct options, and
            question-wise performance.
          </p>
        </div>

        <div className="adminAptitudeHeroActions">
          <button
            type="button"
            className="adminAptitudeSecondaryBtn"
            onClick={loadSubmission}
          >
            Refresh
          </button>

          <button
            type="button"
            className="adminAptitudeSecondaryBtn"
            onClick={() => navigate("/admin/aptitude-submissions")}
          >
            Back
          </button>
        </div>
      </section>

      {error ? <div className="adminAptitudeError">{error}</div> : null}

      <section className="adminAptitudeStatsGrid">
        <div className="adminAptitudeStatCard">
          <span>Student</span>
          <strong>{result.student_name || "Student"}</strong>
          <p>{result.student_email || "No email"}</p>
        </div>

        <div className="adminAptitudeStatCard success">
          <span>Score</span>
          <strong>
            {result.score ?? 0}/{result.total_marks ?? 0}
          </strong>
          <p>Total marks obtained.</p>
        </div>

        <div className="adminAptitudeStatCard">
          <span>Percentage</span>
          <strong>{result.percentage ?? 0}%</strong>
          <p>Overall test percentage.</p>
        </div>

        <div className="adminAptitudeStatCard success">
          <span>Correct</span>
          <strong>{summary.correct}</strong>
          <p>Correctly answered questions.</p>
        </div>

        <div className="adminAptitudeStatCard danger">
          <span>Wrong</span>
          <strong>{summary.wrong}</strong>
          <p>Wrong answered questions.</p>
        </div>

        <div className="adminAptitudeStatCard warning">
          <span>Unanswered</span>
          <strong>{summary.unanswered}</strong>
          <p>Questions not answered.</p>
        </div>
      </section>

      <section className="adminAptitudePanel">
        <h2>Test Information</h2>

        <div className="adminAptitudeInfoGrid">
          <div>
            <span>Test ID</span>
            <strong>#{result.id}</strong>
          </div>

          <div>
            <span>Status</span>
            <strong>{result.status || "—"}</strong>
          </div>

          <div>
            <span>Total Questions</span>
            <strong>{result.total_questions || answers.length}</strong>
          </div>

          <div>
            <span>Started At</span>
            <strong>{formatDate(result.started_at)}</strong>
          </div>

          <div>
            <span>Submitted At</span>
            <strong>{formatDate(result.submitted_at)}</strong>
          </div>
        </div>
      </section>

      <section className="adminAptitudePanel">
        <div className="adminAptitudePanelHeader">
          <div>
            <h2>Question-wise Answer Review</h2>
            <p>
              Admin can verify selected option, correct option, marks, and answer
              status for every question.
            </p>
          </div>
        </div>

        <div className="adminAptitudeReviewGrid">
          {answers.length ? (
            answers.map((item, index) => (
              <div
                className={`adminAptitudeReviewCard ${
                  Number(item.is_correct) === 1 ? "correct" : "wrong"
                }`}
                key={item.id || index}
              >
                <div className="adminAptitudeReviewTop">
                  <span>{item.section || "Aptitude"}</span>
                  <span
                    className={`aptitudeStatusBadge ${
                      Number(item.is_correct) === 1 ? "submitted" : "wrong"
                    }`}
                  >
                    {Number(item.is_correct) === 1 ? "Correct" : "Wrong"}
                  </span>
                </div>

                <h3>Q{index + 1}</h3>
                <p>{item.question}</p>

                <div className="adminAptitudeOptions">
                  <p>
                    <strong>A.</strong> {item.option_a}
                  </p>
                  <p>
                    <strong>B.</strong> {item.option_b}
                  </p>
                  <p>
                    <strong>C.</strong> {item.option_c}
                  </p>
                  <p>
                    <strong>D.</strong> {item.option_d}
                  </p>
                </div>

                <div className="adminAptitudeAnswerLine">
                  <span>Student Answer</span>
                  <strong>{item.selected_option || "Not Answered"}</strong>
                </div>

                <div className="adminAptitudeAnswerLine">
                  <span>Correct Answer</span>
                  <strong>{item.correct_option || "—"}</strong>
                </div>

                <div className="adminAptitudeAnswerLine">
                  <span>Marks</span>
                  <strong>
                    {item.marks_obtained ?? 0}/{item.marks ?? 1}
                  </strong>
                </div>
              </div>
            ))
          ) : (
            <div className="adminAptitudeEmpty">No answer records found.</div>
          )}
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