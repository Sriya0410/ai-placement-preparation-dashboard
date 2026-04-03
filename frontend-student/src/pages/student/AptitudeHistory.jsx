import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getMyAptitudeHistory } from "../../services/aptitudeService";
import "../../styles/pages/aptitude.css";

const AptitudeHistory = () => {
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const res = await getMyAptitudeHistory();
        setHistory(res?.history || []);
      } catch (error) {
        alert(error?.response?.data?.message || "Failed to fetch history");
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, []);

  const overallScore = useMemo(() => {
    if (!history.length) return 0;
    const total = history.reduce(
      (sum, item) => sum + Number(item.percentage || 0),
      0
    );
    return Math.round(total / history.length);
  }, [history]);

  if (loading) {
    return (
      <div className="aptitudePage">
        <div className="aptitudeLoading">Loading history...</div>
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
        <h1>My Aptitude History</h1>
        <p>Track all your previous aptitude attempts and results.</p>
      </div>

      {history.length ? (
        <div className="aptitudeOverallScoreCard">
          <div>
            <p className="aptitudeSmallLabel">Overall Aptitude Score</p>
            <h2>{overallScore}%</h2>
          </div>
          <span>{history.length} Attempt(s)</span>
        </div>
      ) : null}

      {!history.length ? (
        <div className="aptitudeEmptyState">
          <p>No test history found.</p>
          <button
            type="button"
            className="aptitudePrimaryBtn"
            onClick={() => navigate("/student/aptitude")}
          >
            Start New Test
          </button>
        </div>
      ) : (
        <div className="aptitudeHistoryGrid">
          {history.map((item) => (
            <div key={item.id} className="aptitudeHistoryCard">
              <div className="aptitudeHistoryTop">
                <h3>Test #{item.id}</h3>
                <span className="aptitudeStatusBadge">{item.status}</span>
              </div>

              <div className="aptitudeHistoryBody">
                <p>
                  <strong>Score:</strong> {item.score} / {item.total_marks}
                </p>
                <p>
                  <strong>Percentage:</strong> {item.percentage}%
                </p>
                <p>
                  <strong>Total Questions:</strong> {item.total_questions}
                </p>
              </div>

              <div className="aptitudeHistoryActions">
                <button
                  type="button"
                  className="aptitudeSecondaryBtn"
                  onClick={() => navigate(`/student/aptitude/result/${item.id}`)}
                >
                  View Result
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AptitudeHistory;