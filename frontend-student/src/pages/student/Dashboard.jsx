import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getLatestPrediction } from "../../services/predictionService";
import "../../styles/pages/dashboard.css";

export default function Dashboard() {
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  }, []);

  useEffect(() => {
    const fetchLatestPrediction = async () => {
      try {
        if (!user?.id) {
          setPrediction(null);
          setLoading(false);
          return;
        }

        const res = await getLatestPrediction(user.id);
        console.log("Latest prediction response:", res);

        if (res?.success && res?.data) {
          setPrediction(res.data);
        } else {
          setPrediction(null);
        }
      } catch (error) {
        console.error("Latest prediction fetch error:", error);
        setPrediction(null);
      } finally {
        setLoading(false);
      }
    };

    fetchLatestPrediction();
  }, [user?.id]);

  const weakAreas = Array.isArray(prediction?.weak_areas)
    ? prediction.weak_areas
    : [];

  const recommendations = Array.isArray(prediction?.recommendations)
    ? prediction.recommendations
    : [];

  const avgScore =
    prediction?.average_core_score !== undefined &&
    prediction?.average_core_score !== null
      ? prediction.average_core_score
      : "--";

  const readiness = prediction?.readiness_level || "--";

  const progressCards = [
    { title: "Coding", value: prediction?.coding_score ?? 0 },
    { title: "Aptitude", value: prediction?.aptitude_score ?? 0 },
    { title: "Communication", value: prediction?.communication_score ?? 0 },
    { title: "Resume", value: prediction?.resume_score ?? 0 },
    { title: "Interview", value: prediction?.mock_interview_score ?? 0 },
  ];

  return (
    <div className="studentDashboardPage">
      <section className="dashboardHeroCard">
        <div className="dashboardHeroLeft">
          <p className="dashboardEyebrow">Placement Prep Hub</p>
          <h1>Welcome back, {user?.name || "Student"}</h1>
          <p className="dashboardSubtext">
            Track your readiness, strengthen weak areas, and continue building
            momentum toward your target placement role.
          </p>

          <div className="dashboardHeroActions">
            <Link to="/student/assessment" className="heroPrimaryBtn">
              Take Assessment
            </Link>
            <Link to="/student/analytics" className="heroSecondaryBtn">
              View Analytics
            </Link>
          </div>
        </div>

        <div className="dashboardHeroRight">
          <div className="heroScoreCard">
            <span>Readiness Score</span>
            <strong>{avgScore}</strong>
            <small>{readiness}</small>
          </div>
        </div>
      </section>

      <section className="dashboardStatsGrid">
        <div className="dashboardStatCard">
          <span className="statLabel">Student</span>
          <strong>{user?.name || "--"}</strong>
          <small>{user?.branch || "Branch not added"}</small>
        </div>

        <div className="dashboardStatCard">
          <span className="statLabel">College</span>
          <strong>{user?.college || "--"}</strong>
          <small>{user?.email || "Email not available"}</small>
        </div>

        <div className="dashboardStatCard">
          <span className="statLabel">CGPA</span>
          <strong>{user?.cgpa ?? "--"}</strong>
          <small>Academic profile</small>
        </div>

        <div className="dashboardStatCard">
          <span className="statLabel">Latest Status</span>
          <strong>{readiness}</strong>
          <small>
            {prediction?.average_core_score !== undefined &&
            prediction?.average_core_score !== null
              ? `Avg Score: ${prediction.average_core_score}`
              : "No prediction yet"}
          </small>
        </div>
      </section>

      <section className="dashboardExtraGrid">
        <div className="dashboardPanel">
          <div className="panelHeader">
            <div>
              <h2>Preparation Streak</h2>
              <p>Consistency matters for placement readiness</p>
            </div>
          </div>

          <div className="streakCard">
            <strong>7 Days</strong>
            <span>Keep your momentum going</span>
          </div>
        </div>

        <div className="dashboardPanel">
          <div className="panelHeader">
            <div>
              <h2>Focus Areas</h2>
              <p>Modules that need more attention</p>
            </div>
          </div>

          <div className="chipGroup">
            {weakAreas.length ? (
              weakAreas.map((item, index) => (
                <span className="chip chipDanger" key={index}>
                  {item}
                </span>
              ))
            ) : (
              <p className="mutedText">No major weak areas found.</p>
            )}
          </div>
        </div>
      </section>

      <section className="dashboardProgressSection">
        <div className="panelHeader">
          <div>
            <h2>Module Progress</h2>
            <p>Your latest module-wise scores</p>
          </div>
        </div>

        <div className="progressGrid">
          {progressCards.map((item) => (
            <div className="progressMiniCard" key={item.title}>
              <span>{item.title}</span>
              <strong>{item.value}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="dashboardMainGrid">
        <div className="dashboardPanel large">
          <div className="panelHeader">
            <div>
              <h2>Latest AI Readiness Result</h2>
              <p>
                Your most recent placement readiness prediction and improvement
                areas
              </p>
            </div>
            <Link to="/student/assessment" className="panelLinkBtn">
              Update
            </Link>
          </div>

          {loading ? (
            <div className="emptyBox">Loading prediction...</div>
          ) : prediction ? (
            <div className="predictionContent">
              <div className="predictionTopRow">
                <div
                  className={`statusBadge ${getStatusClass(
                    prediction.readiness_level
                  )}`}
                >
                  {prediction.readiness_level}
                </div>

                <div className="scoreCardMini">
                  <span>Average Core Score</span>
                  <strong>{prediction.average_core_score ?? "--"}</strong>
                </div>
              </div>

              <div className="predictionBlocks">
                <div className="predictionBlock">
                  <h3>Weak Areas</h3>
                  {weakAreas.length ? (
                    <div className="chipGroup">
                      {weakAreas.map((item, index) => (
                        <span className="chip chipDanger" key={index}>
                          {item}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mutedText">No major weak areas found.</p>
                  )}
                </div>

                <div className="predictionBlock">
                  <h3>Recommendations</h3>
                  {recommendations.length ? (
                    <ul className="recommendList">
                      {recommendations.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mutedText">No recommendations yet.</p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="emptyBox">
              <p>No readiness result yet.</p>
              <Link
                to="/student/assessment"
                className="heroPrimaryBtn inlineBtn"
              >
                Take First Assessment
              </Link>
            </div>
          )}
        </div>

        <div className="dashboardSideStack">
          <div className="dashboardPanel">
            <div className="panelHeader">
              <div>
                <h2>Quick Actions</h2>
                <p>Continue your placement preparation</p>
              </div>
            </div>

            <div className="quickLinks">
              <Link to="/student/coding-practice" className="quickLinkCard">
                <strong>Coding Practice</strong>
                <span>Practice DSA and problem solving</span>
              </Link>

              <Link to="/student/aptitude" className="quickLinkCard">
                <strong>Aptitude</strong>
                <span>Strengthen quantitative and logical skills</span>
              </Link>

              <Link to="/student/communication" className="quickLinkCard">
                <strong>Communication</strong>
                <span>Improve speaking and soft skills</span>
              </Link>

              <Link
                to="/student/interview-preparation"
                className="quickLinkCard"
              >
                <strong>Interview Prep</strong>
                <span>Prepare for HR and technical rounds</span>
              </Link>

              <Link to="/student/skill-gap" className="quickLinkCard">
                <strong>Skill Gap</strong>
                <span>See what needs attention first</span>
              </Link>

              <Link to="/student/profile" className="quickLinkCard">
                <strong>Profile</strong>
                <span>Update academic and personal details</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function getStatusClass(status = "") {
  const value = status.toLowerCase();
  if (value.includes("not")) return "notReady";
  if (value.includes("moderately")) return "moderatelyReady";
  if (value.includes("placement")) return "placementReady";
  return "";
}