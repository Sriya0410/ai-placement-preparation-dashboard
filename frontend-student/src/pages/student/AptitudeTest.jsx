import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  getTestQuestions,
  saveAnswer,
  submitAptitudeTest,
} from "../../services/aptitudeService";
import "../../styles/pages/aptitude.css";

const TOTAL_TIME = 30 * 60;

const AptitudeTest = () => {
  const { testId } = useParams();
  const navigate = useNavigate();

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savingOption, setSavingOption] = useState("");

  useEffect(() => {
    const loadQuestions = async () => {
      try {
        const res = await getTestQuestions(testId);
        setQuestions(res.questions || []);
      } catch (error) {
        alert(error?.response?.data?.message || "Failed to load test");
      } finally {
        setLoading(false);
      }
    };

    loadQuestions();
  }, [testId]);

  const handleSubmit = useCallback(async () => {
    try {
      setSubmitting(true);
      await submitAptitudeTest(testId);
      navigate(`/student/aptitude/result/${testId}`);
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to submit test");
      setSubmitting(false);
    }
  }, [navigate, testId]);

  useEffect(() => {
    if (loading || submitting || questions.length === 0) return;

    if (timeLeft <= 0) {
      handleSubmit();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, loading, submitting, questions.length, handleSubmit]);

  const currentQuestion = questions[currentIndex] || null;
  const answeredCount = questions.filter((q) => q.selected_option).length;

  const formatTime = (seconds) => {
    const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  };

  const handleOptionSelect = async (option) => {
    if (!currentQuestion || submitting) return;

    try {
      setSavingOption(option);

      await saveAnswer(testId, currentQuestion.id, option);

      setQuestions((prev) =>
        prev.map((q) =>
          q.id === currentQuestion.id ? { ...q, selected_option: option } : q
        )
      );
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to save answer");
    } finally {
      setSavingOption("");
    }
  };

  const optionClass = (key) => {
    const selected = currentQuestion?.selected_option === key;
    return `aptitudeOption ${selected ? "selected" : ""}`;
  };

  if (loading) {
    return (
      <div className="aptitudePage">
        <div className="aptitudeLoading">Loading test...</div>
      </div>
    );
  }

  if (!questions.length || !currentQuestion) {
    return (
      <div className="aptitudePage">
        <div className="aptitudeLoading">No questions found.</div>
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
          disabled={submitting}
        >
          ← Back to Aptitude Home
        </button>
      </div>

      <div className="aptitudeTestLayout">
        <aside className="aptitudeSidebar">
          <div className="aptitudeTimerCard">
            <p className="aptitudeSmallLabel">Time Left</p>
            <h2>{formatTime(timeLeft)}</h2>
          </div>

          <div className="aptitudeProgressCard">
            <p>Total Questions</p>
            <h3>{questions.length}</h3>
            <p>Answered</p>
            <h3>{answeredCount}</h3>
            <p>Remaining</p>
            <h3>{questions.length - answeredCount}</h3>
          </div>

          <div className="aptitudeNavigator">
            <p className="aptitudeSmallLabel">Question Navigator</p>
            <div className="aptitudeNavGrid">
              {questions.map((q, index) => (
                <button
                  key={q.id}
                  type="button"
                  className={`aptitudeNavBtn ${
                    currentIndex === index ? "active" : ""
                  } ${q.selected_option ? "answered" : ""}`}
                  onClick={() => setCurrentIndex(index)}
                >
                  {index + 1}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <section className="aptitudeMain">
          <div className="aptitudeQuestionHeader">
            <div>
              <span className="aptitudeSectionTag">{currentQuestion.section}</span>
              <span className="aptitudeDifficultyTag">
                {currentQuestion.difficulty}
              </span>
            </div>

            <div className="aptitudeQuestionCount">
              Question {currentIndex + 1} / {questions.length}
            </div>
          </div>

          <div className="aptitudeQuestionCard">
            <h3 className="aptitudeQuestionText">{currentQuestion.question}</h3>

            <div className="aptitudeOptionsWrap">
              <button
                type="button"
                className={optionClass("A")}
                onClick={() => handleOptionSelect("A")}
                disabled={submitting || savingOption !== ""}
              >
                <span className="aptitudeOptionKey">A</span>
                <span>{currentQuestion.option_a}</span>
              </button>

              <button
                type="button"
                className={optionClass("B")}
                onClick={() => handleOptionSelect("B")}
                disabled={submitting || savingOption !== ""}
              >
                <span className="aptitudeOptionKey">B</span>
                <span>{currentQuestion.option_b}</span>
              </button>

              <button
                type="button"
                className={optionClass("C")}
                onClick={() => handleOptionSelect("C")}
                disabled={submitting || savingOption !== ""}
              >
                <span className="aptitudeOptionKey">C</span>
                <span>{currentQuestion.option_c}</span>
              </button>

              <button
                type="button"
                className={optionClass("D")}
                onClick={() => handleOptionSelect("D")}
                disabled={submitting || savingOption !== ""}
              >
                <span className="aptitudeOptionKey">D</span>
                <span>{currentQuestion.option_d}</span>
              </button>
            </div>

            <div className="aptitudeSelectedText">
              Selected Answer:{" "}
              <strong>{currentQuestion.selected_option || "Not answered"}</strong>
            </div>
          </div>

          <div className="aptitudeBottomActions">
            <button
              type="button"
              className="aptitudeSecondaryBtn"
              onClick={() => setCurrentIndex((prev) => Math.max(prev - 1, 0))}
              disabled={currentIndex === 0 || submitting}
            >
              Previous
            </button>

            <button
              type="button"
              className="aptitudeSecondaryBtn"
              onClick={() =>
                setCurrentIndex((prev) => Math.min(prev + 1, questions.length - 1))
              }
              disabled={currentIndex === questions.length - 1 || submitting}
            >
              Next
            </button>

            <button
              type="button"
              className="aptitudePrimaryBtn"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit Test"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default AptitudeTest;