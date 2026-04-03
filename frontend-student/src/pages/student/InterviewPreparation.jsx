import React, { useEffect, useMemo, useState } from "react";
import API from "../../services/api";
import "../../styles/student/mock-interview.css";

export default function InterviewPreparation() {
  const [mode, setMode] = useState("MIXED");
  const [questionCount, setQuestionCount] = useState(5);
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [history, setHistory] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadHistory = async () => {
    try {
      const res = await API.get("/mock-interviews/my-attempts");
      setHistory(res.data?.data || []);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const stats = useMemo(() => {
    const totalInterviews = history.length;
    const bestScore = totalInterviews
      ? Math.max(...history.map((x) => Number(x.overall_score || 0)))
      : 0;
    const averageScore = totalInterviews
      ? Math.round(
          history.reduce(
            (sum, item) => sum + Number(item.overall_score || 0),
            0
          ) / totalInterviews
        )
      : 0;
    const latestMode = history[0]?.mode || "—";

    return {
      totalInterviews,
      bestScore,
      averageScore,
      latestMode,
    };
  }, [history]);

  const startInterview = async () => {
    try {
      setLoading(true);

      const res = await API.post("/mock-interviews/start", {
        mode,
        question_count: Number(questionCount),
        title: `${mode} Mock Interview`,
      });

      setAttempt(res.data?.data || null);
      setAnswers({});
      setResult(null);
    } catch (error) {
      console.error(error);
      alert(error?.response?.data?.message || "Failed to start mock interview");
    } finally {
      setLoading(false);
    }
  };

  const continueInterview = async (item) => {
    try {
      setLoading(true);

      const res = await API.post("/mock-interviews/start", {
        mode: item.mode,
        question_count: item.total_questions || 5,
        title: item.title || `${item.mode} Mock Interview`,
      });

      setAttempt(res.data?.data || null);
      setAnswers({});
      setResult(null);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (error) {
      console.error(error);
      alert(
        error?.response?.data?.message || "Failed to continue mock interview"
      );
    } finally {
      setLoading(false);
    }
  };

  const submitInterview = async () => {
    if (!attempt?.attempt_id) return;

    const responses = (attempt.questions || []).map((q) => ({
      question_id: q.id,
      answer_text: answers[q.id] || "",
    }));

    try {
      setLoading(true);

      const res = await API.post("/mock-interviews/submit", {
        attempt_id: attempt.attempt_id,
        responses,
      });

      setResult(res.data?.data || null);
      await loadHistory();
    } catch (error) {
      console.error(error);
      alert(
        error?.response?.data?.message || "Failed to submit mock interview"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mockInterviewPage">
      <div className="premiumHero">
        <div>
          <p className="heroEyebrow">Interview Arena</p>
          <h1>Train with realistic mock interviews</h1>
          <p className="heroText">
            Practice HR, technical, and mixed interviews with guided feedback
            and score tracking.
          </p>
        </div>
      </div>

      <div className="mockTopGrid">
        <div className="glass panel">
          <h2>Start New Interview</h2>

          <div className="formGrid">
            <label>
              Mode
              <select
                className="darkSelect"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
              >
                <option value="HR">HR</option>
                <option value="TECHNICAL">Technical</option>
                <option value="MIXED">Mixed</option>
              </select>
            </label>

            <label>
              Questions
              <input
                type="number"
                min="3"
                max="10"
                value={questionCount}
                onChange={(e) => setQuestionCount(e.target.value)}
              />
            </label>
          </div>

          <button
            className="primaryBtn"
            onClick={startInterview}
            disabled={loading}
          >
            {loading ? "Starting..." : "Start Mock Interview"}
          </button>
        </div>

        <div className="glass panel">
          <h2>Recent Performance</h2>

          <div className="miniCards">
            <div className="miniCard">
              <span>Total Interviews</span>
              <strong>{stats.totalInterviews}</strong>
            </div>

            <div className="miniCard">
              <span>Best Score</span>
              <strong>{stats.bestScore}</strong>
            </div>

            <div className="miniCard">
              <span>Average Score</span>
              <strong>{stats.averageScore}</strong>
            </div>

            <div className="miniCard">
              <span>Latest Mode</span>
              <strong>{stats.latestMode}</strong>
            </div>
          </div>
        </div>
      </div>

      {attempt?.questions?.length ? (
        <div className="glass panel interviewSessionPanel">
          <div className="sectionTitleRow">
            <h2>Interview Questions</h2>
            <span className="statusBadge activeBadge">Live Interview</span>
          </div>

          <div className="questionList">
            {attempt.questions.map((question, index) => (
              <div key={question.id} className="questionCard">
                <div className="questionHead">
                  <span>Q{index + 1}</span>
                  <span>
                    {question.category} • {question.difficulty}
                  </span>
                </div>

                <h3>{question.question_text}</h3>

                <textarea
                  rows="6"
                  placeholder="Write your answer here..."
                  value={answers[question.id] || ""}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [question.id]: e.target.value,
                    }))
                  }
                />
              </div>
            ))}
          </div>

          <button
            className="primaryBtn"
            onClick={submitInterview}
            disabled={loading}
          >
            {loading ? "Submitting..." : "Submit Interview"}
          </button>
        </div>
      ) : null}

      {result ? (
        <div className="glass panel resultPanel">
          <h2>Interview Result</h2>

          <div className="resultHeroScore">{result.overall_score}</div>

          <div className="scoreGrid">
            <div>
              <span>Communication</span>
              <strong>{result.communication_score}</strong>
            </div>
            <div>
              <span>Technical</span>
              <strong>{result.technical_score}</strong>
            </div>
            <div>
              <span>Problem Solving</span>
              <strong>{result.problem_solving_score}</strong>
            </div>
            <div>
              <span>Confidence</span>
              <strong>{result.confidence_score}</strong>
            </div>
          </div>

          <div className="twoColInfo">
            <div>
              <h4>Feedback</h4>
              <p>{result.feedback}</p>
            </div>
            <div>
              <h4>Recommendation</h4>
              <p>{result.recommendation}</p>
            </div>
          </div>

          <div className="twoColInfo">
            <div>
              <h4>Strengths</h4>
              <p>{result.strengths || "—"}</p>
            </div>
            <div>
              <h4>Improvements</h4>
              <p>{result.improvements || "—"}</p>
            </div>
          </div>
        </div>
      ) : null}

      <div className="glass panel">
        <h2>Interview History</h2>

        <div className="historyTableWrap">
          <table className="premiumTable">
            <thead>
              <tr>
                <th>Title</th>
                <th>Mode</th>
                <th>Questions</th>
                <th>Overall</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {history.length ? (
                history.map((item) => {
                  const isCompleted = !!item.completed_at;

                  return (
                    <tr key={item.id}>
                      <td>{item.title}</td>
                      <td>{item.mode}</td>
                      <td>
                        {item.answered_questions}/{item.total_questions}
                      </td>
                      <td>{item.overall_score || "—"}</td>
                      <td>
                        {isCompleted ? (
                          <span className="statusBadge completedBadge">
                            Completed
                          </span>
                        ) : (
                          <span className="statusBadge pendingBadge">
                            Incomplete
                          </span>
                        )}
                      </td>
                      <td>
                        {isCompleted ? (
                          <span className="completedText">
                            {new Date(item.completed_at).toLocaleString()}
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="secondaryBtn continueBtn"
                            onClick={() => continueInterview(item)}
                          >
                            Continue
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6">No mock interviews yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}