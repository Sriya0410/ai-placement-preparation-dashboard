import React, { useEffect, useMemo, useState } from "react";
import { getStudentProfile } from "../../services/studentService";
import { getStudentAnalytics } from "../../services/analyticsService";
import "../../styles/pages/profile.css";

export default function ProfileOverview() {
  const [profile, setProfile] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState("");

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        if (!user?.id) {
          setError("User ID not found. Please login again.");
          return;
        }

        const [profileRes, analyticsRes] = await Promise.all([
          getStudentProfile(user.id),
          getStudentAnalytics(),
        ]);

        if (profileRes?.success) {
          setProfile(profileRes.data);
        } else {
          setError(profileRes?.message || "Failed to load profile");
        }

        if (analyticsRes?.success) {
          setAnalytics(analyticsRes.data);
        } else {
          setError(analyticsRes?.message || "Failed to load analytics");
        }
      } catch (err) {
        console.error("Profile overview load error:", err);
        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to load profile overview"
        );
      }
    };

    load();
  }, [user?.id]);

  if (error) {
    return <div className="profileLoading">{error}</div>;
  }

  if (!profile || !analytics) {
    return <div className="profileLoading">Loading profile overview...</div>;
  }

  const skills = analytics?.skills || [];

  const getScore = (name) => {
    return Number(
      skills.find((item) => item.name.toLowerCase() === name.toLowerCase())
        ?.score || 0
    );
  };

  const moduleScores = [
    { name: "Coding", score: getScore("Coding") },
    { name: "Aptitude", score: getScore("Aptitude") },
    { name: "Communication", score: getScore("Communication") },
    { name: "Interview", score: getScore("Interview") },
    { name: "Resume", score: getScore("Resume") },
    { name: "Profile", score: getScore("Profile") },
  ];

  const readiness = Number(analytics?.averageScore || 0);

  const strongest =
    moduleScores.length > 0
      ? [...moduleScores].sort((a, b) => b.score - a.score)[0]
      : null;

  const weakest =
    moduleScores.length > 0
      ? [...moduleScores].sort((a, b) => a.score - b.score)[0]
      : null;

  const badge =
    readiness >= 80
      ? "🚀 Placement Ready"
      : readiness >= 60
      ? "⚡ Improving"
      : "🎯 Needs Focus";

  return (
    <div className="aiProfile">
      <div className="aiCard">
        <div className="aiAvatar">
          {profile.name?.charAt(0).toUpperCase() || "S"}
        </div>

        <h2>{profile.name || "Student"}</h2>
        <p>{profile.email || "No email available"}</p>

        <div className="aiBadge">{badge}</div>

        <div className="profileStatBox" style={{ marginTop: "18px" }}>
          <span>Overall Readiness</span>
          <strong>{readiness}%</strong>
        </div>
      </div>

      <div className="aiStats">
        {moduleScores.map((item) => (
          <div className="aiStat" key={item.name}>
            <span>{item.name}</span>

            <div className="bar">
              <div style={{ width: `${item.score}%` }} />
            </div>

            <strong>{item.score}%</strong>
          </div>
        ))}
      </div>

      <div className="aiInsights">
        <h3>🤖 AI Insights</h3>

        <p>
          🔹 Your strongest area is <b>{strongest?.name || "--"}</b> with{" "}
          <b>{strongest?.score || 0}%</b>.
        </p>

        <p>
          🔹 Improve <b>{weakest?.name || "--"}</b> to boost placement chances.
        </p>

        <p>
          🔹 Next focus:{" "}
          <b>
            {weakest?.name === "Interview"
              ? "Mock Interviews"
              : weakest?.name || "Practice"}
          </b>
          .
        </p>
      </div>

      <div className="aiDetails">
        <p>
          <b>College:</b> {profile.college || "--"}
        </p>

        <p>
          <b>Branch:</b> {profile.branch || "--"}
        </p>

        <p>
          <b>CGPA:</b> {profile.cgpa || "--"}
        </p>
      </div>
    </div>
  );
}