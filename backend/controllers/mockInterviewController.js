const pool = require("../config/db");
const {
  calculateResponseScore,
  summarizeAttempt,
} = require("../utils/interviewScorer");

const startMockInterview = async (req, res) => {
  try {
    const userId = req.user.id;
    const { mode = "MIXED", title = "Mock Interview", question_count = 5 } = req.body;

    if (!userId) {
      return res.status(401).json({
        ok: false,
        message: "Invalid user token",
      });
    }

    let questionSql = `SELECT * FROM interview_questions WHERE status = 'ACTIVE'`;
    const params = [];

    if (mode === "HR") {
      questionSql += ` AND category IN ('HR', 'BEHAVIORAL', 'COMMUNICATION', 'SITUATIONAL')`;
    } else if (mode === "TECHNICAL") {
      questionSql += ` AND category = 'TECHNICAL'`;
    }

    questionSql += ` ORDER BY RAND() LIMIT ?`;
    params.push(Number(question_count) || 5);

    const [questions] = await pool.query(questionSql, params);

    const [result] = await pool.query(
      `INSERT INTO mock_interview_attempts
      (user_id, title, mode, total_questions, answered_questions, started_at)
      VALUES (?, ?, ?, ?, 0, NOW())`,
      [userId, title, mode, questions.length]
    );

    return res.json({
      ok: true,
      message: "Mock interview started",
      data: {
        attempt_id: result.insertId,
        questions,
      },
    });
  } catch (error) {
    console.error("startMockInterview error:", error);
    return res.status(500).json({
      ok: false,
      message: "Failed to start mock interview",
    });
  }
};

const submitMockInterview = async (req, res) => {
  try {
    const userId = req.user.id;
    const { attempt_id, responses = [] } = req.body;

    if (!attempt_id || !Array.isArray(responses) || responses.length === 0) {
      return res.status(400).json({
        ok: false,
        message: "Attempt ID and responses are required",
      });
    }

    const [[attempt]] = await pool.query(
      `SELECT * FROM mock_interview_attempts WHERE id = ? AND user_id = ?`,
      [attempt_id, userId]
    );

    if (!attempt) {
      return res.status(404).json({
        ok: false,
        message: "Interview attempt not found",
      });
    }

    await pool.query(`DELETE FROM mock_interview_responses WHERE attempt_id = ?`, [attempt_id]);

    const responseScores = [];

    for (const item of responses) {
      const [[question]] = await pool.query(
        `SELECT * FROM interview_questions WHERE id = ?`,
        [item.question_id]
      );

      if (!question) continue;

      const score = calculateResponseScore(question, item.answer_text || "");
      responseScores.push(score);

      const feedback =
        score >= 80
          ? "Strong answer with good depth and relevance"
          : score >= 60
          ? "Decent answer, but add clearer structure and examples"
          : "Answer needs more depth, clarity, and supporting points";

      await pool.query(
        `INSERT INTO mock_interview_responses
        (attempt_id, question_id, answer_text, score, feedback)
        VALUES (?, ?, ?, ?, ?)`,
        [attempt_id, item.question_id, item.answer_text || "", score, feedback]
      );
    }

    const summary = summarizeAttempt(attempt.mode, responseScores);

    await pool.query(
      `UPDATE mock_interview_attempts
       SET answered_questions = ?,
           confidence_score = ?,
           technical_score = ?,
           communication_score = ?,
           problem_solving_score = ?,
           overall_score = ?,
           feedback = ?,
           strengths = ?,
           improvements = ?,
           recommendation = ?,
           completed_at = NOW()
       WHERE id = ?`,
      [
        responses.length,
        summary.confidence_score,
        summary.technical_score,
        summary.communication_score,
        summary.problem_solving_score,
        summary.overall_score,
        summary.feedback,
        summary.strengths,
        summary.improvements,
        summary.recommendation,
        attempt_id,
      ]
    );

    return res.json({
      ok: true,
      message: "Mock interview submitted",
      data: summary,
    });
  } catch (error) {
    console.error("submitMockInterview error:", error);
    return res.status(500).json({
      ok: false,
      message: "Failed to submit mock interview",
    });
  }
};

const getMyMockInterviews = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.query(
      `SELECT * FROM mock_interview_attempts WHERE user_id = ? ORDER BY id DESC`,
      [userId]
    );

    return res.json({
      ok: true,
      data: rows,
    });
  } catch (error) {
    console.error("getMyMockInterviews error:", error);
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch mock interviews",
    });
  }
};

const getMockInterviewDetails = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const [[attempt]] = await pool.query(
      `SELECT * FROM mock_interview_attempts WHERE id = ? AND user_id = ?`,
      [id, userId]
    );

    if (!attempt) {
      return res.status(404).json({
        ok: false,
        message: "Attempt not found",
      });
    }

    const [responses] = await pool.query(
      `SELECT r.*, q.category, q.difficulty, q.question_text
       FROM mock_interview_responses r
       JOIN interview_questions q ON q.id = r.question_id
       WHERE r.attempt_id = ?
       ORDER BY r.id ASC`,
      [id]
    );

    return res.json({
      ok: true,
      data: {
        attempt,
        responses,
      },
    });
  } catch (error) {
    console.error("getMockInterviewDetails error:", error);
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch interview details",
    });
  }
};

const getAdminMockResults = async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT m.*, u.name, u.email
       FROM mock_interview_attempts m
       JOIN users u ON u.id = m.user_id
       ORDER BY m.id DESC`
    );

    return res.json({
      ok: true,
      data: rows,
    });
  } catch (error) {
    console.error("getAdminMockResults error:", error);
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch admin mock interview results",
    });
  }
};

module.exports = {
  startMockInterview,
  submitMockInterview,
  getMyMockInterviews,
  getMockInterviewDetails,
  getAdminMockResults,
};