import React, { useEffect, useMemo, useState } from "react";
import { getStudentAnalytics } from "../../services/analyticsService";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import "../../styles/pages/analytics.css";

export default function Analytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        setError("");

        const res = await getStudentAnalytics();

        if (res?.success) {
          setData(res.data);
        } else {
          setError(res?.message || "Failed to load analytics");
        }
      } catch (err) {
        console.error("Analytics load error:", err);
        setError(err?.response?.data?.message || "Failed to load analytics");
      }
    };

    loadAnalytics();
  }, []);

  const skills = useMemo(() => data?.skills || [], [data]);
  const trend = useMemo(() => data?.trend || [], [data]);

  const highestSkill = useMemo(() => {
    return skills.length
      ? [...skills].sort((a, b) => Number(b.score) - Number(a.score))[0]
      : null;
  }, [skills]);

  const lowestSkill = useMemo(() => {
    return skills.length
      ? [...skills].sort((a, b) => Number(a.score) - Number(b.score))[0]
      : null;
  }, [skills]);

  const avgScore = useMemo(() => {
    if (data?.averageScore !== undefined && data?.averageScore !== null) {
      return Number(data.averageScore || 0);
    }

    if (!skills.length) return 0;

    return Math.round(
      skills.reduce((sum, item) => sum + Number(item.score || 0), 0) /
        skills.length
    );
  }, [data?.averageScore, skills]);

  if (error) {
    return (
      <div className="analyticsPage">
        <div className="analyticsStateCard error">{error}</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="analyticsPage">
        <div className="analyticsStateCard">Loading analytics...</div>
      </div>
    );
  }

  return (
    <div className="analyticsPage">
      <section className="analyticsHero">
        <div className="analyticsHeroContent">
          <p className="analyticsKicker">Performance Insights</p>
          <h1>Analytics Dashboard</h1>
          <p className="analyticsHeroText">
            Track your placement preparation, compare module scores, and identify
            the areas that need more focus.
          </p>
        </div>

        <div className="analyticsHeroScore">
          <span>Average Score</span>
          <strong>{avgScore}%</strong>
          <small>{data?.readinessLabel || "Current readiness level"}</small>
        </div>
      </section>

      <section className="analyticsMiniStats">
        <div className="analyticsMiniCard">
          <span>Top Strength</span>
          <strong>{highestSkill?.name || "--"}</strong>
          <p>
            {highestSkill
              ? `${highestSkill.score}% score`
              : "No data available"}
          </p>
        </div>

        <div className="analyticsMiniCard">
          <span>Needs Focus</span>
          <strong>{lowestSkill?.name || "--"}</strong>
          <p>
            {lowestSkill
              ? `${lowestSkill.score}% score`
              : "No data available"}
          </p>
        </div>

        <div className="analyticsMiniCard">
          <span>Modules Tracked</span>
          <strong>{skills.length}</strong>
          <p>Coding, aptitude, communication, interview, resume, and profile.</p>
        </div>
      </section>

      <section className="analyticsMainPanel">
        <div className="analyticsPanelHeader">
          <div>
            <h2>Overall Readiness Trend</h2>
            <p>Readiness progression based on your latest records.</p>
          </div>
        </div>

        <div className="analyticsMainChart">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trend}>
              <defs>
                <linearGradient
                  id="analyticsTrendFill"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.04} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="4 4"
                stroke="rgba(255,255,255,0.10)"
              />
              <XAxis dataKey="date" stroke="#9db1d4" />
              <YAxis domain={[0, 100]} stroke="#9db1d4" />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="score"
                stroke="#8b5cf6"
                strokeWidth={3}
                fill="url(#analyticsTrendFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="analyticsLowerGrid">
        <div className="analyticsPanel">
          <div className="analyticsPanelHeader">
            <div>
              <h2>Module Distribution</h2>
              <p>Compare current scores across preparation modules.</p>
            </div>
          </div>

          <div className="analyticsChartBox">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skills} barCategoryGap={24}>
                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="rgba(255,255,255,0.10)"
                />
                <XAxis dataKey="name" stroke="#9db1d4" />
                <YAxis domain={[0, 100]} stroke="#9db1d4" />
                <Tooltip />
                <Bar
                  dataKey="score"
                  radius={[12, 12, 0, 0]}
                  fill="#14b8a6"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="analyticsInsightsColumn">
          <div className="analyticsInsightCard">
            <h3>Strongest Area</h3>
            <p>
              {highestSkill
                ? `${highestSkill.name} is your strongest area with ${highestSkill.score}%.`
                : "No strongest area available yet."}
            </p>
          </div>

          <div className="analyticsInsightCard">
            <h3>Improvement Area</h3>
            <p>
              {lowestSkill
                ? `${lowestSkill.name} needs more attention. Improving this will increase your placement readiness.`
                : "No improvement area available yet."}
            </p>
          </div>

          <div className="analyticsInsightCard">
            <h3>Overall Snapshot</h3>
            <p>
              Your current average is <strong>{avgScore}%</strong>. Focus on
              weaker modules first to improve faster.
            </p>
          </div>
        </div>
      </section>

      <section className="analyticsSummaryPanel">
        <div className="analyticsPanelHeader">
          <div>
            <h2>Module Summary</h2>
            <p>Current score breakdown by module.</p>
          </div>
        </div>

        <div className="analyticsTableWrap">
          <table className="analyticsTable">
            <thead>
              <tr>
                <th>Module</th>
                <th>Score</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {skills.map((item) => (
                <tr key={item.name}>
                  <td>{item.name}</td>
                  <td>{item.score}%</td>
                  <td>
                    <span className={`analyticsBadge ${getScoreClass(item.score)}`}>
                      {getScoreLabel(item.score)}
                    </span>
                  </td>
                </tr>
              ))}

              {!skills.length ? (
                <tr>
                  <td colSpan="3">No module data available.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function getScoreLabel(score) {
  const value = Number(score || 0);

  if (value >= 80) return "Strong";
  if (value >= 60) return "Moderate";
  return "Needs Work";
}

function getScoreClass(score) {
  const value = Number(score || 0);

  if (value >= 80) return "strong";
  if (value >= 60) return "moderate";
  return "weak";
}