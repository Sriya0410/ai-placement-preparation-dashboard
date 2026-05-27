import React, { useEffect, useMemo, useState } from "react";
import { getStudentSkillGap } from "../../services/skillGapService";
import "../../styles/pages/skill-gap.css";

const fallbackModules = [
  "Coding",
  "Aptitude",
  "Communication",
  "Interview",
  "Resume",
  "Profile",
];

const safeNumber = (value) => {
  const num = Number(value || 0);
  return Number.isNaN(num) ? 0 : Math.round(num);
};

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

const getDefaultMeaning = (name, current, target, gap) => {
  if (gap <= 0) {
    return `Your ${name} score is meeting the target benchmark. Keep practicing regularly.`;
  }

  return `Your ${name} score is ${current}%, while the target is ${target}%. You need focused practice to reduce this gap.`;
};

const getDefaultRecommendation = (name, gap) => {
  const moduleName = String(name || "").toLowerCase();

  if (gap <= 0) return "Continue consistent practice and maintain your performance.";

  if (moduleName.includes("coding")) {
    return "Solve 2–3 coding problems daily and revise basic DSA concepts.";
  }

  if (moduleName.includes("aptitude")) {
    return "Practice arithmetic, reasoning, percentages, time-work, and number series.";
  }

  if (moduleName.includes("communication")) {
    return "Practice speaking for 2 minutes daily and prepare HR answers.";
  }

  if (moduleName.includes("interview")) {
    return "Attend mock interviews and improve answer structure and confidence.";
  }

  if (moduleName.includes("resume")) {
    return "Improve project points, ATS keywords, skills, GitHub links, and achievements.";
  }

  if (moduleName.includes("profile")) {
    return "Complete phone, college, branch, CGPA, skills, and project details.";
  }

  return "Practice this area consistently.";
};

const normalizeModule = (item) => {
  const name = item?.name || "Module";
  const current = safeNumber(item?.current);
  const target = safeNumber(item?.target || 70);
  const gap = Math.max(target - current, 0);

  return {
    name,
    current,
    target,
    gap: safeNumber(item?.gap ?? gap),
    level: item?.level || getGapLevel(gap),
    priority: item?.priority || getPriority(gap),
    meaning: item?.meaning || getDefaultMeaning(name, current, target, gap),
    recommendation:
      item?.recommendation || getDefaultRecommendation(name, gap),
    progress:
      target > 0 ? Math.min(Math.round((current / target) * 100), 100) : 0,
  };
};

export default function SkillGap() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  const loadSkillGap = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await getStudentSkillGap();

      if (res?.success || res?.ok) {
        setData(res?.data || null);
      } else {
        setError(res?.message || "Failed to load skill gap analysis.");
      }
    } catch (err) {
      console.error("Skill gap load error:", err);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load skill gap analysis."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSkillGap();
  }, []);

  const processedModules = useMemo(() => {
    if (data?.modules?.length) {
      return data.modules.map(normalizeModule);
    }

    return fallbackModules.map((name) =>
      normalizeModule({
        name,
        current: 0,
        target: name === "Profile" ? 85 : 70,
      })
    );
  }, [data]);

  const weakAreas = useMemo(() => {
    return [...processedModules]
      .filter((item) => item.gap > 0)
      .sort((a, b) => b.gap - a.gap);
  }, [processedModules]);

  const strongAreas = useMemo(() => {
    return [...processedModules]
      .filter((item) => item.gap <= 0)
      .sort((a, b) => b.current - a.current);
  }, [processedModules]);

  const topWeakAreas = weakAreas.slice(0, 3);

  const readinessScore = safeNumber(data?.readinessScore);
  const readinessLevel = data?.readinessLevel || "Needs Improvement";
  const readinessMeaning =
    data?.readinessMeaning ||
    "Skill Gap compares your current preparation with the target score required for placements.";
  const topFocus = data?.topFocus || weakAreas[0]?.name || "Maintain Progress";

  const sevenDayPlan =
    data?.sevenDayPlan?.length > 0
      ? data.sevenDayPlan
      : [
          {
            day: "Day 1",
            title: "Understand Weak Areas",
            task: "Review your lowest scoring modules and note what needs improvement.",
          },
          {
            day: "Day 2",
            title: "Coding Practice",
            task: "Solve basic coding problems and revise important concepts.",
          },
          {
            day: "Day 3",
            title: "Aptitude Practice",
            task: "Practice arithmetic and logical reasoning questions.",
          },
          {
            day: "Day 4",
            title: "Communication Practice",
            task: "Practice self-introduction and project explanation.",
          },
          {
            day: "Day 5",
            title: "Mock Interview",
            task: "Attend one mock interview and review feedback.",
          },
          {
            day: "Day 6",
            title: "Resume/Profile Update",
            task: "Improve resume, profile details, skills, and projects.",
          },
          {
            day: "Day 7",
            title: "Review Progress",
            task: "Retake practice tests and check whether your score improved.",
          },
        ];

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
          <div className="skillGapStateCard">
            <h2>Unable to load Skill Gap</h2>
            <p>{error}</p>
            <button type="button" className="skillGapRetryBtn" onClick={loadSkillGap}>
              Retry
            </button>
          </div>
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
              Skill Gap compares your current performance with placement target
              benchmarks. It helps you understand which areas are strong, which
              areas need improvement, and what actions you should take next.
            </p>

            <div className="skillGapHeroChips">
              <span>Top Focus: {topFocus}</span>
              <span>{processedModules.length} Modules Tracked</span>
            </div>
          </div>

          <div className="skillGapHeroRight">
            <span>Overall Readiness</span>
            <strong>{readinessScore}%</strong>
            <small>{readinessLevel}</small>
          </div>
        </section>

        <section className="skillGapMeaningPanel">
          <div>
            <h2>What Your Skill Gap Means</h2>
            <p>{readinessMeaning}</p>
          </div>

          <div className="skillGapLegendGrid">
            <div>
              <strong>Strong</strong>
              <span>You are meeting the target score.</span>
            </div>
            <div>
              <strong>Mild Gap</strong>
              <span>You are close to the target.</span>
            </div>
            <div>
              <strong>Moderate Gap</strong>
              <span>This area needs regular practice.</span>
            </div>
            <div>
              <strong>Critical Gap</strong>
              <span>This needs immediate focus.</span>
            </div>
          </div>
        </section>

        <section className="skillGapQuickGrid">
          <div className="skillGapQuickCard">
            <span>Weak Areas</span>
            <strong>{weakAreas.length}</strong>
            <p>Modules below target benchmark</p>
          </div>

          <div className="skillGapQuickCard">
            <span>Strong Areas</span>
            <strong>{strongAreas.length}</strong>
            <p>Modules meeting expected benchmark</p>
          </div>

          <div className="skillGapQuickCard">
            <span>Highest Gap</span>
            <strong>{weakAreas[0]?.gap || 0}</strong>
            <p>{weakAreas[0]?.name || "No major gap"}</p>
          </div>
        </section>

        <section className="skillGapPlannerGrid">
          <div className="skillGapFocusPanel">
            <div className="skillGapPanelHeader">
              <div>
                <h2>Top Weak Areas</h2>
                <p>Your most important focus areas right now.</p>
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
                        <strong>{item.target}</strong> · Gap{" "}
                        <strong>{item.gap}</strong>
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
                <h2>Personalized Recommendations</h2>
                <p>Actions based on your current weak areas.</p>
              </div>
            </div>

            <div className="skillGapActionList">
              {weakAreas.length > 0 ? (
                weakAreas.map((item) => (
                  <div className="skillGapActionItem" key={item.name}>
                    <div className="actionTitleRow">
                      <h3>{item.name}</h3>
                      <span>{item.priority}</span>
                    </div>
                    <p>{item.recommendation}</p>
                  </div>
                ))
              ) : (
                <div className="skillGapEmptyBox">
                  Great! Keep practicing to maintain your readiness level.
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="skillGapModulesSection">
          <div className="skillGapPanelHeader">
            <div>
              <h2>Module-wise Gap Analysis</h2>
              <p>Detailed benchmark comparison for each preparation module.</p>
            </div>
          </div>

          <div className="skillGapModuleGrid">
            {processedModules.map((item) => (
              <div className="skillGapModuleCard" key={item.name}>
                <div className="skillGapModuleTop">
                  <h3>{item.name}</h3>
                  <span
                    className={`skillGapTag ${item.level
                      .replace(/\s+/g, "")
                      .toLowerCase()}`}
                  >
                    {item.level}
                  </span>
                </div>

                <div className="skillGapNumbers">
                  <div>
                    <span>Current</span>
                    <strong>{item.current}%</strong>
                  </div>

                  <div>
                    <span>Target</span>
                    <strong>{item.target}%</strong>
                  </div>

                  <div>
                    <span>Gap</span>
                    <strong>{item.gap}%</strong>
                  </div>
                </div>

                <div className="skillGapProgressTrack">
                  <div
                    className="skillGapProgressFill"
                    style={{
                      width: `${item.progress}%`,
                    }}
                  />
                </div>

                <div className="skillGapExplanationBox">
                  <h4>What this means</h4>
                  <p>{item.meaning}</p>
                </div>

                <div className="skillGapExplanationBox">
                  <h4>Recommended action</h4>
                  <p>{item.recommendation}</p>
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

        <section className="skillGapPlanPanel">
          <div className="skillGapPanelHeader">
            <div>
              <h2>7-Day Improvement Plan</h2>
              <p>A simple weekly plan to reduce your skill gaps step by step.</p>
            </div>
          </div>

          <div className="skillGapPlanGrid">
            {sevenDayPlan.map((item) => (
              <div className="skillGapPlanCard" key={item.day}>
                <span>{item.day}</span>
                <h3>{item.title}</h3>
                <p>{item.task}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="skillGapComparisonPanel">
          <div className="skillGapPanelHeader">
            <div>
              <h2>Detailed Score Comparison</h2>
              <p>View all module scores and priorities in one place.</p>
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
                    <td>{item.current}%</td>
                    <td>{item.target}%</td>
                    <td>{item.gap}%</td>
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