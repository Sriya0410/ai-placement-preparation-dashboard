import React, { useEffect, useMemo, useState } from "react";
import {
  getCommunicationSummary,
  getMyCommunicationAttempts,
  submitCommunicationAttempt,
} from "../../services/communicationService";
import "../../styles/student/communication-practice.css";

const DEFAULT_DURATION = 120;

const TOPICS = [
  "Tell me about yourself",
  "Why should we hire you?",
  "Describe your biggest strength",
  "Explain a project you worked on",
  "How do you handle pressure?",
  "Where do you see yourself in 5 years?",
  "Tell me about your short-term career goals",
  "What motivates you to work hard?",
  "Describe a time you solved a difficult problem",
  "How do you manage your time during deadlines?",
  "What is your biggest weakness and how are you improving it?",
  "Explain your favorite technology in simple words",
  "Tell me about a team project you worked on",
  "Why do you want to work in software development?",
  "Describe a situation where you handled failure",
  "How do you respond to feedback?",
  "What makes you a good team player?",
  "Explain the difference between frontend and backend",
  "Introduce yourself as if in a real HR interview",
  "Talk about one achievement you are proud of",
];

const DURATION_OPTIONS = [
  { label: "1 Min", value: 60 },
  { label: "2 Min", value: 120 },
  { label: "3 Min", value: 180 },
  { label: "5 Min", value: 300 },
];

const safeNumber = (value) => {
  const num = Number(value || 0);
  return Number.isNaN(num) ? 0 : num;
};

export default function CommunicationPractice() {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [transcript, setTranscript] = useState("");
  const [duration, setDuration] = useState(DEFAULT_DURATION);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [summary, setSummary] = useState(null);
  const [message, setMessage] = useState("");

  const wordCount = useMemo(() => {
    return String(transcript || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
  }, [transcript]);

  const readinessLabel = useMemo(() => {
    const score = safeNumber(summary?.avg_overall_score);

    if (score >= 80) return "Strong Speaker";
    if (score >= 60) return "Improving Well";
    if (score > 0) return "Needs Practice";
    return "Not Started";
  }, [summary]);

  const loadData = async () => {
    try {
      setLoading(true);

      const [historyRes, summaryRes] = await Promise.all([
        getMyCommunicationAttempts(),
        getCommunicationSummary(),
      ]);

      setHistory(historyRes?.data || []);
      setSummary(summaryRes?.data || null);
    } catch (error) {
      console.error("Communication data load error:", error);
      setMessage(
        error?.response?.data?.message || "Failed to load communication data"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const validateForm = () => {
    if (!String(topic || "").trim()) {
      return "Please select a topic";
    }

    if (!String(transcript || "").trim()) {
      return "Please write your answer first";
    }

    if (wordCount < 20) {
      return "Write at least 20 words for better analysis";
    }

    const durationValue = Number(duration);

    if (Number.isNaN(durationValue) || durationValue < 30) {
      return "Duration should be at least 30 seconds";
    }

    if (durationValue > 600) {
      return "Duration should not exceed 600 seconds";
    }

    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationError = validateForm();

    if (validationError) {
      setMessage(validationError);
      return;
    }

    try {
      setSubmitting(true);
      setMessage("");

      const res = await submitCommunicationAttempt({
        topic: String(topic || "").trim(),
        transcript: String(transcript || "").trim(),
        duration_seconds: Number(duration || DEFAULT_DURATION),
      });

      if (res?.ok || res?.success) {
        setResult(res?.data || null);
        setTranscript("");
        setDuration(DEFAULT_DURATION);
        setMessage(res?.message || "Communication attempt saved successfully");
        await loadData();
      } else {
        setMessage(res?.message || "Failed to submit communication practice");
      }
    } catch (error) {
      console.error("Communication submit error:", error);
      setMessage(
        error?.response?.data?.message ||
          "Failed to submit communication practice"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return "--";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "--";

    return date.toLocaleString();
  };

  return (
    <div className="communicationPage">
      <section className="premiumHero">
        <div>
          <p className="heroEyebrow">Communication Lab</p>
          <h1>Practice speaking like a placement-ready candidate</h1>
          <p className="heroText">
            Improve confidence, clarity, fluency, grammar, and vocabulary with
            AI-style feedback. Default practice time is 2 minutes.
          </p>
        </div>

        <div className="heroStatsGrid">
          <div className="statCard glass">
            <span>Average Score</span>
            <strong>{summary?.avg_overall_score || 0}</strong>
          </div>

          <div className="statCard glass">
            <span>Total Attempts</span>
            <strong>{summary?.total_attempts || 0}</strong>
          </div>

          <div className="statCard glass">
            <span>Best Score</span>
            <strong>{summary?.best_score || 0}</strong>
          </div>

          <div className="statCard glass">
            <span>Status</span>
            <strong>{readinessLabel}</strong>
          </div>
        </div>
      </section>

      {message ? <div className="commMessage">{message}</div> : null}

      <section className="commGrid">
        <div className="glass panel">
          <div className="sectionTitleRow">
            <div>
              <h2>Practice Session</h2>
              <p className="panelSubText">
                Choose a topic, write your answer, and get instant feedback.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="commForm">
            <label>
              Topic
              <select
                className="darkSelect"
                value={topic ?? TOPICS[0]}
                onChange={(e) => setTopic(e.target.value)}
              >
                {TOPICS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Practice Duration
              <input
                type="number"
                min="30"
                max="600"
                value={duration ?? DEFAULT_DURATION}
                onChange={(e) => setDuration(e.target.value || DEFAULT_DURATION)}
              />
            </label>

            <div className="durationQuickRow">
              {DURATION_OPTIONS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={
                    Number(duration) === item.value
                      ? "durationChip active"
                      : "durationChip"
                  }
                  onClick={() => setDuration(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label>
              Your Answer / Transcript
              <textarea
                rows="12"
                placeholder="Write what you would say in the interview..."
                value={transcript ?? ""}
                onChange={(e) => setTranscript(e.target.value)}
              />
            </label>

            <div className="inputMetaRow">
              <span>{wordCount} words</span>
              <span>Target: 80–150 words</span>
              <span>Time: {duration || DEFAULT_DURATION} sec</span>
            </div>

            <button type="submit" className="primaryBtn" disabled={submitting}>
              {submitting ? "Analyzing..." : "Submit for Feedback"}
            </button>
          </form>
        </div>

        <div className="glass panel">
          <h2>Latest Analysis</h2>

          {result ? (
            <div className="scoreBlock">
              <div className="resultScoreHero">
                <span>Overall Score</span>
                <strong>{result.overall_score || 0}</strong>
              </div>

              <div className="scoreGrid">
                <div>
                  <span>Confidence</span>
                  <strong>{result.confidence_score || 0}</strong>
                </div>

                <div>
                  <span>Clarity</span>
                  <strong>{result.clarity_score || 0}</strong>
                </div>

                <div>
                  <span>Grammar</span>
                  <strong>{result.grammar_score || 0}</strong>
                </div>

                <div>
                  <span>Fluency</span>
                  <strong>{result.fluency_score || 0}</strong>
                </div>

                <div>
                  <span>Vocabulary</span>
                  <strong>{result.vocabulary_score || 0}</strong>
                </div>

                <div>
                  <span>Duration</span>
                  <strong>{duration || DEFAULT_DURATION}s</strong>
                </div>
              </div>

              <div className="feedbackCard">
                <h3>Feedback</h3>
                <p>{result.feedback || "No feedback available."}</p>
              </div>

              <div className="twoColInfo">
                <div>
                  <h4>Strengths</h4>
                  <p>{result.strengths || "Keep practicing consistently."}</p>
                </div>

                <div>
                  <h4>Improve</h4>
                  <p>{result.improvements || "Add more clarity and structure."}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="emptyCard">
              Submit one practice answer to see your score and feedback.
            </div>
          )}
        </div>
      </section>

      <section className="glass panel historyPanel">
        <div className="sectionTitleRow">
          <div>
            <h2>Previous Attempts</h2>
            <p className="panelSubText">
              Review your past communication practice results.
            </p>
          </div>

          {loading ? <span className="loadingPill">Loading...</span> : null}
        </div>

        <div className="historyTableWrap">
          <table className="premiumTable">
            <thead>
              <tr>
                <th>Topic</th>
                <th>Overall</th>
                <th>Confidence</th>
                <th>Clarity</th>
                <th>Fluency</th>
                <th>Duration</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {history.length ? (
                history.map((item) => (
                  <tr key={item.id}>
                    <td>{item.topic || "--"}</td>
                    <td>{item.overall_score || 0}</td>
                    <td>{item.confidence_score || 0}</td>
                    <td>{item.clarity_score || 0}</td>
                    <td>{item.fluency_score || 0}</td>
                    <td>{item.duration_seconds || DEFAULT_DURATION}s</td>
                    <td>{formatDate(item.attempt_date || item.created_at)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7">No attempts yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}