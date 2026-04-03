import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getTestResult } from "../../services/aptitudeService";
import "../../styles/pages/aptitude.css";

const AptitudeResult = () => {
  const { testId } = useParams();
  const navigate = useNavigate();

  const [result, setResult] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadResult = async () => {
      try {
        const res = await getTestResult(testId);
        setResult(res?.result || null);
        setAnswers(res?.answers || []);
      } catch (error) {
        alert(error?.response?.data?.message || "Failed to fetch result");
      } finally {
        setLoading(false);
      }
    };

    loadResult();
  }, [testId]);

  const summary = useMemo(() => {
    const total = answers.length;
    const correct = answers.filter((item) => item.is_correct).length;
    const wrong = total - correct;
    return { total, correct, wrong };
  }, [answers]);

  if (loading) {
    return (
      <div className="aptitudePage">
        <div className="aptitudeLoading">Loading result...</div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="aptitudePage">
        <div className="aptitudeLoading">Result not found.</div>
      </div>
    );
  }

  return (
    <div className="aptitudePage">
      <div className="aptitudePageTopBar">
        <button
          type="button"
          className="aptitudeBackBtn"
          onClick={() => navigate("/student/aptitude")}
        >
          ← Back to Aptitude Home
        </button>
      </div>

      <div className="aptitudeResultHeader">
        <h1>Aptitude Result</h1>
        <p>Your latest aptitude performance summary and answer review.</p>
      </div>

      <div className="aptitudeResultSummaryGrid">
        <div className="aptitudeSummaryCard">
          <p>Score</p>
          <h2>
            {result.score} / {result.total_marks}
          </h2>
        </div>

        <div className="aptitudeSummaryCard">
          <p>Percentage</p>
          <h2>{result.percentage}%</h2>
        </div>

        <div className="aptitudeSummaryCard">
          <p>Correct Answers</p>
          <h2>{summary.correct}</h2>
        </div>

        <div className="aptitudeSummaryCard">
          <p>Wrong / Unanswered</p>
          <h2>{summary.wrong}</h2>
        </div>
      </div>

      <div className="aptitudeResultActions">
        <button
          type="button"
          className="aptitudeSecondaryBtn"
          onClick={() => navigate("/student/aptitude")}
        >
          Back to Aptitude Home
        </button>

        <button
          type="button"
          className="aptitudePrimaryBtn"
          onClick={() => navigate("/student/aptitude/history")}
        >
          View History
        </button>
      </div>

      <div className="aptitudeReviewGrid">
        {answers.map((item, index) => (
          <div
            key={index}
            className={`aptitudeReviewCard small ${
              item.is_correct ? "correct" : "wrong"
            }`}
          >
            <div className="aptitudeReviewTop">
              <span className="aptitudeSectionTag">{item.section}</span>
              <span
                className={`aptitudeResultBadge ${
                  item.is_correct ? "correct" : "wrong"
                }`}
              >
                {item.is_correct ? "Correct" : "Wrong"}
              </span>
            </div>

            <h3 className="aptitudeReviewQuestion">Q{index + 1}</h3>

            <p className="aptitudeReviewText">{item.question}</p>
            <p>
              <strong>Your Answer:</strong>{" "}
              {item.selected_option || "Not Answered"}
            </p>
            <p>
              <strong>Correct:</strong> {item.correct_option}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AptitudeResult;