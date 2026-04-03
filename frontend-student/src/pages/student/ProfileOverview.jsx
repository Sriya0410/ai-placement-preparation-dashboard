import React, { useEffect, useState } from "react";
import { getStudentProfile } from "../../services/studentService";
import "../../styles/pages/profile.css";

export default function ProfileOverview() {
  const [data, setData] = useState(null);

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  useEffect(() => {
    const load = async () => {
      const res = await getStudentProfile(user.id);
      if (res?.success) setData(res.data);
    };

    if (user?.id) load();
  }, []);

  if (!data) return <div className="profileLoading">Loading...</div>;

  // 🔥 fake AI logic (you can replace later)
  const coding = 70;
  const aptitude = 55;
  const communication = 65;

  const readiness =
    (coding + aptitude + communication) / 3;

  return (
    <div className="aiProfile">
      {/* 🔥 ID CARD */}
      <div className="aiCard">
        <div className="aiAvatar">
          {data.name?.charAt(0).toUpperCase()}
        </div>

        <h2>{data.name}</h2>
        <p>{data.email}</p>

        <div className="aiBadge">
          {readiness > 70
            ? "🚀 Placement Ready"
            : "⚡ Improving"}
        </div>
      </div>

      {/* 🔥 PERFORMANCE */}
      <div className="aiStats">
        <div className="aiStat">
          <span>Coding</span>
          <div className="bar">
            <div style={{ width: `${coding}%` }} />
          </div>
          <strong>{coding}%</strong>
        </div>

        <div className="aiStat">
          <span>Aptitude</span>
          <div className="bar">
            <div style={{ width: `${aptitude}%` }} />
          </div>
          <strong>{aptitude}%</strong>
        </div>

        <div className="aiStat">
          <span>Communication</span>
          <div className="bar">
            <div style={{ width: `${communication}%` }} />
          </div>
          <strong>{communication}%</strong>
        </div>
      </div>

      {/* 🔥 AI INSIGHTS */}
      <div className="aiInsights">
        <h3>🤖 AI Insights</h3>

        <p>
          🔹 Your strongest area is <b>Coding</b>
        </p>

        <p>
          🔹 Improve <b>Aptitude</b> to boost placement chances
        </p>

        <p>
          🔹 Focus on <b>Mock Interviews</b> next
        </p>
      </div>

      {/* 🔥 ACADEMIC */}
      <div className="aiDetails">
        <p><b>College:</b> {data.college}</p>
        <p><b>Branch:</b> {data.branch}</p>
        <p><b>CGPA:</b> {data.cgpa}</p>
      </div>
    </div>
  );
}