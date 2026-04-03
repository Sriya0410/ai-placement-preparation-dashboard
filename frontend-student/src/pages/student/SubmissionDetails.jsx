import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getSubmissionDetails } from "../../services/codeService";
import "../../styles/pages/solve-problem.css";

export default function SubmissionDetails() {
  const { submissionId } = useParams();
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSubmission();
  }, [submissionId]);

  const loadSubmission = async () => {
    try {
      setLoading(true);
      const res = await getSubmissionDetails(submissionId);
      if (res?.success) {
        setSubmission(res.data);
      } else {
        setSubmission(null);
      }
    } catch (error) {
      console.error("LOAD SUBMISSION DETAILS ERROR:", error);
      setSubmission(null);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="solveProblemPage">
        <div className="solveCard">Loading...</div>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="solveProblemPage">
        <div className="solveCard">Submission not found.</div>
      </div>
    );
  }

  return (
    <div className="solveProblemPage">
      <div className="solveTopNav">
        <Link to="/student/problems" className="backBtn">
          ← Back to Problems
        </Link>
      </div>

      <div className="solveCard">
        <p className="solveEyebrow">Submission Details</p>
        <h2>Submission #{submission.id}</h2>

        <div className="solveMeta">
          <span>{submission.verdict}</span>
          <span>{submission.language}</span>
          <span>
            {submission.passed_count}/{submission.total_count} Passed
          </span>
          <span>{submission.execution_time_ms ?? "-"} ms</span>
          <span>{submission.memory_used_kb ?? "-"} KB</span>
        </div>

        {submission.error_message ? (
          <div className="sectionBlock">
            <h3>Error</h3>
            <pre>{submission.error_message}</pre>
          </div>
        ) : null}

        <div className="sectionBlock">
          <h3>Source Code</h3>
          <pre>{submission.source_code}</pre>
        </div>

        {submission.stdout ? (
          <div className="sectionBlock">
            <h3>Stdout</h3>
            <pre>{submission.stdout}</pre>
          </div>
        ) : null}

        {submission.stderr ? (
          <div className="sectionBlock">
            <h3>Stderr</h3>
            <pre>{submission.stderr}</pre>
          </div>
        ) : null}
      </div>
    </div>
  );
}