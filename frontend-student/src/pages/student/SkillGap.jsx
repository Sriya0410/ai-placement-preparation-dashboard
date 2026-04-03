import React, { useEffect, useMemo, useState } from "react";
import { getStudentSkillGap } from "../../services/skillGapService";
import "../../styles/pages/skill-gap.css";

const getGapLevel = (gap) => {
  if (gap <= 0) return "Strong";
  if (gap <= 10) return "Mild Gap";
  if (gap <= 20) return "Moderate Gap";
  return "Critical Gap";
};

const getPriority = (gap) => {
  if (gap <= 0) return "Low";
  if (gap <= 10) return "Medium";
  if (gap <= 20) return "High";
  return "Urgent";
};

const getRecommendation = (moduleName, gap) => {
  const name = moduleName.toLowerCase();

  if (gap <= 0) {
    return "You are meeting the target. Keep practicing consistently.";
  }

  if (name.includes("coding")) {
    return "Practice topic-wise coding problems daily and improve problem-solving speed.";
  }
  if (name.includes("aptitude")) {
    return "Focus on arithmetic, percentages, time-work, and logical reasoning tests.";
  }
  if (name.includes("communication")) {
    return "Practice speaking, grammar correction, and mock HR answers regularly.";
  }
  if (name.includes("resume")) {
    return "Improve project descriptions, skills section, formatting, and measurable achievements.";
  }
  if (name.includes("interview")) {
    return "Attend mock interviews and work on confidence, structure, and technical explanations.";
  }

  return "Work on this area consistently to reduce the skill gap.";
};

export default function SkillGap() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    const loadSkillGap = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await getStudentSkillGap();
        setData(res?.data || res || null);
      } catch (err) {
        console.error("Skill gap load error:", err);
        setError("Failed to load skill gap analysis.");
      } finally {
        setLoading(false);
      }
    };

    loadSkillGap();
  }, []);

  const processedModules = useMemo(() => {
    if (!data?.modules) return [];

    return data.modules.map((item) => {
      const current = Number(item.current || 0);
      const target = Number(item.target || 0);
      const gap = Math.max(target - current, 0);

      return {
        ...item,
        current,
        target,
        gap,
        level: getGapLevel(gap),
        priority: getPriority(gap),
        recommendation: getRecommendation(item.name, gap),
      };
    });
  }, [data]);

  const topWeakAreas = useMemo(() => {
    return [...processedModules]
      .filter((item) => item.gap > 0)
      .sort((a, b) => b.gap - a.gap)
      .slice(0, 3);
  }, [processedModules]);

  if (loading) {
    return (
      <div className="skillGapPage">
        <div className="skillGapShell">
          <div className="skillGapStateCard">Loading skill gap analysis...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="skillGapPage">
        <div className="skillGapShell">
          <div className="skillGapStateCard">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="skillGapPage">
      <div className="skillGapShell">
        <section className="skillGapHero">
          <div className="skillGapHeroLeft">
            <p className="skillGapKicker">Improvement Planner</p>
            <h1>Skill Gap Roadmap</h1>
            <p className="skillGapHeroText">
              Compare your current scores with target benchmarks and focus on the
              modules that need immediate improvement.
            </p>
          </div>

          <div className="skillGapHeroRight">
            <span>Overall Readiness</span>
            <strong>{data?.readinessScore ?? 0}%</strong>
            <small>{data?.readinessLevel || "Unknown"}</small>
          </div>
        </section>

        <section className="skillGapPlannerGrid">
          <div className="skillGapFocusPanel">
            <div className="skillGapPanelHeader">
              <div>
                <h2>Top Weak Areas</h2>
                <p>Your most important focus areas right now</p>
              </div>
            </div>

            <div className="skillGapFocusList">
              {topWeakAreas.length > 0 ? (
                topWeakAreas.map((item, index) => (
                  <div className="skillGapFocusItem" key={item.name}>
                    <div className="focusRank">0{index + 1}</div>
                    <div className="focusBody">
                      <h3>{item.name}</h3>
                      <p>
                        Current <strong>{item.current}</strong> · Target{" "}
                        <strong>{item.target}</strong> · Gap <strong>{item.gap}</strong>
                      </p>
                    </div>
                    <span className={`focusPriority ${item.priority.toLowerCase()}`}>
                      {item.priority}
                    </span>
                  </div>
                ))
              ) : (
                <div className="skillGapEmptyBox">
                  You are currently meeting the expected benchmarks.
                </div>
              )}
            </div>
          </div>

          <div className="skillGapActionPanel">
            <div className="skillGapPanelHeader">
              <div>
                <h2>Action Plan</h2>
                <p>Recommended next steps based on your current gaps</p>
              </div>
            </div>

            <div className="skillGapActionList">
              {processedModules
                .filter((item) => item.gap > 0)
                .sort((a, b) => b.gap - a.gap)
                .map((item) => (
                  <div className="skillGapActionItem" key={item.name}>
                    <h3>{item.name}</h3>
                    <p>{item.recommendation}</p>
                  </div>
                ))}
            </div>
          </div>
        </section>

        <section className="skillGapModulesSection">
          <div className="skillGapPanelHeader">
            <div>
              <h2>Module-by-Module Gaps</h2>
              <p>Detailed benchmark comparison for each preparation module</p>
            </div>
          </div>

          <div className="skillGapModuleGrid">
            {processedModules.map((item) => (
              <div className="skillGapModuleCard" key={item.name}>
                <div className="skillGapModuleTop">
                  <h3>{item.name}</h3>
                  <span className={`skillGapTag ${item.level.replace(/\s+/g, "").toLowerCase()}`}>
                    {item.level}
                  </span>
                </div>

                <div className="skillGapNumbers">
                  <div>
                    <span>Current</span>
                    <strong>{item.current}</strong>
                  </div>
                  <div>
                    <span>Target</span>
                    <strong>{item.target}</strong>
                  </div>
                  <div>
                    <span>Gap</span>
                    <strong>{item.gap}</strong>
                  </div>
                </div>

                <div className="skillGapProgressTrack">
                  <div
                    className="skillGapProgressFill"
                    style={{
                      width: `${Math.min((item.current / item.target) * 100, 100)}%`,
                    }}
                  />
                </div>

                <div className="skillGapFooterRow">
                  <span className={`priorityPill ${item.priority.toLowerCase()}`}>
                    {item.priority} Priority
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="skillGapComparisonPanel">
          <div className="skillGapPanelHeader">
            <div>
              <h2>Detailed Comparison</h2>
              <p>View all module scores and priorities in one place</p>
            </div>
          </div>

          <div className="skillGapTableWrap">
            <table className="skillGapTable">
              <thead>
                <tr>
                  <th>Module</th>
                  <th>Current</th>
                  <th>Target</th>
                  <th>Gap</th>
                  <th>Status</th>
                  <th>Priority</th>
                </tr>
              </thead>
              <tbody>
                {processedModules.map((item) => (
                  <tr key={item.name}>
                    <td>{item.name}</td>
                    <td>{item.current}</td>
                    <td>{item.target}</td>
                    <td>{item.gap}</td>
                    <td>{item.level}</td>
                    <td>{item.priority}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}