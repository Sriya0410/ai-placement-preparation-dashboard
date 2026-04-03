const pool = require("../config/db");

const getQuestions = async (req, res) => {
  try {
    const { category, difficulty, status } = req.query;

    const where = [];
    const params = [];

    if (typeof status !== "undefined" && status !== "") {
      where.push("status = ?");
      params.push(status);
    }

    if (category) {
      where.push("category = ?");
      params.push(category);
    }

    if (difficulty) {
      where.push("difficulty = ?");
      params.push(difficulty);
    }

    const sql = `SELECT * FROM interview_questions ${
      where.length ? `WHERE ${where.join(" AND ")}` : ""
    } ORDER BY id DESC`;

    const [rows] = await pool.query(sql, params);

    return res.json({
      ok: true,
      data: rows,
    });
  } catch (error) {
    console.error("getQuestions error:", error);
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch interview questions",
    });
  }
};

const createQuestion = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      category,
      difficulty,
      question_text,
      expected_points,
      sample_answer,
      status = "ACTIVE",
    } = req.body;

    if (!category || !difficulty || !question_text) {
      return res.status(400).json({
        ok: false,
        message: "Category, difficulty, and question text are required",
      });
    }

    const [result] = await pool.query(
      `INSERT INTO interview_questions
      (category, difficulty, question_text, expected_points, sample_answer, status, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        category,
        difficulty,
        question_text,
        expected_points || null,
        sample_answer || null,
        status,
        userId || null,
      ]
    );

    return res.json({
      ok: true,
      message: "Question created",
      data: { id: result.insertId },
    });
  } catch (error) {
    console.error("createQuestion error:", error);
    return res.status(500).json({
      ok: false,
      message: "Failed to create question",
    });
  }
};

const updateQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      category,
      difficulty,
      question_text,
      expected_points,
      sample_answer,
      status,
    } = req.body;

    await pool.query(
      `UPDATE interview_questions
       SET category = ?, difficulty = ?, question_text = ?, expected_points = ?, sample_answer = ?, status = ?
       WHERE id = ?`,
      [
        category,
        difficulty,
        question_text,
        expected_points || null,
        sample_answer || null,
        status,
        id,
      ]
    );

    return res.json({
      ok: true,
      message: "Question updated",
    });
  } catch (error) {
    console.error("updateQuestion error:", error);
    return res.status(500).json({
      ok: false,
      message: "Failed to update question",
    });
  }
};

const deleteQuestion = async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query(`DELETE FROM interview_questions WHERE id = ?`, [id]);

    return res.json({
      ok: true,
      message: "Question deleted",
    });
  } catch (error) {
    console.error("deleteQuestion error:", error);
    return res.status(500).json({
      ok: false,
      message: "Failed to delete question",
    });
  }
};

module.exports = {
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
};