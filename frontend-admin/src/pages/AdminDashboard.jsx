import React from "react";
import { Link } from "react-router-dom";
import "../styles/admin-dashboard.css";

export default function AdminDashboard() {
  const stats = [
    {
      label: "Coding Problems",
      value: "50+",
      subtext: "Questions available in the platform",
    },
    {
      label: "Categories",
      value: "10",
      subtext: "Structured learning tracks",
    },
    {
      label: "Test Cases",
      value: "250+",
      subtext: "Judge-ready validations",
    },
    {
      label: "Admin Control",
      value: "Full",
      subtext: "Create, edit, review and manage",
    },
  ];

  const quickActions = [
    {
      title: "Manage Problems",
      description:
        "Review all coding questions, filter by category, and keep the problem bank updated.",
      link: "/admin/problems",
      button: "Open Problems",
    },
    {
      title: "Create Problem",
      description:
        "Add a new coding challenge with test cases, starter code, and difficulty level.",
      link: "/admin/problems/create",
      button: "Create New",
    },
    {
      title: "Analytics",
      description:
        "Track readiness, weak areas, and department-level performance from one dashboard.",
      link: "/admin/analytics",
      button: "View Analytics",
    },
    {
      title: "Skill Gap Insights",
      description:
        "Identify students who need intervention and understand the most common weak modules.",
      link: "/admin/skill-gap",
      button: "Open Skill Gap",
    },
  ];

  const adminHighlights = [
    {
      title: "Problem Bank Health",
      value: "Strong",
      detail: "Question library is structured and ready for practice workflows.",
    },
    {
      title: "Evaluation Ready",
      value: "Yes",
      detail: "Starter code + test cases support coding assessment flow.",
    },
    {
      title: "Placement Focus",
      value: "Active",
      detail: "Aligned with readiness, gaps, and student progress monitoring.",
    },
  ];

  return (
    <div className="adminDashboardPage">
      <section className="adminDashboardHero">
        <div className="adminHeroLeft">
          <p className="adminDashboardEyebrow">Admin Command Center</p>
          <h1>Manage the Placement Preparation Ecosystem</h1>
          <p className="adminDashboardSubtext">
            Monitor platform activity, maintain the coding question bank, and
            drive student placement readiness with analytics, skill-gap insights,
            and content management tools.
          </p>

          <div className="adminDashboardActions">
            <Link to="/admin/problems" className="adminPrimaryBtn">
              Manage Problems
            </Link>
            <Link to="/admin/analytics" className="adminSecondaryBtn">
              View Analytics
            </Link>
          </div>
        </div>

        <div className="adminHeroRight">
          <div className="adminHeroPanel">
            <span>Platform Status</span>
            <strong>Operational</strong>
            <small>Admin tools, question bank, and analytics modules are active</small>
          </div>

          <div className="adminHeroMiniGrid">
            <div className="adminMiniStat">
              <span>Modules</span>
              <strong>5+</strong>
            </div>
            <div className="adminMiniStat">
              <span>Insights</span>
              <strong>Live</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="adminDashboardStatsGrid">
        {stats.map((item) => (
          <div className="adminStatCard" key={item.label}>
            <p className="adminStatLabel">{item.label}</p>
            <h3>{item.value}</h3>
            <span>{item.subtext}</span>
          </div>
        ))}
      </section>

      <section className="adminDashboardContentGrid">
        <div className="adminDashboardPanel large">
          <div className="adminPanelHeader">
            <div>
              <h2>Admin Workspace</h2>
              <p>Quick access to the platform areas you use most</p>
            </div>
          </div>

          <div className="adminDashboardQuickGrid">
            {quickActions.map((item) => (
              <div className="adminQuickCard" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <Link to={item.link} className="adminOutlineBtn">
                  {item.button}
                </Link>
              </div>
            ))}
          </div>
        </div>

        <div className="adminDashboardSideStack">
          <div className="adminDashboardPanel">
            <div className="adminPanelHeader">
              <div>
                <h2>Highlights</h2>
                <p>Quick operational snapshot</p>
              </div>
            </div>

            <div className="adminHighlightList">
              {adminHighlights.map((item) => (
                <div className="adminHighlightCard" key={item.title}>
                  <div className="adminHighlightTop">
                    <span>{item.title}</span>
                    <strong>{item.value}</strong>
                  </div>
                  <p>{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}