import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/admin-landing.css";

const AdminLanding = () => {
  const navigate = useNavigate();
  const [currentFeature, setCurrentFeature] = useState(0);

  const features = [
    "📊 Real-time Student Analytics",
    "🧠 AI Readiness Monitoring",
    "📈 Placement Performance Insights",
    "🛡 Secure Admin Control Panel",
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentFeature((prev) => (prev + 1) % features.length);
    }, 2500);

    return () => clearInterval(interval);
  }, [features.length]);

  useEffect(() => {
    const token =
      localStorage.getItem("admin_token") || localStorage.getItem("token");

    const userRaw = localStorage.getItem("user");

    if (!token || !userRaw) return;

    try {
      const parsedUser = JSON.parse(userRaw);
      if (parsedUser?.role === "ADMIN" || parsedUser?.role === "admin") {
        navigate("/admin/dashboard", { replace: true });
      }
    } catch (error) {
      console.error("Invalid user data in localStorage", error);
    }
  }, [navigate]);

  return (
    <div className="admin-landing">
      <div className="admin-animated-bg"></div>

      <div className="admin-overlay">
        <div className="admin-content">
          <div className="admin-badge">🛠 Admin Access Portal</div>

          <h1>
            AI Placement
            <br />
            <span className="admin-gradient-text">Admin Panel</span>
          </h1>

          <div className="admin-feature-rotator">
            <p key={currentFeature} className="admin-feature-text">
              {features[currentFeature]}
            </p>
          </div>

          <p className="admin-description">
            Manage students, monitor placement readiness, track performance,
            review AI-generated insights, and control the complete platform
            from one powerful admin dashboard.
          </p>

          <div className="admin-buttons">
            <Link to="/admin/login">
              <button className="admin-btn-primary">Admin Login</button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLanding;