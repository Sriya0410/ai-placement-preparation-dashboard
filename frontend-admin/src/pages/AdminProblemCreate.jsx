import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  createAdminProblem,
  getAdminProblemCategories,
} from "../services/adminProblemService";
import "../styles/admin-problem-create.css";

export default function AdminProblemCreate() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    category_id: "",
    title: "",
    slug: "",
    difficulty: "Easy",
    description: "",
    constraints_text: "",
    input_format: "",
    output_format: "",
    sample_input: "",
    sample_output: "",
    explanation: "",
  });

  const [starterCodes, setStarterCodes] = useState([
    { language: "python", starter_code: "" },
    { language: "c", starter_code: "" },
    { language: "cpp", starter_code: "" },
    { language: "java", starter_code: "" },
  ]);

  const [testCases, setTestCases] = useState([
    {
      stdin: "",
      expected_output: "",
      is_sample: true,
      is_hidden: false,
    },
  ]);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const res = await getAdminProblemCategories();
      if (res?.success) {
        setCategories(res.data || []);
      } else {
        setCategories([]);
      }
    } catch (error) {
      console.error("Load categories error:", error);
      setCategories([]);
    }
  };

  const makeSlug = (value) =>
    String(value || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => {
      const next = {
        ...prev,
        [name]: value,
      };

      if (name === "title") {
        next.slug = makeSlug(value);
      }

      return next;
    });
  };

  const handleStarterChange = (index, value) => {
    setStarterCodes((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, starter_code: value } : item
      )
    );
  };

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

    if (!form.category_id) {
      alert("Please select category");
      return;
    }

    if (!form.title.trim()) {
      alert("Please enter title");
      return;
    }

    if (!form.slug.trim()) {
      alert("Please enter slug");
      return;
    }

    if (!form.description.trim()) {
      alert("Please enter description");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        title: form.title,
        slug: makeSlug(form.slug),
        description: form.description,
        difficulty: form.difficulty,
        category_id: Number(form.category_id),
        input_format: form.input_format || null,
        output_format: form.output_format || null,
        constraints_text: form.constraints_text || null,
        sample_input: form.sample_input || null,
        sample_output: form.sample_output || null,
        explanation: form.explanation || null,
        starter_codes: starterCodes
          .filter((item) => item.starter_code.trim())
          .map((item) => ({
            language: item.language,
            starter_code: item.starter_code.trim(),
          })),
        test_cases: testCases
          .filter((item) => item.stdin.trim() && item.expected_output.trim())
          .map((item) => ({
            input_data: item.stdin.trim(),
            expected_output: item.expected_output.trim(),
            is_sample: item.is_sample ? 1 : 0,
            is_hidden: item.is_hidden ? 1 : 0,
          })),
      };

      const res = await createAdminProblem(payload);

      if (res?.success) {
        alert(res.message || "Problem created successfully");
        navigate("/admin/problems");
      } else {
        alert(res?.message || "Failed to create problem");
      }
    } catch (error) {
      console.error("Create problem error:", error);
      alert(error?.response?.data?.message || "Failed to create problem");
    } finally {
      setSaving(false);
    }
  };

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
            <h1>Create Problem</h1>
            <p>Add problem details, starter codes, and test cases.</p>
          </div>
        </div>
      </div>

      <form className="createProblemForm" onSubmit={handleSubmit}>
        <div className="createCard">
          <h2>Basic Details</h2>

          <div className="formGrid">
            <label>
              <span>Category</span>
              <select
                name="category_id"
                value={form.category_id}
                onChange={handleChange}
                required
              >
                <option value="">Select category</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Difficulty</span>
              <select
                name="difficulty"
                value={form.difficulty}
                onChange={handleChange}
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </label>

            <label>
              <span>Title</span>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              <span>Slug</span>
              <input
                name="slug"
                value={form.slug}
                onChange={handleChange}
                required
              />
            </label>
          </div>

          <label>
            <span>Description</span>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            <span>Constraints</span>
            <textarea
              name="constraints_text"
              value={form.constraints_text}
              onChange={handleChange}
            />
          </label>

          <label>
            <span>Input Format</span>
            <textarea
              name="input_format"
              value={form.input_format}
              onChange={handleChange}
            />
          </label>

          <label>
            <span>Output Format</span>
            <textarea
              name="output_format"
              value={form.output_format}
              onChange={handleChange}
            />
          </label>

          <label>
            <span>Sample Input</span>
            <textarea
              name="sample_input"
              value={form.sample_input}
              onChange={handleChange}
            />
          </label>

          <label>
            <span>Sample Output</span>
            <textarea
              name="sample_output"
              value={form.sample_output}
              onChange={handleChange}
            />
          </label>

          <label>
            <span>Explanation</span>
            <textarea
              name="explanation"
              value={form.explanation}
              onChange={handleChange}
            />
          </label>
        </div>

        <div className="createCard">
          <h2>Starter Codes</h2>

          {starterCodes.map((item, index) => (
            <label key={item.language}>
              <span>{item.language.toUpperCase()}</span>
              <textarea
                value={item.starter_code}
                onChange={(e) => handleStarterChange(index, e.target.value)}
              />
            </label>
          ))}
        </div>

        <div className="createCard">
          <div className="testCaseHeader">
            <h2>Test Cases</h2>
            <button type="button" onClick={addTestCase}>
              + Add Test Case
            </button>
          </div>

          {testCases.map((item, index) => (
            <div className="testCaseBox" key={index}>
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
            {saving ? "Creating..." : "Create Problem"}
          </button>
        </div>
      </form>
    </div>
  );
}