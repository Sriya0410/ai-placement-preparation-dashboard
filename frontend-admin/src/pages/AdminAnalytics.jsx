import React, { useEffect, useMemo, useState } from "react";
import { getAdminAnalytics } from "../services/adminAnalyticsService";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts";
import "../styles/admin-analytics.css";

export default function AdminAnalytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getAdminAnalytics();
        setData(res?.data || null);
      } catch (err) {
        console.error("Admin analytics load error:", err);
        setError(err?.response?.data?.message || "Failed to load admin analytics");
      }
    };

    load();
  }, []);

  const topDepartment = useMemo(() => {
    if (!data?.departmentPerformance?.length) return null;
    return [...data.departmentPerformance].sort((a, b) => b.avgScore - a.avgScore)[0];
  }, [data]);

  const weakModule = useMemo(() => {
    if (!data?.weakModuleStats?.length) return null;
    return [...data.weakModuleStats].sort((a, b) => b.count - a.count)[0];
  }, [data]);

  if (error) {
    return (
      <div className="adminAnalyticsPage">
        <div className="adminAnalyticsShell">
          <div className="adminAnalyticsStateCard">{error}</div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="adminAnalyticsPage">
        <div className="adminAnalyticsShell">
          <div className="adminAnalyticsStateCard">Loading admin analytics...</div>
        </div>
      </div>
    );
  }

  const readinessPie = [
    { name: "Placement Ready", value: data.readinessCounts?.placementReady || 0 },
    { name: "Moderately Ready", value: data.readinessCounts?.moderatelyReady || 0 },
    { name: "Not Ready", value: data.readinessCounts?.notReady || 0 },
  ];

  const PIE_COLORS = ["#22c55e", "#f59e0b", "#ef4444"];

  return (
    <div className="adminAnalyticsPage">
      <div className="adminAnalyticsShell">
        <section className="adminAnalyticsHero">
          <div className="adminAnalyticsHeroLeft">
            <p className="adminAnalyticsKicker">Institution Insights</p>
            <h1>Admin Analytics Dashboard</h1>
            <p className="adminAnalyticsHeroText">
              Monitor student readiness, department performance, weak skills,
              and overall placement preparation trends from one place.
            </p>
          </div>

          <div className="adminAnalyticsHeroRight">
            <span>Total Students</span>
            <strong>{data.totalStudents || 0}</strong>
            <small>Tracked across all active modules</small>
          </div>
        </section>

        <section className="adminAnalyticsMiniStats">
          <div className="adminAnalyticsMiniCard">
            <span>Placement Ready</span>
            <strong>{data.readinessCounts?.placementReady || 0}</strong>
            <p>Students currently performing at strong placement level</p>
          </div>

          <div className="adminAnalyticsMiniCard">
            <span>Top Department</span>
            <strong>{topDepartment?.branch || "N/A"}</strong>
            <p>{topDepartment ? `${topDepartment.avgScore}% average score` : "No data available"}</p>
          </div>

          <div className="adminAnalyticsMiniCard">
            <span>Most Weak Module</span>
            <strong>{weakModule?.module || "N/A"}</strong>
            <p>{weakModule ? `${weakModule.count} students affected` : "No data available"}</p>
          </div>

          <div className="adminAnalyticsMiniCard">
            <span>Critical Students</span>
            <strong>{data.criticalStudents || 0}</strong>
            <p>Students who need immediate attention</p>
          </div>
        </section>

        <section className="adminAnalyticsMainGrid">
          <div className="adminAnalyticsPanel wide">
            <div className="adminAnalyticsPanelHeader">
              <div>
                <h2>Department Performance</h2>
                <p>Average readiness score by department / branch</p>
              </div>
            </div>

            <div className="adminAnalyticsChartBox large">
              <ResponsiveContainer width="100%" height={380}>
                <AreaChart data={data.departmentPerformance || []}>
                  <defs>
                    <linearGradient id="deptFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.10)" />
                  <XAxis dataKey="branch" stroke="#9db1d4" />
                  <YAxis domain={[0, 100]} stroke="#9db1d4" />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="avgScore"
                    stroke="#60a5fa"
                    strokeWidth={3}
                    fill="url(#deptFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="adminAnalyticsPanel">
            <div className="adminAnalyticsPanelHeader">
              <div>
                <h2>Readiness Split</h2>
                <p>Overall student readiness categories</p>
              </div>
            </div>

            <div className="adminAnalyticsChartBox">
              <ResponsiveContainer width="100%" height={320}>
                <PieChart>
                  <Pie
                    data={readinessPie}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    dataKey="value"
                    label
                  >
                    {readinessPie.map((_, index) => (
                      <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <section className="adminAnalyticsBottomGrid">
          <div className="adminAnalyticsPanel">
            <div className="adminAnalyticsPanelHeader">
              <div>
                <h2>Weak Module Frequency</h2>
                <p>Most common areas where students are underperforming</p>
              </div>
            </div>

            <div className="adminAnalyticsChartBox">
              <ResponsiveContainer width="100%" height={340}>
                <BarChart data={data.weakModuleStats || []} barCategoryGap={24}>
                  <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.10)" />
                  <XAxis dataKey="module" stroke="#9db1d4" />
                  <YAxis stroke="#9db1d4" />
                  <Tooltip />
                  <Bar dataKey="count" radius={[10, 10, 0, 0]} fill="#f59e0b" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="adminAnalyticsPanel">
            <div className="adminAnalyticsPanelHeader">
              <div>
                <h2>Top Performers</h2>
                <p>Students with the best current overall performance</p>
              </div>
            </div>

            <div className="adminAnalyticsTableWrap">
              <table className="adminAnalyticsTable">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Branch</th>
                    <th>Score</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.topPerformers || []).map((student) => (
                    <tr key={student.email}>
                      <td>{student.name}</td>
                      <td>{student.branch || "N/A"}</td>
                      <td>{student.avgScore}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="adminAnalyticsPanel">
          <div className="adminAnalyticsPanelHeader">
            <div>
              <h2>Students Needing Attention</h2>
              <p>Priority list for intervention and focused support</p>
            </div>
          </div>

          <div className="adminAnalyticsTableWrap">
            <table className="adminAnalyticsTable">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Branch</th>
                  <th>Weakest Module</th>
                  <th>Average Score</th>
                </tr>
              </thead>
              <tbody>
                {(data.criticalList || []).map((student) => (
                  <tr key={student.email}>
                    <td>{student.name}</td>
                    <td>{student.email}</td>
                    <td>{student.branch || "N/A"}</td>
                    <td>{student.weakestModule}</td>
                    <td>{student.avgScore}%</td>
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