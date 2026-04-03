import React, { useEffect, useMemo, useState } from "react";
import API from "../../services/api";
import "../../styles/student/communication-practice.css";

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
  "Talk about one achievement you are proud of"
];

export default function CommunicationPractice() {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [transcript, setTranscript] = useState("");
  const [duration, setDuration] = useState(60);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [summary, setSummary] = useState(null);

  const wordCount = useMemo(() => {
    return transcript.trim().split(/\s+/).filter(Boolean).length;
  }, [transcript]);

  const loadData = async () => {
    try {
      const [historyRes, summaryRes] = await Promise.all([
        API.get("/communication/my-attempts"),
        API.get("/communication/summary")
      ]);

      setHistory(historyRes.data?.data || []);
      setSummary(summaryRes.data?.data || null);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!transcript.trim()) {
      alert("Please write your response first");
      return;
    }

    try {
      setSubmitting(true);

      const res = await API.post("/communication/submit", {
        topic,
        transcript,
        duration_seconds: Number(duration)
      });

      setResult(res.data?.data || null);
      setTranscript("");
      await loadData();
    } catch (error) {
      console.error(error);
      alert(error?.response?.data?.message || "Failed to submit communication practice");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="communicationPage">
      <div className="premiumHero">
        <div>
          <p className="heroEyebrow">Communication Lab</p>
          <h1>Practice speaking like a placement-ready candidate</h1>
          <p className="heroText">
            Improve confidence, clarity, fluency, grammar, and vocabulary with AI-style feedback.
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
        </div>
      </div>

      <div className="commGrid">
        <div className="glass panel">
          <h2>Practice Session</h2>

          <form onSubmit={handleSubmit} className="commForm">
            <label>
              Topic
              <select
                className="darkSelect"
                value={topic}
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
              Practice Duration (seconds)
              <input
                type="number"
                min="30"
                max="600"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
            </label>

            <label>
              Your Answer / Transcript
              <textarea
                rows="12"
                placeholder="Write what you would say in the interview..."
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
              />
            </label>

            <div className="inputMetaRow">
              <span>{wordCount} words</span>
              <span>Target: 80–150 words</span>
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
              <div className="bigScore">{result.overall_score}</div>

              <div className="scoreGrid">
                <div>
                  <span>Confidence</span>
                  <strong>{result.confidence_score}</strong>
                </div>
                <div>
                  <span>Clarity</span>
                  <strong>{result.clarity_score}</strong>
                </div>
                <div>
                  <span>Grammar</span>
                  <strong>{result.grammar_score}</strong>
                </div>
                <div>
                  <span>Fluency</span>
                  <strong>{result.fluency_score}</strong>
                </div>
                <div>
                  <span>Vocabulary</span>
                  <strong>{result.vocabulary_score}</strong>
                </div>
              </div>

              <div className="feedbackCard">
                <h3>Feedback</h3>
                <p>{result.feedback}</p>
              </div>

              <div className="twoColInfo">
                <div>
                  <h4>Strengths</h4>
                  <p>{result.strengths || "—"}</p>
                </div>
                <div>
                  <h4>Improve</h4>
                  <p>{result.improvements || "—"}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="emptyCard">
              Submit one practice answer to see your score and feedback.
            </div>
          )}
        </div>
      </div>

      <div className="glass panel historyPanel">
        <h2>Previous Attempts</h2>

        <div className="historyTableWrap">
          <table className="premiumTable">
            <thead>
              <tr>
                <th>Topic</th>
                <th>Overall</th>
                <th>Confidence</th>
                <th>Clarity</th>
                <th>Fluency</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {history.length ? (
                history.map((item) => (
                  <tr key={item.id}>
                    <td>{item.topic}</td>
                    <td>{item.overall_score}</td>
                    <td>{item.confidence_score}</td>
                    <td>{item.clarity_score}</td>
                    <td>{item.fluency_score}</td>
                    <td>{new Date(item.attempt_date).toLocaleString()}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6">No attempts yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}