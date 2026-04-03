import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getProblemById,
  getStarterCodes,
  getProblemTestCases,
} from "../../services/problemService";
import {
  getSubmissions,
  runCode,
  submitCode,
} from "../../services/codeService";
import "../../styles/pages/solve-problem.css";

export default function SolveProblem() {
  const { id } = useParams();

  const [problem, setProblem] = useState(null);
  const [starterCodes, setStarterCodes] = useState([]);
  const [testCases, setTestCases] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [submissionTitle, setSubmissionTitle] = useState("Submission History");
  const [language, setLanguage] = useState("python");
  const [code, setCode] = useState("");
  const [customInput, setCustomInput] = useState("");
  const [runResult, setRunResult] = useState("Run your code to see output here.");
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [id]);

  useEffect(() => {
    if (!starterCodes.length) return;

    const found = starterCodes.find(
      (x) => String(x.language).toLowerCase() === String(language).toLowerCase()
    );

    setCode(found?.starter_code || "");
  }, [language, starterCodes]);

  const loadSubmissionHistory = async () => {
    try {
      const actualUserId = user?.id ? Number(user.id) : null;

      if (!actualUserId) {
        setSubmissions([]);
        setSubmissionTitle("Submission History");
        return;
      }

      const subRes = await getSubmissions(actualUserId, id);

      if (subRes?.success) {
        setSubmissions(subRes.data || []);
        setSubmissionTitle("Your Submission History");
      } else {
        setSubmissions([]);
      }
    } catch (error) {
      console.error("LOAD SUBMISSION HISTORY ERROR:", error);
      setSubmissions([]);
    }
  };

  const loadAll = async () => {
    try {
      setLoading(true);

      const [problemRes, starterRes, testRes] = await Promise.all([
        getProblemById(id),
        getStarterCodes(id),
        getProblemTestCases(id),
      ]);

      if (problemRes?.success) setProblem(problemRes.data);
      if (starterRes?.success) setStarterCodes(starterRes.data || []);
      if (testRes?.success) setTestCases(testRes.data || []);

      await loadSubmissionHistory();
    } catch (error) {
      console.error("LOAD SOLVE PAGE ERROR:", error);
      setRunResult(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to load problem details."
      );
    } finally {
      setLoading(false);
    }
  };

  const formatRunResult = (result) => {
    if (!result) return "No result.";

    if (result.type === "custom") {
      return [
        `Verdict: ${result.verdict}`,
        `Execution Time: ${result.execution_time_ms ?? "-"} ms`,
        `Memory Used: ${result.memory_used_kb ?? "-"} KB`,
        "",
        "Output:",
        result.stdout || "",
        result.stderr ? `\nError:\n${result.stderr}` : "",
      ].join("\n");
    }

    const lines = [`Verdict: ${result.verdict}`, ""];

    (result.results || []).forEach((item, index) => {
      lines.push(`Sample Case ${index + 1}`);
      lines.push(`Verdict: ${item.verdict}`);
      lines.push(`Execution Time: ${item.execution_time_ms ?? "-"} ms`);
      lines.push(`Memory Used: ${item.memory_used_kb ?? "-"} KB`);
      lines.push("Input:");
      lines.push(item.input_data || "");
      lines.push("Expected Output:");
      lines.push(item.expected_output || "");
      lines.push("Your Output:");
      lines.push(item.actual_output || "");
      if (item.stderr) {
        lines.push("Error:");
        lines.push(item.stderr);
      }
      lines.push("");
    });

    return lines.join("\n");
  };

  const handleRun = async () => {
    try {
      if (!code.trim()) {
        setRunResult("Please enter code before running.");
        return;
      }

      setRunning(true);
      setRunResult("Running code...");

      const payload = {
        problemId: Number(id),
        language,
        code,
        customInput: customInput.trim() ? customInput : "",
      };

      const res = await runCode(payload);

      if (res?.success) {
        setRunResult(formatRunResult(res.data));
      } else {
        setRunResult(res?.message || "Run failed.");
      }
    } catch (error) {
      console.error("RUN FRONTEND ERROR:", error);
      setRunResult(
        error?.response?.data?.message ||
          error?.message ||
          "Run failed."
      );
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    try {
      if (!code.trim()) {
        setRunResult("Please enter code before submitting.");
        return;
      }

      if (!user?.id) {
        setRunResult("User not found. Please login again.");
        return;
      }

      setSubmitting(true);
      setRunResult("Submitting code...");

      const res = await submitCode({
        problemId: Number(id),
        userId: Number(user.id),
        language,
        code,
      });

      if (res?.success) {
        const data = res.data || {};
        setRunResult(
          [
            `Verdict: ${data.verdict}`,
            `Passed: ${data.passed_count}/${data.total_count}`,
            `Execution Time: ${data.execution_time_ms ?? "-"} ms`,
            `Memory Used: ${data.memory_used_kb ?? "-"} KB`,
            data.error_message ? `\n${data.error_message}` : "",
          ].join("\n")
        );

        await loadSubmissionHistory();
      } else {
        setRunResult(res?.message || "Submit failed.");
      }
    } catch (error) {
      console.error("SUBMIT FRONTEND ERROR:", error);
      setRunResult(
        error?.response?.data?.message ||
          error?.message ||
          "Submit failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="solveProblemPage">
        <div className="solveCard solveStateCard">Loading...</div>
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="solveProblemPage">
        <div className="solveCard solveStateCard">Problem not found.</div>
      </div>
    );
  }

  return (
    <div className="solveProblemPage">
      <div className="solveTopNav">
        <Link to="/student/problems" className="backBtn">
          ← Back to Problems
        </Link>
      </div>

      <div className="solveGrid">
        <section className="solveCard problemPanel">
          <div className="panelHeader">
            <p className="solveEyebrow">Coding Problem</p>
            <h1>{problem.title}</h1>
          </div>

          <div className="solveMeta">
            <span>{problem.category_name || "General"}</span>
            <span>{problem.difficulty || "Easy"}</span>
          </div>

          <div className="problemStats">
            <span>Time Limit: {problem.time_limit_ms || 2000} ms</span>
            <span>Memory Limit: {problem.memory_limit_kb || 262144} KB</span>
            <span>Acceptance: {problem.acceptance_rate || 0}%</span>
          </div>

          <div className="problemScrollable">
            <div className="sectionBlock">
              <h3>Description</h3>
              <p>{problem.description}</p>
            </div>

            {problem.input_format && (
              <div className="sectionBlock">
                <h3>Input Format</h3>
                <p>{problem.input_format}</p>
              </div>
            )}

            {problem.output_format && (
              <div className="sectionBlock">
                <h3>Output Format</h3>
                <p>{problem.output_format}</p>
              </div>
            )}

            {problem.constraints_text && (
              <div className="sectionBlock">
                <h3>Constraints</h3>
                <pre>{problem.constraints_text}</pre>
              </div>
            )}

            <div className="sectionBlock">
              <h3>Sample Test Cases</h3>
              {(testCases || []).length === 0 ? (
                <div className="testCaseCard">No sample test cases available.</div>
              ) : (
                testCases.map((tc, index) => (
                  <div className="testCaseCard" key={tc.id}>
                    <h4>Sample Case {index + 1}</h4>
                    <p><strong>Input:</strong></p>
                    <pre>{tc.input_data}</pre>
                    <p><strong>Expected Output:</strong></p>
                    <pre>{tc.expected_output}</pre>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        <section className="solveCard editorPanel">
          <div className="editorTopBar">
            <div>
              <p className="solveEyebrow">Editor</p>
              <h2>Write Your Solution</h2>
            </div>

            <select value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="python">Python</option>
              <option value="c">C</option>
              <option value="cpp">C++</option>
              <option value="java">Java</option>
            </select>
          </div>

          <textarea
            className="codeEditor"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Write your solution here..."
          />

          <div className="editorActions">
            <button
              type="button"
              className="runBtn"
              onClick={handleRun}
              disabled={running}
            >
              {running ? "Running..." : "Run Code"}
            </button>

            <button
              type="button"
              className="submitBtn"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit Code"}
            </button>
          </div>

          <div className="bottomConsoleGrid">
            <div className="sectionBlock compactBlock">
              <h3>Custom Input</h3>
              <textarea
                className="customInputBox"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Enter custom input here..."
              />
            </div>

            <div className="sectionBlock compactBlock outputBlock">
              <h3>Output</h3>
              <div className="runResultBox">
                <pre>{runResult}</pre>
              </div>
            </div>
          </div>

          <div className="sectionBlock submissionsBlock">
            <h3>{submissionTitle}</h3>

            <div className="submissionsList">
              {(submissions || []).length === 0 ? (
                <div className="submissionCard">No submissions yet.</div>
              ) : (
                submissions.map((s) => (
                  <div className="submissionCard" key={s.id}>
                    <div className="submissionLeft">
                      <div
                        className={`submissionVerdict verdict-${String(
                          s.verdict || ""
                        )
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {s.verdict}
                      </div>
                      <div className="submissionMeta">
                        <span>#{s.id}</span>
                        <span>{s.language}</span>
                        <span>
                          {s.passed_count}/{s.total_count} Passed
                        </span>
                      </div>
                    </div>

                    <div className="submissionRight">
                      <span className="submissionScore">
                        {s.execution_time_ms ?? "-"} ms
                      </span>
                      <Link
                        className="viewSubmissionBtn"
                        to={`/student/submission/${s.id}`}
                      >
                        View
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}