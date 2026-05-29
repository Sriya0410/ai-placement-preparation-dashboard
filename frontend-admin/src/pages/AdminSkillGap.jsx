import React, { useEffect, useMemo, useState } from "react";
import { getAdminSkillGapAnalytics } from "../services/adminSkillGapService";
import "../styles/admin-skill-gaps.css";

export default function AdminSkillGaps() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchText, setSearchText] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState(null);

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await getAdminSkillGapAnalytics();
        setData(res?.data || res || null);
      } catch (err) {
        console.error(err);
        setError("Failed to load admin skill gap analytics.");
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, []);

  const moduleStats = Array.isArray(data?.moduleStats) ? data.moduleStats : [];
  const criticalList = Array.isArray(data?.criticalList) ? data.criticalList : [];
  const studentReports = Array.isArray(data?.studentReports)
    ? data.studentReports
    : [];

  const filteredStudents = useMemo(() => {
    const search = searchText.trim().toLowerCase();

    if (!search) return studentReports;

    return studentReports.filter((student) => {
      return (
        String(student.name || "").toLowerCase().includes(search) ||
        String(student.email || "").toLowerCase().includes(search) ||
        String(student.department || "").toLowerCase().includes(search) ||
        String(student.weakestArea || "").toLowerCase().includes(search) ||
        String(student.readinessLevel || "").toLowerCase().includes(search)
      );
    });
  }, [studentReports, searchText]);

  const selectedStudent = useMemo(() => {
    return studentReports.find((student) => student.id === selectedStudentId) || null;
  }, [studentReports, selectedStudentId]);

  const handleSelectStudent = (studentId) => {
    setSelectedStudentId((prev) => (prev === studentId ? null : studentId));
  };

  if (loading) {
    return (
      <div className="adminSkillGapPage">
        <div className="adminSkillGapStateCard">Loading skill gap analytics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="adminSkillGapPage">
        <div className="adminSkillGapStateCard error">{error}</div>
      </div>
    );
  }

  return (
    <div className="adminSkillGapPage">
      <section className="adminSkillGapHero">
        <div>
          <p className="adminSkillGapEyebrow">Admin Analytics</p>
          <h1>Skill Gap Analytics</h1>
          <p>
            Track student readiness, identify common weak modules, and open
            individual student reports only when needed.
          </p>
        </div>
      </section>

      <section className="adminSkillGapStats">
        <div className="adminSkillGapStatCard">
          <span>Total Students</span>
          <strong>{data?.totalStudents || 0}</strong>
          <p>Students included in skill gap analysis</p>
        </div>

        <div className="adminSkillGapStatCard danger">
          <span>Critical Students</span>
          <strong>{data?.criticalStudents || 0}</strong>
          <p>Students who need quick support</p>
        </div>

        <div className="adminSkillGapStatCard highlight">
          <span>Most Weak Skill</span>
          <strong>{data?.mostWeakSkill || "N/A"}</strong>
          <p>Most common weak module</p>
        </div>
      </section>

      <section className="adminSkillGapPanel">
        <div className="adminSkillGapSectionTitle">
          <div>
            <h2>Weakness by Module</h2>
            <p>Number of students below the expected benchmark in each module.</p>
          </div>
        </div>

        <div className="adminModuleGrid">
          {moduleStats.map((item) => (
            <div className="adminModuleCard" key={item.module}>
              <div>
                <h3>{item.module}</h3>
                <p>Weak Students</p>
              </div>

              <strong>{item.count}</strong>
            </div>
          ))}

          {!moduleStats.length ? (
            <div className="adminSkillGapEmpty">No module analytics available.</div>
          ) : null}
        </div>
      </section>

      <section className="adminSkillGapPanel">
        <div className="adminSkillGapSectionTitle withSearch">
          <div>
            <h2>Student-wise Skill Gap Reports</h2>
            <p>Click a student name to open the full skill gap report.</p>
          </div>

          <div className="adminSkillGapSearch">
            <input
              type="text"
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setSelectedStudentId(null);
              }}
              placeholder="Search student, email, department, weak area..."
            />
          </div>
        </div>

        <div className="studentNameListGrid">
          {filteredStudents.map((student) => (
            <button
              type="button"
              key={student.id}
              className={`studentNameCard ${
                selectedStudentId === student.id ? "active" : ""
              }`}
              onClick={() => handleSelectStudent(student.id)}
            >
              <div className="studentNameInfo">
                <h3>{student.name || "Student"}</h3>
                <p>{student.email || "No email"}</p>
                <small>{student.department || "Unknown Department"}</small>
              </div>

              <div className="studentNameMeta">
                <span className={`readinessBadge ${getReadinessClass(student.readinessLevel)}`}>
                  {student.readinessScore}/100
                </span>
                <small>{student.weakestArea || "No major gap"}</small>
              </div>
            </button>
          ))}

          {!filteredStudents.length ? (
            <div className="adminSkillGapEmpty">No student reports found.</div>
          ) : null}
        </div>

        {selectedStudent ? (
          <div className="selectedStudentReport">
            <div className="selectedReportHeader">
              <div>
                <p className="reportEyebrow">Selected Student Report</p>
                <h2>{selectedStudent.name || "Student"}</h2>
                <p>
                  {selectedStudent.email || "No email"} •{" "}
                  {selectedStudent.department || "Unknown Department"}
                </p>
              </div>

              <button
                type="button"
                className="closeReportBtn"
                onClick={() => setSelectedStudentId(null)}
              >
                Close Report
              </button>
            </div>

            <div className="studentGapSummary">
              <div>
                <span>Readiness Score</span>
                <strong>{selectedStudent.readinessScore}/100</strong>
              </div>

              <div>
                <span>Readiness Level</span>
                <strong>{selectedStudent.readinessLevel}</strong>
              </div>

              <div>
                <span>Top Focus</span>
                <strong>{selectedStudent.topFocus}</strong>
              </div>

              <div>
                <span>Weakest Area</span>
                <strong>{selectedStudent.weakestArea}</strong>
              </div>

              <div>
                <span>Gap</span>
                <strong>{selectedStudent.gap}</strong>
              </div>

              <div>
                <span>Priority</span>
                <strong>{selectedStudent.priority}</strong>
              </div>
            </div>

            <div className="studentModuleList">
              {(selectedStudent.modules || []).map((module) => (
                <div className="studentModuleRow" key={module.name}>
                  <div className="moduleNameLine">
                    <span>{module.name}</span>
                    <strong>
                      {module.current}/{module.target}
                    </strong>
                  </div>

                  <div className="moduleProgressTrack">
                    <div
                      className="moduleProgressFill"
                      style={{ width: `${module.progress || 0}%` }}
                    />
                  </div>

                  <div className="moduleGapLine">
                    <small>{module.level}</small>
                    <small>Gap: {module.gap}</small>
                    <small>Priority: {module.priority}</small>
                  </div>

                  <p className="moduleRecommendation">{module.recommendation}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <section className="adminSkillGapPanel">
        <div className="adminSkillGapSectionTitle">
          <div>
            <h2>Students Needing Immediate Attention</h2>
            <p>Students whose weakest module has a high or urgent gap.</p>
          </div>
        </div>

        <div className="adminSkillGapTableWrap">
          <table className="adminSkillGapTable">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Readiness</th>
                <th>Weakest Area</th>
                <th>Gap</th>
                <th>Priority</th>
              </tr>
            </thead>

            <tbody>
              {criticalList.map((student) => (
                <tr key={student.id || student.email}>
                  <td>{student.name}</td>
                  <td>{student.email}</td>
                  <td>{student.department}</td>
                  <td>{student.readinessScore}/100</td>
                  <td>{student.weakestArea}</td>
                  <td>{student.gap}</td>
                  <td>{student.priority}</td>
                </tr>
              ))}

              {!criticalList.length ? (
                <tr>
                  <td colSpan="7">No critical students found.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function getReadinessClass(value = "") {
  const text = String(value).toLowerCase();

  if (text.includes("placement ready")) return "ready";
  if (text.includes("moderately")) return "moderate";
  return "needs";
}