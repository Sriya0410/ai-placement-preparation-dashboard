import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getCodingPracticeStats } from "../../services/codeService";
import "../../styles/pages/coding-practice.css";

export default function CodingPractice() {
  const [stats, setStats] = useState({
    solvedCount: 0,
    totalProblems: 51, // default
    overallScore: 0,
  });

  const [loadingStats, setLoadingStats] = useState(true);

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  }, []);

  useEffect(() => {
    const loadCodingStats = async () => {
      try {
        if (!user?.id) {
          setLoadingStats(false);
          return;
        }

        const res = await getCodingPracticeStats(user.id);

        if (res?.success && res?.data) {
          const solved = Number(res.data.solvedCount || 0);
          const total = Number(res.data.totalProblems || 51);

          const percentage =
            total > 0
              ? Number(((solved / total) * 100).toFixed(2))
              : 0;

          setStats({
            solvedCount: solved,
            totalProblems: total,
            overallScore: percentage,
          });
        } else {
          setStats({
            solvedCount: 0,
            totalProblems: 51,
            overallScore: 0,
          });
        }
      } catch (error) {
        console.error("Coding stats fetch error:", error);
        setStats({
          solvedCount: 0,
          totalProblems: 51,
          overallScore: 0,
        });
      } finally {
        setLoadingStats(false);
      }
    };

    loadCodingStats();
  }, [user?.id]);

  return (
    <div className="codingPracticePage">
      {/* HERO */}
      <section className="codingHero">
        <div>
          <p className="codingEyebrow">Placement Preparation</p>
          <h1>Coding Practice</h1>
          <p className="codingSubtext">
            Practice coding problems, improve problem-solving skills, and get
            ready for technical interviews with a clean LeetCode-style solving
            flow.
          </p>
        </div>

        <div className="codingHeroActions">
          <Link to="/student/problems" className="codingPrimaryBtn">
            View Problems
          </Link>
        </div>
      </section>

      {/* STATS */}
      <section className="codingProgressSection">
        <div className="codingStatsGrid">

          {/* SOLVED COUNT */}
          <div className="codingProgressCard">
            <div className="codingProgressInfo">
              <span className="codingProgressLabel">Completed Problems</span>
              <p className="codingProgressText">
                Unique problems accepted by you
              </p>
            </div>

            <div className="codingProgressCountBox">
              <strong className="codingProgressValue">
                {loadingStats ? "..." : stats.solvedCount}
              </strong>

              <small className="codingProgressSubValue">
                {loadingStats
                  ? "Loading..."
                  : `${stats.solvedCount} / ${stats.totalProblems} problems solved`}
              </small>
            </div>
          </div>

          {/* OVERALL SCORE */}
          <div className="codingProgressCard">
            <div className="codingProgressInfo">
              <span className="codingProgressLabel">Overall Coding Score</span>
              <p className="codingProgressText">
                Based on solved problems out of total problems
              </p>
            </div>

            <div className="codingProgressCountBox">
              <strong className="codingProgressValue">
                {loadingStats ? "..." : `${stats.overallScore}%`}
              </strong>

              <small className="codingProgressSubValue">
                {loadingStats
                  ? "Loading..."
                  : `Calculated from ${stats.solvedCount} solved out of ${stats.totalProblems}`}
              </small>
            </div>
          </div>

        </div>
      </section>

      {/* FEATURES */}
      <section className="codingFeatureGrid">
        <div className="codingFeatureCard">
          <h3>Practice Problems</h3>
          <p>Solve structured problems by category and difficulty level.</p>
        </div>

        <div className="codingFeatureCard">
          <h3>Multiple Languages</h3>
          <p>
            Write solutions in Python, C, C++, and Java using starter templates.
          </p>
        </div>

        <div className="codingFeatureCard">
          <h3>Track Submissions</h3>
          <p>Save submissions, review verdicts, and improve with every attempt.</p>
        </div>
      </section>

      {/* ACTION */}
      <section className="codingActionPanel">
        <div className="codingActionCard">
          <h2>Start Practicing</h2>
          <p>Browse all available coding questions and begin solving now.</p>
          <Link to="/student/problems" className="codingPrimaryBtn">
            Open Problem List
          </Link>
        </div>
      </section>
    </div>
  );
}