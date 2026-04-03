import React from "react";
import { Link } from "react-router-dom";

export default function SubmissionHistory({ submissions }) {
  return (
    <div className="lc-panel">
      <h3>Submission History</h3>

      {submissions?.length ? (
        <div className="submissionList">
          {submissions.map((item) => (
            <div className="submissionCard" key={item.id}>
              <div>
                <strong>{item.language}</strong>
                <p>{item.verdict}</p>
                <small>
                  {item.execution_time_ms ?? "-"} ms • {item.memory_used_kb ?? "-"} KB
                </small>
                <br />
                <small>{item.created_at ? new Date(item.created_at).toLocaleString() : ""}</small>
              </div>

              <div className="submissionRight">
                <span className="submissionScore">
                  {item.passed_count}/{item.total_count}
                </span>
                <Link to={`/student/submission/${item.id}`} className="viewSubmissionBtn">
                  View
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p>No submissions yet.</p>
      )}
    </div>
  );
}