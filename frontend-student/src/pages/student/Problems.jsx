import React, { useEffect, useMemo, useState } from "react";

import { Link } from "react-router-dom";
import {
  getProblems,
  getProblemCategories,
} from "../../services/problemService";
import "../../styles/pages/problems.css";

export default function Problems() {
  const [problems, setProblems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({
    search: "",
    category: "",
    difficulty: "",
  });
  const [loading, setLoading] = useState(true);

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  }, []);

  useEffect(() => {
    loadInitial();
  }, [user?.id]);

  const loadInitial = async () => {
    try {
      setLoading(true);

      const [problemRes, categoryRes] = await Promise.all([
        getProblems({ userId: user?.id || 0 }),
        getProblemCategories(),
      ]);

      if (problemRes?.success) {
        setProblems(problemRes.data || []);
      }

      if (categoryRes?.success) {
        setCategories(categoryRes.data || []);
      }
    } catch (error) {
      console.error("LOAD PROBLEMS ERROR:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFilters((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSearch = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const res = await getProblems({
        userId: user?.id || 0,
        search: filters.search,
        category: filters.category,
        difficulty: filters.difficulty,
      });

      if (res?.success) {
        setProblems(res.data || []);
      }
    } catch (error) {
      console.error("SEARCH PROBLEMS ERROR:", error);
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
    <div className="problemsPage">
      <div className="problemsTopBar">
        <Link to="/student/coding-practice" className="backBtn">
          ← Back to Coding Practice
        </Link>
      </div>

      <div className="problemsShell">
        <div className="problemsHeader">
          <div>
            <p className="problemsEyebrow">Coding Practice</p>
            <h1>Problems</h1>
            <p className="problemsSubtext">
              Practice coding questions by category and difficulty level. Solve,
              run, and submit your solutions in a LeetCode-style environment.
            </p>
          </div>
        </div>

        <form className="problemsFilterBar" onSubmit={handleSearch}>
          <input
            type="text"
            name="search"
            placeholder="Search problem title..."
            value={filters.search}
            onChange={handleChange}
          />

          <select
            name="category"
            value={filters.category}
            onChange={handleChange}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            name="difficulty"
            value={filters.difficulty}
            onChange={handleChange}
          >
            <option value="">All Difficulty</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          <button type="submit">Search</button>
        </form>

        {loading ? (
          <div className="problemsEmptyState">Loading problems...</div>
        ) : problems.length === 0 ? (
          <div className="problemsEmptyState">No problems found.</div>
        ) : (
          <div className="problemsGrid">
            {problems.map((problem) => (
              <div className="problemCard" key={problem.id}>
                <div className="problemCardTop">
                  <h3>{problem.title}</h3>
                  <span
                    className={`difficultyBadge ${getDifficultyClass(
                      problem.difficulty
                    )}`}
                  >
                    {problem.difficulty || "Easy"}
                  </span>
                </div>

                <p className="problemCategory">
                  {problem.category_name || "General"}
                </p>

                <p className="problemDescription">
                  {problem.description
                    ? problem.description.length > 90
                      ? `${problem.description.slice(0, 90)}...`
                      : problem.description
                    : "No short description"}
                </p>

                <div className="problemStatsRow">
                  <span>Acceptance: {problem.acceptance_rate || "0.0"}%</span>
                  <span>
                    {problem.accepted_submissions || 0}/
                    {problem.total_submissions || 0}
                  </span>
                </div>

                <div className="problemCardFooter">
                  <Link
                    to={`/student/problems/${problem.id}`}
                    className="solveBtn"
                  >
                    Solve
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}