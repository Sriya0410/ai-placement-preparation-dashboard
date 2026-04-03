import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  getAdminProblemById,
  getAdminProblemTestCases,
  saveAdminProblemTestCases,
} from "../services/adminProblemService";
import "../styles/admin-problem-create.css";

export default function AdminProblemTestCases() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [problem, setProblem] = useState(null);
  const [testCases, setTestCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadPageData = useCallback(async () => {
    try {
      setLoading(true);

      const [problemRes, testRes] = await Promise.all([
        getAdminProblemById(id),
        getAdminProblemTestCases(id),
      ]);

      if (problemRes?.success) {
        setProblem(problemRes.data || null);
      } else {
        setProblem(null);
      }

      if (
        testRes?.success &&
        Array.isArray(testRes.data) &&
        testRes.data.length
      ) {
        setTestCases(
          testRes.data.map((item) => ({
            id: item.id,
            stdin: item.stdin || item.input_data || "",
            expected_output: item.expected_output || "",
            is_sample: Number(item.is_sample) === 1,
            is_hidden: Number(item.is_hidden) === 1,
          }))
        );
      } else {
        setTestCases([
          {
            stdin: "",
            expected_output: "",
            is_sample: true,
            is_hidden: false,
          },
        ]);
      }
    } catch (error) {
      console.error("Load test cases error:", error);
      alert("Failed to load test cases");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPageData();
  }, [loadPageData]);

  const handleTestCaseChange = (index, field, value) => {
    setTestCases((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const addTestCase = () => {
    setTestCases((prev) => [
      ...prev,
      {
        stdin: "",
        expected_output: "",
        is_sample: false,
        is_hidden: false,
      },
    ]);
  };

  const removeTestCase = (index) => {
    setTestCases((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const cleaned = testCases
      .filter((item) => item.stdin.trim() && item.expected_output.trim())
      .map((item) => ({
        stdin: item.stdin.trim(),
        expected_output: item.expected_output.trim(),
        is_sample: item.is_sample ? 1 : 0,
        is_hidden: item.is_hidden ? 1 : 0,
      }));

    if (!cleaned.length) {
      alert("Please add at least one valid test case");
      return;
    }

    try {
      setSaving(true);

      const res = await saveAdminProblemTestCases(id, {
        test_cases: cleaned,
      });

      if (res?.success) {
        alert("Test cases saved successfully");
        navigate("/admin/problems");
      } else {
        alert(res?.message || "Failed to save test cases");
      }
    } catch (error) {
      console.error("Save test cases error:", error);
      alert(error?.response?.data?.message || "Failed to save test cases");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="adminProblemCreatePage">
        <div className="createCard">Loading test cases...</div>
      </div>
    );
  }

  return (
    <div className="adminProblemCreatePage">
      <div className="createHeader">
        <div className="headerRow">
          <button
            type="button"
            className="backBtn"
            onClick={() => navigate("/admin/problems")}
          >
            ← Back
          </button>

          <div>
            <p className="adminEyebrow">Admin Panel</p>
            <h1>Problem Test Cases</h1>
            <p>{problem?.title || "Manage test cases"}</p>
          </div>
        </div>
      </div>

      <form className="createProblemForm" onSubmit={handleSubmit}>
        <div className="createCard">
          <div className="testCaseHeader">
            <h2>Test Cases</h2>
            <button type="button" onClick={addTestCase}>
              + Add Test Case
            </button>
          </div>

          {testCases.map((item, index) => (
            <div className="testCaseBox" key={item.id || index}>
              <label>
                <span>Input</span>
                <textarea
                  value={item.stdin}
                  onChange={(e) =>
                    handleTestCaseChange(index, "stdin", e.target.value)
                  }
                />
              </label>

              <label>
                <span>Expected Output</span>
                <textarea
                  value={item.expected_output}
                  onChange={(e) =>
                    handleTestCaseChange(index, "expected_output", e.target.value)
                  }
                />
              </label>

              <label className="checkboxRow">
                <input
                  type="checkbox"
                  checked={Boolean(item.is_sample)}
                  onChange={(e) =>
                    handleTestCaseChange(index, "is_sample", e.target.checked)
                  }
                />
                <span>Sample Test Case</span>
              </label>

              <label className="checkboxRow">
                <input
                  type="checkbox"
                  checked={Boolean(item.is_hidden)}
                  onChange={(e) =>
                    handleTestCaseChange(index, "is_hidden", e.target.checked)
                  }
                />
                <span>Hidden Test Case</span>
              </label>

              {testCases.length > 1 ? (
                <button
                  type="button"
                  className="removeTestCaseBtn"
                  onClick={() => removeTestCase(index)}
                >
                  Remove
                </button>
              ) : null}
            </div>
          ))}
        </div>

        <div className="createActions">
          <button type="button" className="secondaryBtn" onClick={() => navigate("/admin/problems")}>
            Cancel
          </button>
          <button type="submit" className="primaryBtn" disabled={saving}>
            {saving ? "Saving..." : "Save Test Cases"}
          </button>
        </div>
      </form>
    </div>
  );
}