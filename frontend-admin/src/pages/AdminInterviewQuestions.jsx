import React, { useEffect, useState } from "react";
import API from "../services/api";
import "../styles/admin-interview-questions.css";

const initialForm = {
  category: "HR",
  difficulty: "MEDIUM",
  question_text: "",
  expected_points: "",
  sample_answer: "",
  status: "ACTIVE",
};

export default function AdminInterviewQuestions() {
  const [form, setForm] = useState(initialForm);
  const [questions, setQuestions] = useState([]);
  const [editingId, setEditingId] = useState(null);

  const loadQuestions = async () => {
    try {
      const res = await API.get("/interview-questions");
      setQuestions(res.data?.data || []);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingId) {
        await API.put(`/interview-questions/${editingId}`, form);
      } else {
        await API.post("/interview-questions", form);
      }

      setForm(initialForm);
      setEditingId(null);
      await loadQuestions();
    } catch (error) {
      console.error(error);
      alert(error?.response?.data?.message || "Failed to save question");
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);

    setForm({
      category: item.category,
      difficulty: item.difficulty,
      question_text: item.question_text,
      expected_points: item.expected_points || "",
      sample_answer: item.sample_answer || "",
      status: item.status,
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this question?")) return;

    try {
      await API.delete(`/interview-questions/${id}`);
      await loadQuestions();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="adminInterviewQuestionsPage">
      <div className="adminHero glass">
        <div>
          <p className="heroEyebrow">Admin • Interview Questions</p>
          <h1>Manage Mock Interview Question Bank</h1>
          <p>
            Add, update, and organize HR, technical, behavioral, situational,
            and communication interview questions.
          </p>
        </div>
      </div>

      <div className="adminQuestionFormSection glass panel">
        <div className="sectionTitleRow">
          <div>
            <h2>{editingId ? "Edit Question" : "Add New Question"}</h2>
            <p>
              Create interview questions with expected points and sample answers
              for student interview preparation.
            </p>
          </div>

          {editingId ? (
            <span className="editModeBadge">Editing Mode</span>
          ) : (
            <span className="editModeBadge create">New Question</span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="adminQuestionForm">
          <div className="formGrid three">
            <label>
              Category
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
              >
                <option value="HR">HR</option>
                <option value="TECHNICAL">TECHNICAL</option>
                <option value="BEHAVIORAL">BEHAVIORAL</option>
                <option value="SITUATIONAL">SITUATIONAL</option>
                <option value="COMMUNICATION">COMMUNICATION</option>
              </select>
            </label>

            <label>
              Difficulty
              <select
                name="difficulty"
                value={form.difficulty}
                onChange={handleChange}
              >
                <option value="EASY">EASY</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HARD">HARD</option>
              </select>
            </label>

            <label>
              Status
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </label>
          </div>

          <label>
            Question
            <textarea
              name="question_text"
              rows="4"
              value={form.question_text}
              onChange={handleChange}
              placeholder="Enter interview question..."
              required
            />
          </label>

          <div className="formGrid two">
            <label>
              Expected Points
              <textarea
                name="expected_points"
                rows="4"
                value={form.expected_points}
                onChange={handleChange}
                placeholder="Enter important points expected from student..."
              />
            </label>

            <label>
              Sample Answer
              <textarea
                name="sample_answer"
                rows="4"
                value={form.sample_answer}
                onChange={handleChange}
                placeholder="Enter sample answer for reference..."
              />
            </label>
          </div>

          <div className="btnRow">
            <button type="submit" className="primaryBtn">
              {editingId ? "Update Question" : "Create Question"}
            </button>

            {editingId ? (
              <button
                type="button"
                className="secondaryBtn"
                onClick={() => {
                  setEditingId(null);
                  setForm(initialForm);
                }}
              >
                Cancel Edit
              </button>
            ) : null}
          </div>
        </form>
      </div>

      <div className="adminQuestionsSection glass panel">
        <div className="sectionTitleRow">
          <div>
            <h2>All Questions</h2>
            <p>
              Total questions: <strong>{questions.length}</strong>
            </p>
          </div>
        </div>

        {questions.length ? (
          <div className="questionListAdmin fivePerRow">
            {questions.map((item) => (
              <div key={item.id} className="adminQuestionCard">
                <div className="badgeRow">
                  <span>{item.category}</span>
                  <span>{item.difficulty}</span>
                  <span>{item.status}</span>
                </div>

                <h3>{item.question_text}</h3>

                <p>{item.expected_points || "No expected points added."}</p>

                <div className="btnRow">
                  <button
                    type="button"
                    className="secondaryBtn"
                    onClick={() => handleEdit(item)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className="dangerBtn"
                    onClick={() => handleDelete(item.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="emptyCard">No questions added yet.</div>
        )}
      </div>
    </div>
  );
}