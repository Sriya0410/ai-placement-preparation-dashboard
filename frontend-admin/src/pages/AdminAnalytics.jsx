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

const safeNumber = (value) => {
  const num = Number(value || 0);
  return Number.isNaN(num) ? 0 : Number(num.toFixed(2));
};

const getReadinessMessage = (data) => {
  const ready = Number(data?.readinessCounts?.placementReady || 0);
  const moderate = Number(data?.readinessCounts?.moderatelyReady || 0);
  const focus = Number(data?.readinessCounts?.notReady || 0);

  if (ready >= moderate && ready >= focus) {
    return "Most students are placement-ready. Continue advanced practice and mock assessments.";
  }

  if (moderate >= ready && moderate >= focus) {
    return "Most students are moderately ready. Focus on weak modules and regular practice.";
  }

  return "Many students need support. Prioritize skill-gap improvement and guided preparation.";
};

export default function AdminAnalytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        setError("");
        const res = await getAdminAnalytics();

        if (res?.success) {
          setData(res.data);
        } else {
          setError(res?.message || "Failed to load admin analytics");
        }
      } catch (err) {
        console.error("Admin analytics load error:", err);
        setError(
          err?.response?.data?.message || "Failed to load admin analytics"
        );
      }
    };

    loadAnalytics();
  }, []);

  const topDepartment = useMemo(() => {
    if (!data?.departmentPerformance?.length) return null;

    return [...data.departmentPerformance].sort(
      (a, b) => Number(b.avgScore || 0) - Number(a.avgScore || 0)
    )[0];
  }, [data]);

  const weakModule = useMemo(() => {
    if (!data?.weakModuleStats?.length) return null;

    return [...data.weakModuleStats].sort(
      (a, b) => Number(b.count || 0) - Number(a.count || 0)
    )[0];
  }, [data]);

  const readinessPie = useMemo(() => {
    return [
      {
        name: "Placement Ready",
        value: data?.readinessCounts?.placementReady || 0,
      },
      {
        name: "Moderately Ready",
        value: data?.readinessCounts?.moderatelyReady || 0,
      },
      {
        name: "Needs Focus",
        value: data?.readinessCounts?.notReady || 0,
      },
    ];
  }, [data]);

  const totalReadinessStudents = useMemo(() => {
    return readinessPie.reduce((sum, item) => sum + Number(item.value || 0), 0);
  }, [readinessPie]);

  const pieColors = ["#22c55e", "#f59e0b", "#ef4444"];

  if (error) {
    return (
      <div className="adminAnalyticsPage">
        <div className="adminAnalyticsShell">
          <div className="adminAnalyticsStateCard error">
            <h2>Unable to Load Analytics</h2>
            <p>{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="adminAnalyticsPage">
        <div className="adminAnalyticsShell">
          <div className="adminAnalyticsStateCard">
            Loading admin analytics...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="adminAnalyticsPage">
      <div className="adminAnalyticsShell">
        <section className="adminAnalyticsHero">
          <div className="adminAnalyticsHeroLeft">
            <p className="adminAnalyticsKicker">Institution Insights</p>
            <h1>Placement Readiness Analytics</h1>
            <p className="adminAnalyticsHeroText">
              A complete overview of student readiness, department performance,
              weak preparation modules, top performers, and students who need
              immediate support.
            </p>

            <div className="adminAnalyticsHeroNote">
              {getReadinessMessage(data)}
            </div>
          </div>

          <div className="adminAnalyticsHeroRight">
            <span>Total Students Tracked</span>
            <strong>{data.totalStudents || 0}</strong>
            <small>Across coding, aptitude, resume, interview, and skill-gap modules</small>
          </div>
        </section>

        <section className="adminAnalyticsMiniStats">
          <div className="adminAnalyticsMiniCard success">
            <span>Placement Ready</span>
            <strong>{data.readinessCounts?.placementReady || 0}</strong>
            <p>Students who are performing well across preparation modules.</p>
          </div>

          <div className="adminAnalyticsMiniCard warning">
            <span>Moderately Ready</span>
            <strong>{data.readinessCounts?.moderatelyReady || 0}</strong>
            <p>Students who need consistent practice before placement drives.</p>
          </div>

          <div className="adminAnalyticsMiniCard danger">
            <span>Needs Focus</span>
            <strong>{data.readinessCounts?.notReady || 0}</strong>
            <p>Students requiring immediate guidance and improvement plan.</p>
          </div>

          <div className="adminAnalyticsMiniCard">
            <span>Critical Students</span>
            <strong>{data.criticalStudents || 0}</strong>
            <p>Priority students who need mentor support and follow-up.</p>
          </div>
        </section>

        <section className="adminAnalyticsInsightGrid">
          <div className="adminAnalyticsInsightCard">
            <span>Best Performing Department</span>
            <strong>{topDepartment?.branch || "N/A"}</strong>
            <p>
              {topDepartment
                ? `${topDepartment.avgScore}% average readiness score`
                : "No department performance data available"}
            </p>
          </div>

          <div className="adminAnalyticsInsightCard">
            <span>Most Common Weak Module</span>
            <strong>{weakModule?.module || "N/A"}</strong>
            <p>
              {weakModule
                ? `${weakModule.count} students are weak in this module`
                : "No weak module data available"}
            </p>
          </div>

          <div className="adminAnalyticsInsightCard">
            <span>Readiness Records</span>
            <strong>{totalReadinessStudents}</strong>
            <p>Total readiness records currently included in analytics.</p>
          </div>
        </section>

        <section className="adminAnalyticsMainGrid">
          <div className="adminAnalyticsPanel wide">
            <div className="adminAnalyticsPanelHeader">
              <div>
                <h2>Department-wise Readiness</h2>
                <p>
                  Compare average placement readiness scores across departments.
                  This helps identify which branches need additional training
                  support.
                </p>
              </div>
            </div>

            <div className="adminAnalyticsChartBox large">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.departmentPerformance || []}>
                  <defs>
                    <linearGradient id="deptFill" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="#3b82f6"
                        stopOpacity={0.36}
                      />
                      <stop
                        offset="95%"
                        stopColor="#3b82f6"
                        stopOpacity={0.04}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="4 4"
                    stroke="rgba(255,255,255,0.10)"
                  />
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
                <h2>Readiness Category Split</h2>
                <p>
                  Shows how students are distributed across placement readiness
                  levels.
                </p>
              </div>
            </div>

            <div className="adminAnalyticsChartBox">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={readinessPie}
                    cx="50%"
                    cy="50%"
                    outerRadius={105}
                    dataKey="value"
                    label
                  >
                    {readinessPie.map((_, index) => (
                      <Cell
                        key={index}
                        fill={pieColors[index % pieColors.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="adminAnalyticsLegend">
              {readinessPie.map((item, index) => (
                <div key={item.name}>
                  <span style={{ background: pieColors[index] }} />
                  {item.name}: {item.value}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="adminAnalyticsBottomGrid">
          <div className="adminAnalyticsPanel">
            <div className="adminAnalyticsPanelHeader">
              <div>
                <h2>Weak Module Frequency</h2>
                <p>
                  Modules where students are underperforming most frequently.
                  Use this for planning revision sessions.
                </p>
              </div>
            </div>

            <div className="adminAnalyticsChartBox">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.weakModuleStats || []} barCategoryGap={24}>
                  <CartesianGrid
                    strokeDasharray="4 4"
                    stroke="rgba(255,255,255,0.10)"
                  />
                  <XAxis dataKey="module" stroke="#9db1d4" />
                  <YAxis stroke="#9db1d4" />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    radius={[10, 10, 0, 0]}
                    fill="#f59e0b"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="adminAnalyticsPanel">
            <div className="adminAnalyticsPanelHeader">
              <div>
                <h2>Top Performers</h2>
                <p>
                  Students with the highest current performance. These students
                  can be prioritized for advanced placement drives.
                </p>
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
                      <td>{student.name || "Student"}</td>
                      <td>{student.branch || "N/A"}</td>
                      <td>
                        <span className="adminScoreBadge strong">
                          {student.avgScore}%
                        </span>
                      </td>
                    </tr>
                  ))}

                  {!(data.topPerformers || []).length ? (
                    <tr>
                      <td colSpan="3">No top performers available.</td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="adminAnalyticsPanel">
          <div className="adminAnalyticsPanelHeader">
            <div>
              <h2>Students Needing Immediate Attention</h2>
              <p>
                Priority list for mentorship, practice plan assignment, and
                placement-readiness improvement.
              </p>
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
                  <th>Suggested Action</th>
                </tr>
              </thead>

              <tbody>
                {(data.criticalList || []).map((student) => (
                  <tr key={student.email}>
                    <td>{student.name || "Student"}</td>
                    <td>{student.email || "N/A"}</td>
                    <td>{student.branch || "N/A"}</td>
                    <td>{student.weakestModule || "N/A"}</td>
                    <td>
                      <span className="adminScoreBadge danger">
                        {student.avgScore}%
                      </span>
                    </td>
                    <td>
                      Focus practice on {student.weakestModule || "weak module"}
                    </td>
                  </tr>
                ))}

                {!(data.criticalList || []).length ? (
                  <tr>
                    <td colSpan="6">No critical students found.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}