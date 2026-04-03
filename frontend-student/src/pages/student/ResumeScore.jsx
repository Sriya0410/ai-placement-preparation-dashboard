import React, { useEffect, useState } from "react";
import API from "../../services/api";
import "../../styles/student/resume-builder.css";

export default function ResumeScore() {
  const [score, setScore] = useState(null);

  const loadScore = async () => {
    try {
      const res = await API.get("/resume/my-score");
      setScore(res.data?.data || null);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadScore();
  }, []);

  return (
    <div className="resumeBuilderPage">
      <div className="premiumHero">
        <div>
          <p className="heroEyebrow">ATS Resume Score</p>
          <h1>See how placement-ready your resume is</h1>
          <p className="heroText">
            Review your ATS score, missing sections, weak areas, and keyword suggestions.
          </p>
        </div>
      </div>

      {score ? (
        <>
          <div className="resumeScoreGrid">
            <div className="glass panel scoreHeroPanel">
              <span className="scoreLabelText">ATS Score</span>
              <div className="resumeMainScore">{score.ats_score}</div>
              <div className="resumeScoreTag">{score.score_label}</div>
            </div>

            <div className="glass panel">
              <h2>Feedback</h2>
              <p>{score.feedback || "No feedback available."}</p>
            </div>
          </div>

          <div className="resumeScoreGrid">
            <div className="glass panel">
              <h2>Missing Sections</h2>
              <p>{score.missing_sections || "No major missing sections."}</p>
            </div>

            <div className="glass panel">
              <h2>Weak Areas</h2>
              <p>{score.weak_areas || "No major weak areas detected."}</p>
            </div>
          </div>

          <div className="glass panel">
            <h2>Keyword Suggestions</h2>
            <p>{score.keyword_suggestions || "Your keyword usage looks fine."}</p>
          </div>
        </>
      ) : (
        <div className="glass panel">
          <h2>No Resume Score Yet</h2>
          <p>Build and analyze your resume first to see your ATS score.</p>
        </div>
      )}
    </div>
  );
}