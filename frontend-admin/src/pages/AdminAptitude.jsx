import React, { useEffect, useMemo, useState } from "react";
import {
  createAdminAptitudeQuestion,
  deleteAdminAptitudeQuestion,
  getAdminAptitudeQuestions,
  toggleAdminAptitudeQuestion,
  updateAdminAptitudeQuestion,
} from "../services/adminAptitudeService";
import "../styles/admin-aptitude.css";

const initialForm = {
  section: "QUANT",
  difficulty: "MEDIUM",
  question: "",
  option_a: "",
  option_b: "",
  option_c: "",
  option_d: "",
  correct_option: "A",
  explanation: "",
  marks: 1,
  is_active: 1,
  company: "GENERAL",
};

export default function AdminAptitude() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [filters, setFilters] = useState({
    section: "",
    difficulty: "",
    search: "",
  });
  const [form, setForm] = useState(initialForm);

  const isEdit = useMemo(() => !!editingId, [editingId]);

  const loadQuestions = async () => {
    try {
      setLoading(true);
      const data = await getAdminAptitudeQuestions(filters);
      setQuestions(data.questions || []);
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to fetch questions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  const handleFilterChange = (e) => {
    setFilters((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const applyFilters = async () => {
    await loadQuestions();
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]:
        type === "checkbox"
          ? checked ? 1 : 0
          : name === "marks"
          ? Number(value)
          : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      if (isEdit) {
        await updateAdminAptitudeQuestion(editingId, form);
        alert("Question updated successfully");
      } else {
        await createAdminAptitudeQuestion(form);
        alert("Question created successfully");
      }

      resetForm();
      await loadQuestions();
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to save question");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      section: item.section,
      difficulty: item.difficulty || "MEDIUM",
      question: item.question || "",
      option_a: item.option_a || "",
      option_b: item.option_b || "",
      option_c: item.option_c || "",
      option_d: item.option_d || "",
      correct_option: item.correct_option || "A",
      explanation: item.explanation || "",
      marks: item.marks || 1,
      is_active: item.is_active ? 1 : 0,
      company: item.company || "GENERAL",
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    const ok = window.confirm("Delete this question?");
    if (!ok) return;

    try {
      await deleteAdminAptitudeQuestion(id);
      alert("Question deleted successfully");
      await loadQuestions();
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to delete question");
    }
  };

  const handleToggle = async (id) => {
    try {
      await toggleAdminAptitudeQuestion(id);
      await loadQuestions();
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to update status");
    }
  };

  return (
    <div className="adminAptitudePage">
      <div className="adminAptitudeHeader">
        <h1>Admin Aptitude Management</h1>
        <p>Create, edit, filter, and manage aptitude questions.</p>
      </div>

      <div className="adminAptitudeGrid">
        <section className="adminAptitudeCard">
          <h2>{isEdit ? "Edit Question" : "Add New Question"}</h2>

          <form onSubmit={handleSubmit} className="adminAptitudeForm">
            <div className="adminAptitudeRow">
              <select name="section" value={form.section} onChange={handleChange}>
                <option value="QUANT">QUANT</option>
                <option value="LOGICAL">LOGICAL</option>
                <option value="VERBAL">VERBAL</option>
              </select>

              <select name="difficulty" value={form.difficulty} onChange={handleChange}>
                <option value="EASY">EASY</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HARD">HARD</option>
              </select>

              <input
                type="number"
                name="marks"
                min="1"
                value={form.marks}
                onChange={handleChange}
                placeholder="Marks"
              />
            </div>

            <textarea
              name="question"
              value={form.question}
              onChange={handleChange}
              placeholder="Enter question"
              rows="4"
              required
            />

            <div className="adminAptitudeRow twoCol">
              <input
                type="text"
                name="option_a"
                value={form.option_a}
                onChange={handleChange}
                placeholder="Option A"
                required
              />
              <input
                type="text"
                name="option_b"
                value={form.option_b}
                onChange={handleChange}
                placeholder="Option B"
                required
              />
            </div>

            <div className="adminAptitudeRow twoCol">
              <input
                type="text"
                name="option_c"
                value={form.option_c}
                onChange={handleChange}
                placeholder="Option C"
                required
              />
              <input
                type="text"
                name="option_d"
                value={form.option_d}
                onChange={handleChange}
                placeholder="Option D"
                required
              />
            </div>

            <div className="adminAptitudeRow twoCol">
              <select
                name="correct_option"
                value={form.correct_option}
                onChange={handleChange}
              >
                <option value="A">Correct: A</option>
                <option value="B">Correct: B</option>
                <option value="C">Correct: C</option>
                <option value="D">Correct: D</option>
              </select>

              <input
                type="text"
                name="company"
                value={form.company}
                onChange={handleChange}
                placeholder="Company"
              />
            </div>

            <textarea
              name="explanation"
              value={form.explanation}
              onChange={handleChange}
              placeholder="Explanation (optional)"
              rows="3"
            />

            <label className="adminAptitudeCheckbox">
              <input
                type="checkbox"
                checked={!!form.is_active}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    is_active: e.target.checked ? 1 : 0,
                  }))
                }
              />
              Active
            </label>

            <div className="adminAptitudeActions">
              <button type="submit" disabled={saving}>
                {saving ? "Saving..." : isEdit ? "Update Question" : "Add Question"}
              </button>

              {isEdit && (
                <button type="button" className="secondary" onClick={resetForm}>
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="adminAptitudeCard">
          <h2>Filters</h2>

          <div className="adminAptitudeFilters">
            <select
              name="section"
              value={filters.section}
              onChange={handleFilterChange}
            >
              <option value="">All Sections</option>
              <option value="QUANT">QUANT</option>
              <option value="LOGICAL">LOGICAL</option>
              <option value="VERBAL">VERBAL</option>
            </select>

            <select
              name="difficulty"
              value={filters.difficulty}
              onChange={handleFilterChange}
            >
              <option value="">All Difficulties</option>
              <option value="EASY">EASY</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HARD">HARD</option>
            </select>

            <input
              type="text"
              name="search"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder="Search question"
            />

            <button type="button" onClick={applyFilters}>
              Apply Filters
            </button>
          </div>
        </section>
      </div>

      <section className="adminAptitudeCard tableCard">
        <h2>All Questions</h2>

        {loading ? (
          <p>Loading questions...</p>
        ) : !questions.length ? (
          <p>No questions found.</p>
        ) : (
          <div className="adminAptitudeGridCards">
            {questions.map((item) => (
              <div key={item.id} className="adminAptitudeCardItem">
                <div className="adminCardTop">
                  <span className={`adminTag section ${item.section.toLowerCase()}`}>
                    {item.section}
                  </span>
                  <span className={`adminTag difficulty ${item.difficulty.toLowerCase()}`}>
                    {item.difficulty}
                  </span>
                </div>

                <p className="adminQuestionText">{item.question}</p>

                <div className="adminOptions">
                  <span className={item.correct_option === "A" ? "correctOption" : ""}>
                    A: {item.option_a}
                  </span>
                  <span className={item.correct_option === "B" ? "correctOption" : ""}>
                    B: {item.option_b}
                  </span>
                  <span className={item.correct_option === "C" ? "correctOption" : ""}>
                    C: {item.option_c}
                  </span>
                  <span className={item.correct_option === "D" ? "correctOption" : ""}>
                    D: {item.option_d}
                  </span>
                </div>

                <div className="adminCardMeta">
                  <span>Marks: {item.marks}</span>
                  <span>Company: {item.company || "GENERAL"}</span>
                </div>

                <div className="adminCardBottom">
                  <span className={item.is_active ? "status active" : "status inactive"}>
                    {item.is_active ? "Active" : "Inactive"}
                  </span>
                  <span>Correct: {item.correct_option}</span>
                </div>

                <div className="adminCardActions">
                  <button type="button" onClick={() => handleEdit(item)}>
                    Edit
                  </button>

                  <button type="button" onClick={() => handleToggle(item.id)}>
                    {item.is_active ? "Disable" : "Enable"}
                  </button>

                  <button
                    type="button"
                    className="danger"
                    onClick={() => handleDelete(item.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}