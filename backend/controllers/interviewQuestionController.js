const pool = require("../config/db");

const ALLOWED_CATEGORIES = [
  "HR",
  "TECHNICAL",
  "BEHAVIORAL",
  "SITUATIONAL",
  "COMMUNICATION",
];

const ALLOWED_DIFFICULTIES = ["EASY", "MEDIUM", "HARD"];
const ALLOWED_STATUS = ["ACTIVE", "INACTIVE"];

const normalizeEnum = (value, allowed, fallback) => {
  const finalValue = String(value || fallback).toUpperCase();
  return allowed.includes(finalValue) ? finalValue : fallback;
};

const getQuestions = async (req, res) => {
  try {
    const { category, difficulty, status } = req.query;

    const where = [];
    const params = [];

    if (status) {
      where.push("status = ?");
      params.push(normalizeEnum(status, ALLOWED_STATUS, "ACTIVE"));
    }

    if (category) {
      where.push("category = ?");
      params.push(normalizeEnum(category, ALLOWED_CATEGORIES, "HR"));
    }

    if (difficulty) {
      where.push("difficulty = ?");
      params.push(normalizeEnum(difficulty, ALLOWED_DIFFICULTIES, "MEDIUM"));
    }

    const sql = `
      SELECT *
      FROM interview_questions
      ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY id DESC
    `;

    const [rows] = await pool.query(sql, params);

    return res.status(200).json({
      ok: true,
      success: true,
      data: rows || [],
    });
  } catch (error) {
    console.error("getQuestions error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to fetch interview questions",
      error: error.message,
    });
  }
};

const createQuestion = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;

    const {
      category,
      difficulty,
      question_text,
      expected_points,
      sample_answer,
      status = "ACTIVE",
    } = req.body;

    const finalCategory = normalizeEnum(category, ALLOWED_CATEGORIES, "HR");
    const finalDifficulty = normalizeEnum(
      difficulty,
      ALLOWED_DIFFICULTIES,
      "MEDIUM"
    );
    const finalStatus = normalizeEnum(status, ALLOWED_STATUS, "ACTIVE");
    const cleanQuestion = String(question_text || "").trim();

    if (!cleanQuestion) {
      return res.status(400).json({
        ok: false,
        success: false,
        message: "Question text is required",
      });
    }

    const [result] = await pool.query(
      `
      INSERT INTO interview_questions
      (category, difficulty, question_text, expected_points, sample_answer, status, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        finalCategory,
        finalDifficulty,
        cleanQuestion,
        expected_points || null,
        sample_answer || null,
        finalStatus,
        userId || null,
      ]
    );

    return res.status(201).json({
      ok: true,
      success: true,
      message: "Question created successfully",
      data: {
        id: result.insertId,
      },
    });
  } catch (error) {
    console.error("createQuestion error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to create question",
      error: error.message,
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

    const cleanQuestion = String(question_text || "").trim();

    if (!id || !cleanQuestion) {
      return res.status(400).json({
        ok: false,
        success: false,
        message: "Question ID and question text are required",
      });
    }

    const finalCategory = normalizeEnum(category, ALLOWED_CATEGORIES, "HR");
    const finalDifficulty = normalizeEnum(
      difficulty,
      ALLOWED_DIFFICULTIES,
      "MEDIUM"
    );
    const finalStatus = normalizeEnum(status, ALLOWED_STATUS, "ACTIVE");

    const [result] = await pool.query(
      `
      UPDATE interview_questions
      SET category = ?,
          difficulty = ?,
          question_text = ?,
          expected_points = ?,
          sample_answer = ?,
          status = ?
      WHERE id = ?
      `,
      [
        finalCategory,
        finalDifficulty,
        cleanQuestion,
        expected_points || null,
        sample_answer || null,
        finalStatus,
        id,
      ]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        ok: false,
        success: false,
        message: "Question not found",
      });
    }

    return res.status(200).json({
      ok: true,
      success: true,
      message: "Question updated successfully",
    });
  } catch (error) {
    console.error("updateQuestion error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to update question",
      error: error.message,
    });
  }
};

const deleteQuestion = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        ok: false,
        success: false,
        message: "Question ID is required",
      });
    }

    const [result] = await pool.query(
      `
      DELETE FROM interview_questions
      WHERE id = ?
      `,
      [id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        ok: false,
        success: false,
        message: "Question not found",
      });
    }

    return res.status(200).json({
      ok: true,
      success: true,
      message: "Question deleted successfully",
    });
  } catch (error) {
    console.error("deleteQuestion error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to delete question",
      error: error.message,
    });
  }
};

module.exports = {
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
};