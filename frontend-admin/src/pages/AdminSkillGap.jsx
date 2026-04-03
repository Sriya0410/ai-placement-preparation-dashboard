import React, { useEffect, useState } from "react";
import { getAdminSkillGapAnalytics } from "../services/adminSkillGapService";
import "../styles/admin-skill-gaps.css";

export default function AdminSkillGaps() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  if (loading) return <div className="adminSkillGapPage">Loading analytics...</div>;
  if (error) return <div className="adminSkillGapPage">{error}</div>;

  return (
    <div className="adminSkillGapPage">
      <h1>Skill Gap Analytics</h1>
      <p className="adminSkillGapSubtitle">
        Monitor common weak areas and identify students who need immediate support.
      </p>

      <div className="adminSkillGapStats">
        <div className="adminSkillGapCard">
          <h3>Total Students</h3>
          <strong>{data?.totalStudents || 0}</strong>
        </div>
        <div className="adminSkillGapCard">
          <h3>Critical Students</h3>
          <strong>{data?.criticalStudents || 0}</strong>
        </div>
        <div className="adminSkillGapCard">
          <h3>Most Weak Skill</h3>
          <strong>{data?.mostWeakSkill || "N/A"}</strong>
        </div>
      </div>

      <div className="adminSkillGapSection">
        <h2>Weakness by Module</h2>
        <div className="adminSkillGapGrid">
          {(data?.moduleStats || []).map((item) => (
            <div key={item.module} className="adminSkillGapCard">
              <h3>{item.module}</h3>
              <p>Weak Students: {item.count}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="adminSkillGapSection">
        <h2>Students Needing Attention</h2>
        <div className="adminSkillGapTableWrap">
          <table className="adminSkillGapTable">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Weakest Area</th>
                <th>Gap</th>
              </tr>
            </thead>
            <tbody>
              {(data?.criticalList || []).map((student) => (
                <tr key={student.email}>
                  <td>{student.name}</td>
                  <td>{student.email}</td>
                  <td>{student.department}</td>
                  <td>{student.weakestArea}</td>
                  <td>{student.gap}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
