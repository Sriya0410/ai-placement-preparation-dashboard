import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../../styles/pages/landing.css";

const Landing = () => {
  const navigate = useNavigate();
  const [currentFeature, setCurrentFeature] = useState(0);

  const features = [
    "📊 Real-time Skill Analysis",
    "🎯 Placement Readiness Prediction",
    "📈 AI-Powered Gap Analysis",
    "💼 Company-Specific Recommendations"
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentFeature((prev) => (prev + 1) % features.length);
    }, 2500);

    return () => clearInterval(interval);
  }, [features.length]);

  useEffect(() => {
    const user = localStorage.getItem("user");
    if (user) {
      navigate("/dashboard");
    }
  }, [navigate]);

  return (
    <div className="landing">
      <div className="animated-bg"></div>

      <div className="overlay">
        <div className="content">
          <div className="badge">🚀 Powered by AI</div>

          <h1>
            AI-Based Placement
            <br />
            <span className="gradient-text">Dashboard</span>
          </h1>

          <div className="feature-rotator">
            <p key={currentFeature} className="feature-text">
              {features[currentFeature]}
            </p>
          </div>

          <p className="description">
            Get personalized insights, track your skills, analyze your weak
            areas, and improve your placement chances with smart AI-driven
            analytics and recommendations.
          </p>

          

          <div className="buttons">
            <Link to="/login">
              <button className="btn-primary">Login</button>
            </Link>

            <Link to="/register">
              <button className="btn-secondary">Get Started</button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;