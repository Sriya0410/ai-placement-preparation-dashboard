import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminProblems } from "../services/adminProblemService";
import "../styles/admin-problems.css";

export default function AdminProblems() {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");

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

  const filteredProblems = useMemo(() => {
    const search = searchText.trim().toLowerCase();

    if (!search) return problems;

    return problems.filter((problem) => {
      const title = String(problem.title || "").toLowerCase();
      const category = String(problem.category_name || "").toLowerCase();
      const difficulty = String(problem.difficulty || "").toLowerCase();
      const description = String(problem.description || "").toLowerCase();

      return (
        title.includes(search) ||
        category.includes(search) ||
        difficulty.includes(search) ||
        description.includes(search)
      );
    });
  }, [problems, searchText]);

  const handleClearSearch = () => {
    setSearchText("");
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

      <div className="adminProblemsToolbar">
        <div className="adminSearchBox">
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search by title, category, difficulty, or description..."
          />

          {searchText ? (
            <button type="button" onClick={handleClearSearch}>
              Clear
            </button>
          ) : null}
        </div>

        <div className="adminProblemCount">
          Showing <strong>{filteredProblems.length}</strong> of{" "}
          <strong>{problems.length}</strong> problems
        </div>
      </div>

      {loading ? (
        <div className="adminProblemEmpty">Loading problems...</div>
      ) : filteredProblems.length === 0 ? (
        <div className="adminProblemEmpty">
          {searchText
            ? "No problems matched your search."
            : "No problems found."}
        </div>
      ) : (
        <div className="adminProblemGrid">
          {filteredProblems.map((problem) => (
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