import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  startAptitudeTest,
  getMyAptitudeHistory,
} from "../../services/aptitudeService";
import "../../styles/pages/aptitude.css";

const aptitudeFeatures = [
  {
    title: "Quantitative Aptitude",
    desc: "Practice arithmetic, percentages, profit and loss, time and work, speed and distance, and more.",
  },
  {
    title: "Logical Reasoning",
    desc: "Improve analytical thinking with series, puzzles, coding-decoding, blood relations, and arrangements.",
  },
  {
    title: "Verbal Ability",
    desc: "Strengthen grammar, reading comprehension, vocabulary, sentence correction, and verbal logic.",
  },
];

const instructions = [
  "You will get 20 questions in this test.",
  "The test is timed, so answer carefully and manage your time well.",
  "Each question has only one correct option.",
  "Once submitted, you cannot change your answers.",
  "Do not refresh or close the page during the test.",
  "Your result will be shown immediately after submission.",
];

const AptitudeHome = () => {
  const navigate = useNavigate();
  const [starting, setStarting] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [history, setHistory] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const res = await getMyAptitudeHistory();
        setHistory(res?.history || []);
      } catch (error) {
        console.error("APTITUDE HOME HISTORY ERROR:", error);
        setHistory([]);
      } finally {
        setLoadingStats(false);
      }
    };

    loadHistory();
  }, []);

  const stats = useMemo(() => {
    const attempts = history.length;

    if (!attempts) {
      return {
        overallScore: 0,
        latestScore: 0,
        bestScore: 0,
        attempts: 0,
      };
    }

    const percentages = history.map((item) => Number(item.percentage || 0));
    const total = percentages.reduce((sum, value) => sum + value, 0);
    const overallScore = Math.round(total / attempts);
    const latestScore = Number(history[0]?.percentage || 0);
    const bestScore = Math.max(...percentages);

    return {
      overallScore,
      latestScore,
      bestScore,
      attempts,
    };
  }, [history]);

  const aptitudeStats = [
    {
      label: "Overall Score",
      value: loadingStats ? "..." : `${stats.overallScore}%`,
    },
    {
      label: "Latest Score",
      value: loadingStats ? "..." : `${stats.latestScore}%`,
    },
    {
      label: "Best Score",
      value: loadingStats ? "..." : `${stats.bestScore}%`,
    },
    {
      label: "Attempts",
      value: loadingStats ? "..." : String(stats.attempts),
    },
  ];

  const handleOpenInstructions = () => {
    setShowInstructions(true);
  };

  const handleCloseInstructions = () => {
    if (starting) return;
    setShowInstructions(false);
  };

  const handleStart = async () => {
    try {
      setStarting(true);
      const res = await startAptitudeTest();
      navigate(`/student/aptitude/test/${res.testId}`);
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to start test");
      setStarting(false);
    }
  };

  return (
    <div className="aptitudePage studentAptitudePremiumPage">
      <div className="studentAptitudeHeaderBlock">
        <h1>Placement Aptitude Preparation</h1>
        <p>
          Master quantitative, logical, and verbal skills with real
          placement-style tests and performance tracking.
        </p>
      </div>

      <section className="studentAptitudeHeroCard">
        <div className="studentAptitudeHeroTop">
          <div>
            <p className="studentAptitudeEyebrow">Aptitude Performance</p>
            <h2 className="studentAptitudeHeroTitle">
              Build speed, accuracy, and confidence
            </h2>
            <p className="studentAptitudeHeroText">
              Practice timed aptitude tests, review your past attempts, and keep
              improving your overall aptitude score for placement readiness.
            </p>
          </div>

          <div className="studentAptitudeHeroBadge">Placement Mode</div>
        </div>

        <div className="studentAptitudeStatsGrid">
          {aptitudeStats.map((item) => (
            <div key={item.label} className="studentAptitudeStatCard">
              <h3>{item.value}</h3>
              <p>{item.label}</p>
            </div>
          ))}
        </div>

        <div className="studentAptitudeActionRow">
          <button
            className="studentAptitudePrimaryBtn"
            onClick={handleOpenInstructions}
            disabled={starting}
          >
            Start Aptitude Test
          </button>

          <button
            className="studentAptitudeSecondaryBtn"
            type="button"
            onClick={() => navigate("/student/aptitude/history")}
          >
            View History
          </button>
        </div>
      </section>

      <section className="studentAptitudeSectionCard">
        <div className="studentAptitudeSectionHead">
          <div>
            <p className="studentAptitudeEyebrow">Test Areas</p>
            <h2>Practice Across Core Sections</h2>
          </div>
        </div>

        <div className="studentAptitudeFeatureGrid">
          {aptitudeFeatures.map((feature) => (
            <article key={feature.title} className="studentAptitudeFeatureCard">
              <div className="studentAptitudeFeatureIcon">✦</div>
              <h3>{feature.title}</h3>
              <p>{feature.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {showInstructions && (
        <div
          className="studentAptitudeModalOverlay"
          onClick={handleCloseInstructions}
        >
          <div
            className="studentAptitudeModal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="studentAptitudeModalTop">
              <div>
                <p className="studentAptitudeEyebrow">Before You Start</p>
                <h2>Aptitude Test Instructions</h2>
              </div>

              <button
                type="button"
                className="studentAptitudeCloseBtn"
                onClick={handleCloseInstructions}
                disabled={starting}
              >
                ×
              </button>
            </div>

            <div className="studentAptitudeInstructionList">
              {instructions.map((item, index) => (
                <div key={index} className="studentAptitudeInstructionItem">
                  <span className="studentAptitudeInstructionNumber">
                    {index + 1}
                  </span>
                  <p>{item}</p>
                </div>
              ))}
            </div>

            <div className="studentAptitudeModalActions">
              <button
                type="button"
                className="studentAptitudeSecondaryBtn"
                onClick={handleCloseInstructions}
                disabled={starting}
              >
                Cancel
              </button>

              <button
                type="button"
                className="studentAptitudePrimaryBtn"
                onClick={handleStart}
                disabled={starting}
              >
                {starting ? "Starting Test..." : "I’m Ready, Start Test"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AptitudeHome;