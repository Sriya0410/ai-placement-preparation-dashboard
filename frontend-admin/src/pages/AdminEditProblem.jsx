import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  getAdminProblemById,
  getAdminProblemCategories,
  updateAdminProblem,
  getAdminProblemStarterCodes,
  saveAdminProblemStarterCodes,
} from "../services/adminProblemService";
import "../styles/admin-problem-create.css";

export default function AdminEditProblem() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    loadPageData();
  }, [id]);

  const makeSlug = (value) =>
    String(value || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");

  const loadPageData = async () => {
    try {
      setLoading(true);

      const [catRes, problemRes, starterRes] = await Promise.all([
        getAdminProblemCategories(),
        getAdminProblemById(id),
        getAdminProblemStarterCodes(id),
      ]);

      if (catRes?.success) {
        setCategories(catRes.data || []);
      }

      if (problemRes?.success && problemRes.data) {
        const p = problemRes.data;
        setForm({
          category_id: p.category_id || "",
          title: p.title || "",
          slug: p.slug || "",
          difficulty: p.difficulty || "Easy",
          description: p.description || "",
          constraints_text: p.constraints_text || "",
          input_format: p.input_format || "",
          output_format: p.output_format || "",
          sample_input: p.sample_input || "",
          sample_output: p.sample_output || "",
          explanation: p.explanation || "",
        });
      }

      if (starterRes?.success && Array.isArray(starterRes.data)) {
        const map = {
          python: "",
          c: "",
          cpp: "",
          java: "",
        };

        starterRes.data.forEach((item) => {
          const lang = String(item.language || "").toLowerCase();
          if (map[lang] !== undefined) {
            map[lang] = item.starter_code || "";
          }
        });

        setStarterCodes([
          { language: "python", starter_code: map.python },
          { language: "c", starter_code: map.c },
          { language: "cpp", starter_code: map.cpp },
          { language: "java", starter_code: map.java },
        ]);
      }
    } catch (error) {
      console.error("Load edit problem error:", error);
      alert("Failed to load problem");
    } finally {
      setLoading(false);
    }
  };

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

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const updateRes = await updateAdminProblem(id, {
        ...form,
        category_id: Number(form.category_id),
        slug: makeSlug(form.slug),
      });

      if (!updateRes?.success) {
        alert(updateRes?.message || "Failed to update problem");
        return;
      }

      const starterRes = await saveAdminProblemStarterCodes(id, {
        starter_codes: starterCodes.map((item) => ({
          language: item.language,
          starter_code: item.starter_code || "",
        })),
      });

      if (!starterRes?.success) {
        alert(starterRes?.message || "Failed to save starter codes");
        return;
      }

      alert("Problem updated successfully");
      navigate("/admin/problems");
    } catch (error) {
      console.error("Update problem error:", error);
      alert(error?.response?.data?.message || "Failed to update problem");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="adminProblemCreatePage">
        <div className="createCard">Loading problem...</div>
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
            <h1>Edit Problem</h1>
            <p>Update problem details and starter codes.</p>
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

        <div className="createActions">
          <button type="button" className="secondaryBtn" onClick={() => navigate("/admin/problems")}>
            Cancel
          </button>
          <button type="submit" className="primaryBtn" disabled={saving}>
            {saving ? "Saving..." : "Update Problem"}
          </button>
        </div>
      </form>
    </div>
  );
}