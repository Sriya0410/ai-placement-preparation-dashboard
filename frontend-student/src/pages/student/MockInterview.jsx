import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  getMockInterviewDetails,
  getMyMockInterviews,
  startMockInterview,
  submitMockInterview,
} from "../../services/mockInterviewService";
import "../../styles/student/mock-interview.css";

const MODES = [
  { label: "Mixed", value: "MIXED" },
  { label: "HR", value: "HR" },
  { label: "Technical", value: "TECHNICAL" },
];

const QUESTION_OPTIONS = [3, 5, 7, 10];

const safeScore = (value) => {
  const num = Number(value || 0);
  return Number.isNaN(num) ? 0 : Math.round(num);
};

export default function InterviewPreparation() {
  const [mode, setMode] = useState("MIXED");
  const [questionCount, setQuestionCount] = useState(5);
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [history, setHistory] = useState([]);
  const [result, setResult] = useState(null);
  const [selectedDetails, setSelectedDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const activeInterviewRef = useRef(null);

  const loadHistory = async () => {
    try {
      const res = await getMyMockInterviews();

      if (res?.ok || res?.success) {
        setHistory(res?.data || []);
      } else {
        setHistory([]);
      }
    } catch (error) {
      console.error("Interview history error:", error);
      setMessage(
        error?.response?.data?.message || "Failed to load interview history"
      );
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const stats = useMemo(() => {
    const completed = history.filter((item) => item.completed_at);
    const totalInterviews = history.length;

    const bestScore = completed.length
      ? Math.max(...completed.map((item) => safeScore(item.overall_score)))
      : 0;

    const averageScore = completed.length
      ? Math.round(
          completed.reduce(
            (sum, item) => sum + Number(item.overall_score || 0),
            0
          ) / completed.length
        )
      : 0;

    const latestMode = history[0]?.mode || "—";

    return {
      totalInterviews,
      completedCount: completed.length,
      bestScore,
      averageScore,
      latestMode,
    };
  }, [history]);

  const startInterview = async () => {
    try {
      setLoading(true);
      setMessage("");
      setResult(null);
      setSelectedDetails(null);

      const res = await startMockInterview({
        mode,
        question_count: Number(questionCount || 5),
        title: `${mode} Mock Interview`,
      });

      console.log("START MOCK INTERVIEW RESPONSE:", res);

      if (res?.ok || res?.success) {
        const attemptData = res?.data || null;

        if (!attemptData?.questions?.length) {
          setMessage("Interview started, but no questions were returned.");
          setAttempt(null);
          await loadHistory();
          return;
        }

        setAttempt(attemptData);
        setAnswers({});
        setMessage("");

        setTimeout(() => {
          activeInterviewRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 150);
      } else {
        setMessage(res?.message || "Failed to start mock interview");
      }

      await loadHistory();
    } catch (error) {
      console.error("Start interview error:", error);
      setMessage(
        error?.response?.data?.message || "Failed to start mock interview"
      );
    } finally {
      setLoading(false);
    }
  };

  const submitInterview = async () => {
    if (!attempt?.attempt_id) {
      setMessage("Interview attempt not found");
      return;
    }

    const responses = (attempt.questions || []).map((question) => ({
      question_id: question.id,
      answer_text: answers[question.id] || "",
    }));

    const answeredCount = responses.filter((item) =>
      String(item.answer_text || "").trim()
    ).length;

    if (answeredCount === 0) {
      setMessage("Please answer at least one question before submitting.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const res = await submitMockInterview({
        attempt_id: attempt.attempt_id,
        responses,
      });

      console.log("SUBMIT MOCK INTERVIEW RESPONSE:", res);

      if (res?.ok || res?.success) {
        setResult(res?.data || null);
        setAttempt(null);
        setAnswers({});
        setSelectedDetails(null);
        setMessage(res?.message || "Mock interview submitted successfully.");

        await loadHistory();

        setTimeout(() => {
          document.getElementById("interviewResult")?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 150);
      } else {
        setMessage(res?.message || "Failed to submit mock interview");
      }
    } catch (error) {
      console.error("Submit interview error:", error);
      setMessage(
        error?.response?.data?.message || "Failed to submit mock interview"
      );
    } finally {
      setLoading(false);
    }
  };

  const viewInterviewResult = async (item) => {
    try {
      setLoading(true);
      setMessage("");
      setAttempt(null);
      setAnswers({});

      const res = await getMockInterviewDetails(item.id);

      if (res?.ok || res?.success) {
        setSelectedDetails(res?.data || null);
        setResult(res?.data?.attempt || null);

        setTimeout(() => {
          document.getElementById("interviewResult")?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 150);
      } else {
        setMessage(res?.message || "Failed to load interview result");
      }
    } catch (error) {
      console.error("View interview result error:", error);
      setMessage(
        error?.response?.data?.message || "Failed to load interview result"
      );
    } finally {
      setLoading(false);
    }
  };

  const resetSession = () => {
    setAttempt(null);
    setAnswers({});
    setResult(null);
    setSelectedDetails(null);
    setMessage("");
  };

  return (
    <div className="mockInterviewPage">
      <section className="premiumHero">
        <div>
          <p className="heroEyebrow">Interview Arena</p>
          <h1>Train with realistic mock interviews</h1>
          <p className="heroText">
            Practice HR, technical, and mixed interviews with guided feedback,
            detailed result checking, and score tracking.
          </p>
        </div>

        <div className="heroStatsGrid">
          <div className="statCard glass">
            <span>Total Interviews</span>
            <strong>{stats.totalInterviews}</strong>
          </div>

          <div className="statCard glass">
            <span>Completed</span>
            <strong>{stats.completedCount}</strong>
          </div>

          <div className="statCard glass">
            <span>Best Score</span>
            <strong>{stats.bestScore}</strong>
          </div>

          <div className="statCard glass">
            <span>Average Score</span>
            <strong>{stats.averageScore}</strong>
          </div>
        </div>
      </section>

      {message ? <div className="commMessage">{message}</div> : null}

      <section className="mockTopGrid" ref={activeInterviewRef}>
        <div className="glass panel">
          {!attempt?.questions?.length ? (
            <>
              <div className="sectionTitleRow">
                <div>
                  <h2>Start New Interview</h2>
                  <p className="panelSubText">
                    Select interview mode and number of questions.
                  </p>
                </div>
              </div>

              <div className="formGrid">
                <label>
                  Mode
                  <select
                    className="darkSelect"
                    value={mode ?? "MIXED"}
                    onChange={(e) => setMode(e.target.value)}
                  >
                    {MODES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Questions
                  <input
                    type="number"
                    min="3"
                    max="10"
                    value={questionCount ?? 5}
                    onChange={(e) => setQuestionCount(e.target.value || 5)}
                  />
                </label>
              </div>

              <div className="durationQuickRow">
                {QUESTION_OPTIONS.map((count) => (
                  <button
                    key={count}
                    type="button"
                    className={
                      Number(questionCount) === count
                        ? "durationChip active"
                        : "durationChip"
                    }
                    onClick={() => setQuestionCount(count)}
                  >
                    {count} Questions
                  </button>
                ))}
              </div>

              <div className="btnRow">
                <button
                  type="button"
                  className="primaryBtn"
                  onClick={startInterview}
                  disabled={loading}
                >
                  {loading ? "Starting..." : "Start Mock Interview"}
                </button>

                <button
                  type="button"
                  className="secondaryBtn"
                  onClick={resetSession}
                  disabled={loading}
                >
                  Clear
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="sectionTitleRow">
                <div>
                  <h2>Interview Questions</h2>
                  <p className="panelSubText">
                    Answer the questions below and submit to get your result.
                  </p>
                </div>

                <span className="statusBadge activeBadge">Live Interview</span>
              </div>

              <div className="questionList">
                {attempt.questions.map((question, index) => (
                  <div key={question.id} className="questionCard">
                    <div className="questionHead">
                      <span>Q{index + 1}</span>
                      <span>
                        {question.category || "Question"} •{" "}
                        {question.difficulty || "MEDIUM"}
                      </span>
                    </div>

                    <h3>{question.question_text}</h3>

                    <textarea
                      rows="6"
                      placeholder="Write your answer here..."
                      value={answers[question.id] ?? ""}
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

              <div className="btnRow">
                <button
                  type="button"
                  className="primaryBtn"
                  onClick={submitInterview}
                  disabled={loading}
                >
                  {loading ? "Submitting..." : "Submit Interview"}
                </button>

                <button
                  type="button"
                  className="secondaryBtn"
                  onClick={resetSession}
                  disabled={loading}
                >
                  Cancel Interview
                </button>
              </div>
            </>
          )}
        </div>

        <div className="glass panel">
          <h2>Recent Performance</h2>

          <div className="miniCards">
            <div className="miniCard">
              <span>Latest Mode</span>
              <strong>{stats.latestMode}</strong>
            </div>

            <div className="miniCard">
              <span>Interview Status</span>
              <strong>
                {stats.averageScore >= 80
                  ? "Ready"
                  : stats.averageScore >= 60
                  ? "Improving"
                  : "Practice"}
              </strong>
            </div>

            {attempt?.questions?.length ? (
              <div className="miniCard">
                <span>Active Questions</span>
                <strong>{attempt.questions.length}</strong>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {result ? (
        <section className="glass panel resultPanel" id="interviewResult">
          <div className="sectionTitleRow">
            <div>
              <h2>Interview Result</h2>
              <p className="panelSubText">
                Your latest interview score and improvement analysis.
              </p>
            </div>

            <span className="statusBadge completedBadge">
              {result.completed_at ? "Saved Result" : "Latest Result"}
            </span>
          </div>

          <div className="resultHeroScore">{result.overall_score || 0}</div>

          <div className="scoreGrid">
            <div>
              <span>Communication</span>
              <strong>{result.communication_score || 0}</strong>
            </div>

            <div>
              <span>Technical</span>
              <strong>{result.technical_score || 0}</strong>
            </div>

            <div>
              <span>Problem Solving</span>
              <strong>{result.problem_solving_score || 0}</strong>
            </div>

            <div>
              <span>Confidence</span>
              <strong>{result.confidence_score || 0}</strong>
            </div>
          </div>

          <div className="twoColInfo">
            <div>
              <h4>Feedback</h4>
              <p>{result.feedback || "No feedback available."}</p>
            </div>

            <div>
              <h4>Recommendation</h4>
              <p>{result.recommendation || "Keep practicing consistently."}</p>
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
        </section>
      ) : null}

      {selectedDetails?.responses?.length ? (
        <section className="glass panel">
          <h2>Answer Review</h2>

          <div className="questionList">
            {selectedDetails.responses.map((item, index) => (
              <div key={item.id} className="questionCard">
                <div className="questionHead">
                  <span>Q{index + 1}</span>
                  <span>
                    {item.category || "Question"} • Score: {item.score || 0}
                  </span>
                </div>

                <h3>{item.question_text}</h3>

                <p>{item.answer_text || "No answer submitted."}</p>

                <div className="feedbackCard">
                  <h4>Question Feedback</h4>
                  <p>{item.feedback || "No feedback available."}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="glass panel">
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
                      <td>{item.title || "Mock Interview"}</td>
                      <td>{item.mode || "--"}</td>
                      <td>
                        {item.answered_questions || 0}/
                        {item.total_questions || 0}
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
                          <button
                            type="button"
                            className="secondaryBtn continueBtn"
                            onClick={() => viewInterviewResult(item)}
                          >
                            View Result
                          </button>
                        ) : (
                          <span className="completedText">Not submitted</span>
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
      </section>
    </div>
  );
}