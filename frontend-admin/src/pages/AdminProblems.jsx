import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminProblems } from "../services/adminProblemService";
import "../styles/admin-problems.css";

export default function AdminProblems() {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProblems();
  }, []);

  const loadProblems = async () => {
    try {
      setLoading(true);
      const res = await getAdminProblems();

      if (res?.success) {
        setProblems(res.data || []);
      } else {
        setProblems([]);
      }
    } catch (error) {
      console.error("LOAD ADMIN PROBLEMS ERROR:", error);
      setProblems([]);
    } finally {
      setLoading(false);
    }
  };

  const getDifficultyClass = (difficulty) => {
    const value = String(difficulty || "").toLowerCase();
    if (value === "easy") return "easy";
    if (value === "medium") return "medium";
    if (value === "hard") return "hard";
    return "";
  };

  return (
    <div className="adminProblemsPage">
      <div className="adminProblemsHeader">
        <div>
          <p className="adminEyebrow">Admin Management</p>
          <h1>Manage Problems</h1>
          <p>
            Create, edit, organize, and control coding problems, starter codes,
            and test cases for students.
          </p>
        </div>

        <div className="adminProblemsActions">
          <Link to="/admin/problems/create" className="adminPrimaryBtn">
            + Add Problem
          </Link>
          <Link to="/admin/dashboard" className="adminSecondaryBtn">
            Back to Dashboard
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="adminProblemEmpty">Loading problems...</div>
      ) : problems.length === 0 ? (
        <div className="adminProblemEmpty">No problems found.</div>
      ) : (
        <div className="adminProblemGrid">
          {problems.map((problem) => (
            <div className="adminProblemCard" key={problem.id}>
              <div className="adminProblemTop">
                <div>
                  <h3>{problem.title}</h3>
                  <p className="adminProblemMeta">
                    {problem.category_name || "General"}
                  </p>
                </div>

                <span
                  className={`difficultyBadge ${getDifficultyClass(
                    problem.difficulty
                  )}`}
                >
                  {problem.difficulty || "Easy"}
                </span>
              </div>

              <p className="adminProblemDesc">
                {problem.description
                  ? problem.description.length > 90
                    ? `${problem.description.slice(0, 90)}...`
                    : problem.description
                  : "No description"}
              </p>

              <p className="adminProblemStatus">Status: Active</p>

              <div className="adminProblemCardActions">
                <Link
                  to={`/admin/problems/edit/${problem.id}`}
                  className="adminOutlineBtn"
                >
                  Edit
                </Link>

                <Link
                  to={`/admin/problems/${problem.id}/test-cases`}
                  className="adminOutlineBtn"
                >
                  Test Cases
                </Link>

                
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}