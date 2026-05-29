import React, { useEffect, useMemo, useState } from "react";
import API from "../services/api";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import "../styles/admin-interview-results.css";

const safeNumber = (value) => {
  const num = Number(value || 0);
  return Number.isNaN(num) ? 0 : Number(num.toFixed(2));
};

const formatDateTime = (dateValue) => {
  if (!dateValue) return "Not Available";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "Not Available";

  return date.toLocaleString();
};

const getStatusLabel = (score) => {
  const value = safeNumber(score);

  if (value >= 80) return "Strong";
  if (value >= 60) return "Moderate";
  return "Needs Work";
};

const getStatusClass = (score) => {
  const value = safeNumber(score);

  if (value >= 80) return "strong";
  if (value >= 60) return "moderate";
  return "weak";
};

const getModeLabel = (mode) => {
  if (!mode) return "Unknown";
  return String(mode).replaceAll("_", " ");
};

export default function AdminInterviewResults() {
  const [communicationResults, setCommunicationResults] = useState([]);
  const [mockResults, setMockResults] = useState([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setMessage("");

      const [commRes, mockRes] = await Promise.all([
        API.get("/communication/admin/results"),
        API.get("/mock-interviews/admin/results"),
      ]);

      setCommunicationResults(commRes.data?.data || []);
      setMockResults(mockRes.data?.data || []);
    } catch (error) {
      console.error("Admin interview performance load error:", error);
      setMessage(
        error?.response?.data?.message ||
          "Failed to load interview performance reports"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const completedMockResults = useMemo(() => {
    return mockResults.filter((item) => item.completed_at);
  }, [mockResults]);

  const analytics = useMemo(() => {
    const avgCommunicationPractice = communicationResults.length
      ? safeNumber(
          communicationResults.reduce(
            (sum, item) => sum + safeNumber(item.overall_score),
            0
          ) / communicationResults.length
        )
      : 0;

    const avgMockInterview = completedMockResults.length
      ? safeNumber(
          completedMockResults.reduce(
            (sum, item) => sum + safeNumber(item.overall_score),
            0
          ) / completedMockResults.length
        )
      : 0;

    const avgConfidence = communicationResults.length
      ? safeNumber(
          communicationResults.reduce(
            (sum, item) => sum + safeNumber(item.confidence_score),
            0
          ) / communicationResults.length
        )
      : 0;

    const avgTechnical = completedMockResults.length
      ? safeNumber(
          completedMockResults.reduce(
            (sum, item) => sum + safeNumber(item.technical_score),
            0
          ) / completedMockResults.length
        )
      : 0;

    const lowCommunicationCount = communicationResults.filter(
      (item) => safeNumber(item.overall_score) < 60
    ).length;

    const lowMockCount = completedMockResults.filter(
      (item) => safeNumber(item.overall_score) < 60
    ).length;

    const topMockPerformer = [...completedMockResults].sort(
      (a, b) => safeNumber(b.overall_score) - safeNumber(a.overall_score)
    )[0];

    const topCommunicationPerformer = [...communicationResults].sort(
      (a, b) => safeNumber(b.overall_score) - safeNumber(a.overall_score)
    )[0];

    return {
      totalCommunicationAttempts: communicationResults.length,
      totalMockInterviews: mockResults.length,
      completedMockInterviews: completedMockResults.length,
      avgCommunicationPractice,
      avgMockInterview,
      avgConfidence,
      avgTechnical,
      lowCommunicationCount,
      lowMockCount,
      topMockPerformer,
      topCommunicationPerformer,
    };
  }, [communicationResults, mockResults, completedMockResults]);

  const overviewChartData = useMemo(
    () => [
      {
        name: "Communication",
        score: analytics.avgCommunicationPractice,
      },
      {
        name: "Mock Interview",
        score: analytics.avgMockInterview,
      },
      {
        name: "Confidence",
        score: analytics.avgConfidence,
      },
      {
        name: "Technical",
        score: analytics.avgTechnical,
      },
    ],
    [analytics]
  );

  const mockModeChartData = useMemo(() => {
    const modeMap = {};

    completedMockResults.forEach((item) => {
      const mode = getModeLabel(item.mode);

      if (!modeMap[mode]) {
        modeMap[mode] = {
          mode,
          total: 0,
          count: 0,
        };
      }

      modeMap[mode].total += safeNumber(item.overall_score);
      modeMap[mode].count += 1;
    });

    return Object.values(modeMap).map((item) => ({
      mode: item.mode,
      score: item.count ? safeNumber(item.total / item.count) : 0,
      attempts: item.count,
    }));
  }, [completedMockResults]);

  const communicationTrendData = useMemo(() => {
    return [...communicationResults]
      .slice()
      .reverse()
      .slice(-10)
      .map((item, index) => ({
        name: `Attempt ${index + 1}`,
        score: safeNumber(item.overall_score),
        confidence: safeNumber(item.confidence_score),
        clarity: safeNumber(item.clarity_score),
      }));
  }, [communicationResults]);

  const mockTrendData = useMemo(() => {
    return [...completedMockResults]
      .slice()
      .reverse()
      .slice(-10)
      .map((item, index) => ({
        name: `Mock ${index + 1}`,
        score: safeNumber(item.overall_score),
        communication: safeNumber(item.communication_score),
        technical: safeNumber(item.technical_score),
        problemSolving: safeNumber(item.problem_solving_score),
      }));
  }, [completedMockResults]);

  const attemptDistributionData = useMemo(
    () => [
      {
        name: "Communication Attempts",
        value: analytics.totalCommunicationAttempts,
      },
      {
        name: "Completed Mock Interviews",
        value: analytics.completedMockInterviews,
      },
    ],
    [analytics]
  );

  const needsAttention = useMemo(() => {
    const communicationWeak = communicationResults
      .filter((item) => safeNumber(item.overall_score) < 60)
      .map((item) => ({
        id: `comm-${item.id}`,
        name: item.name,
        email: item.email,
        type: "Communication Practice",
        score: safeNumber(item.overall_score),
        area: item.topic || "Speaking Practice",
      }));

    const mockWeak = completedMockResults
      .filter((item) => safeNumber(item.overall_score) < 60)
      .map((item) => ({
        id: `mock-${item.id}`,
        name: item.name,
        email: item.email,
        type: "Mock Interview",
        score: safeNumber(item.overall_score),
        area: getModeLabel(item.mode),
      }));

    return [...communicationWeak, ...mockWeak]
      .sort((a, b) => a.score - b.score)
      .slice(0, 8);
  }, [communicationResults, completedMockResults]);

  return (
    <div className="adminInterviewResultsPage">
      <section className="interviewPerformanceHero glass">
        <div>
          <p className="heroEyebrow">Admin • Interview Performance</p>
          <h1>Interview Performance Dashboard</h1>
          <p className="adminHeroText">
            Review student communication practice, mock interview scores,
            performance trends, weak performers, and interview readiness from
            one focused dashboard.
          </p>
        </div>

        <button type="button" className="secondaryBtn" onClick={loadData}>
          Refresh
        </button>
      </section>

      {message ? <div className="adminResultMessage">{message}</div> : null}

      {loading ? (
        <div className="glass panel">Loading interview performance reports...</div>
      ) : (
        <>
          <section className="adminInterviewStatGrid">
            <div className="adminStatCard glass">
              <span>Communication Attempts</span>
              <strong>{analytics.totalCommunicationAttempts}</strong>
              <p>Speaking practice records submitted by students.</p>
            </div>

            <div className="adminStatCard glass">
              <span>Mock Interviews</span>
              <strong>{analytics.totalMockInterviews}</strong>
              <p>Total mock interview attempts started by students.</p>
            </div>

            <div className="adminStatCard glass">
              <span>Avg Communication</span>
              <strong>{analytics.avgCommunicationPractice}%</strong>
              <p>Average score from communication practice attempts.</p>
            </div>

            <div className="adminStatCard glass">
              <span>Avg Mock Score</span>
              <strong>{analytics.avgMockInterview}%</strong>
              <p>Average score from completed mock interviews.</p>
            </div>
          </section>

          <section className="adminInterviewTabs glass">
            <button
              type="button"
              className={activeTab === "overview" ? "active" : ""}
              onClick={() => setActiveTab("overview")}
            >
              Performance Overview
            </button>

            <button
              type="button"
              className={activeTab === "communication" ? "active" : ""}
              onClick={() => setActiveTab("communication")}
            >
              Communication Reports
            </button>

            <button
              type="button"
              className={activeTab === "mock" ? "active" : ""}
              onClick={() => setActiveTab("mock")}
            >
              Mock Interview Reports
            </button>
          </section>

          {activeTab === "overview" ? (
            <>
              <section className="adminChartGrid">
                <div className="glass panel">
                  <div className="panelHeader">
                    <h2>Average Performance Overview</h2>
                    <p>
                      Overall comparison of communication, confidence, technical,
                      and mock interview performance.
                    </p>
                  </div>

                  <div className="adminChartBox">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overviewChartData}>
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
                          fill="#8b5cf6"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="glass panel">
                  <div className="panelHeader">
                    <h2>Attempt Distribution</h2>
                    <p>
                      Communication practice attempts compared with completed
                      mock interviews.
                    </p>
                  </div>

                  <div className="adminChartBox">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={attemptDistributionData}
                          dataKey="value"
                          nameKey="name"
                          outerRadius={105}
                          label
                        >
                          {attemptDistributionData.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={index === 0 ? "#14b8a6" : "#ec4899"}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </section>

              <section className="adminChartGrid">
                <div className="glass panel">
                  <div className="panelHeader">
                    <h2>Communication Performance Trend</h2>
                    <p>
                      Latest communication practice trend based on overall,
                      confidence, and clarity scores.
                    </p>
                  </div>

                  <div className="adminChartBox">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={communicationTrendData}>
                        <CartesianGrid
                          strokeDasharray="4 4"
                          stroke="rgba(255,255,255,0.10)"
                        />
                        <XAxis dataKey="name" stroke="#9db1d4" />
                        <YAxis domain={[0, 100]} stroke="#9db1d4" />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="score"
                          stroke="#14b8a6"
                          strokeWidth={3}
                        />
                        <Line
                          type="monotone"
                          dataKey="confidence"
                          stroke="#f59e0b"
                          strokeWidth={2}
                        />
                        <Line
                          type="monotone"
                          dataKey="clarity"
                          stroke="#ec4899"
                          strokeWidth={2}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="glass panel">
                  <div className="panelHeader">
                    <h2>Mock Interview Performance Trend</h2>
                    <p>
                      Latest mock interview trend based on overall,
                      communication, and technical scores.
                    </p>
                  </div>

                  <div className="adminChartBox">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={mockTrendData}>
                        <CartesianGrid
                          strokeDasharray="4 4"
                          stroke="rgba(255,255,255,0.10)"
                        />
                        <XAxis dataKey="name" stroke="#9db1d4" />
                        <YAxis domain={[0, 100]} stroke="#9db1d4" />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="score"
                          stroke="#8b5cf6"
                          strokeWidth={3}
                        />
                        <Line
                          type="monotone"
                          dataKey="communication"
                          stroke="#14b8a6"
                          strokeWidth={2}
                        />
                        <Line
                          type="monotone"
                          dataKey="technical"
                          stroke="#f59e0b"
                          strokeWidth={2}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </section>

              <section className="adminChartGrid">
                <div className="glass panel">
                  <div className="panelHeader">
                    <h2>Mode-wise Mock Interview Performance</h2>
                    <p>
                      Average score by HR, technical, and mixed interview modes.
                    </p>
                  </div>

                  <div className="adminChartBox">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={mockModeChartData}>
                        <CartesianGrid
                          strokeDasharray="4 4"
                          stroke="rgba(255,255,255,0.10)"
                        />
                        <XAxis dataKey="mode" stroke="#9db1d4" />
                        <YAxis domain={[0, 100]} stroke="#9db1d4" />
                        <Tooltip />
                        <Bar
                          dataKey="score"
                          radius={[12, 12, 0, 0]}
                          fill="#ec4899"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="glass panel">
                  <div className="panelHeader">
                    <h2>Students Needing Attention</h2>
                    <p>
                      Students with low communication or mock interview scores.
                    </p>
                  </div>

                  <div className="attentionList">
                    {needsAttention.length ? (
                      needsAttention.map((item) => (
                        <div className="attentionItem" key={item.id}>
                          <div>
                            <h3>{item.name || "Student"}</h3>
                            <p>
                              {item.email || "No email"} • {item.type}
                            </p>
                            <small>{item.area}</small>
                          </div>

                          <span className={`scorePill ${getStatusClass(item.score)}`}>
                            {item.score}%
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="emptyCard">
                        No critical interview performance issues found.
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </>
          ) : null}

          {activeTab === "communication" ? (
            <section className="glass panel">
              <div className="panelHeader">
                <h2>Communication Reports</h2>
                <p>
                  Student speaking practice records with confidence and clarity
                  scores.
                </p>
              </div>

              <div className="historyTableWrap">
                <table className="premiumTable">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Topic</th>
                      <th>Overall</th>
                      <th>Confidence</th>
                      <th>Clarity</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {communicationResults.length ? (
                      communicationResults.map((item) => (
                        <tr key={item.id}>
                          <td>{item.name || "--"}</td>
                          <td>{item.email || "--"}</td>
                          <td>{item.topic || "--"}</td>
                          <td>{safeNumber(item.overall_score)}%</td>
                          <td>{safeNumber(item.confidence_score)}%</td>
                          <td>{safeNumber(item.clarity_score)}%</td>
                          <td>
                            <span
                              className={`scorePill ${getStatusClass(
                                item.overall_score
                              )}`}
                            >
                              {getStatusLabel(item.overall_score)}
                            </span>
                          </td>
                          <td>{formatDateTime(item.attempt_date || item.created_at)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="8">No communication reports found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {activeTab === "mock" ? (
            <section className="glass panel">
              <div className="panelHeader">
                <h2>Mock Interview Reports</h2>
                <p>
                  Student mock interview records with communication, technical,
                  and problem-solving scores.
                </p>
              </div>

              <div className="historyTableWrap">
                <table className="premiumTable">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Mode</th>
                      <th>Overall</th>
                      <th>Communication</th>
                      <th>Technical</th>
                      <th>Problem Solving</th>
                      <th>Status</th>
                      <th>Completed</th>
                    </tr>
                  </thead>

                  <tbody>
                    {mockResults.length ? (
                      mockResults.map((item) => (
                        <tr key={item.id}>
                          <td>{item.name || "--"}</td>
                          <td>{item.email || "--"}</td>
                          <td>{getModeLabel(item.mode)}</td>
                          <td>{safeNumber(item.overall_score)}%</td>
                          <td>{safeNumber(item.communication_score)}%</td>
                          <td>{safeNumber(item.technical_score)}%</td>
                          <td>{safeNumber(item.problem_solving_score)}%</td>
                          <td>
                            {item.completed_at ? (
                              <span
                                className={`scorePill ${getStatusClass(
                                  item.overall_score
                                )}`}
                              >
                                {getStatusLabel(item.overall_score)}
                              </span>
                            ) : (
                              <span className="scorePill pending">
                                In Progress
                              </span>
                            )}
                          </td>
                          <td>
                            {item.completed_at
                              ? formatDateTime(item.completed_at)
                              : "In Progress"}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="9">No mock interview reports found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}