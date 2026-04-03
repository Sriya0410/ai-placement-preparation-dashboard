const pool = require("../config/db");
const { scoreCommunicationAttempt } = require("../utils/communicationScorer");

const submitCommunicationAttempt = async (req, res) => {
  try {
    const userId = req.user.id;
    const { topic, transcript, duration_seconds = 0 } = req.body;

    if (!userId) {
      return res.status(401).json({
        ok: false,
        message: "Invalid user token",
      });
    }

    if (!topic || !transcript) {
      return res.status(400).json({
        ok: false,
        message: "Topic and transcript are required",
      });
    }

    const scores = scoreCommunicationAttempt({ transcript, duration_seconds });

    const [result] = await pool.query(
      `INSERT INTO communication_attempts
      (user_id, topic, transcript, confidence_score, clarity_score, grammar_score, fluency_score, vocabulary_score, overall_score, feedback, strengths, improvements, duration_seconds)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        topic,
        transcript,
        scores.confidence_score,
        scores.clarity_score,
        scores.grammar_score,
        scores.fluency_score,
        scores.vocabulary_score,
        scores.overall_score,
        scores.feedback,
        scores.strengths,
        scores.improvements,
        duration_seconds,
      ]
    );

    return res.json({
      ok: true,
      message: "Communication attempt saved",
      data: {
        id: result.insertId,
        ...scores,
      },
    });
  } catch (error) {
    console.error("submitCommunicationAttempt error:", error);
    return res.status(500).json({
      ok: false,
      message: "Failed to save communication attempt",
    });
  }
};

const getMyCommunicationAttempts = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.query(
      `SELECT * FROM communication_attempts WHERE user_id = ? ORDER BY id DESC`,
      [userId]
    );

    return res.json({
      ok: true,
      data: rows,
    });
  } catch (error) {
    console.error("getMyCommunicationAttempts error:", error);
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch communication attempts",
    });
  }
};

const getCommunicationSummary = async (req, res) => {
  try {
    const userId = req.user.id;

    const [[summary]] = await pool.query(
      `SELECT
        COUNT(*) AS total_attempts,
        ROUND(AVG(overall_score), 2) AS avg_overall_score,
        ROUND(MAX(overall_score), 2) AS best_score,
        ROUND(AVG(confidence_score), 2) AS avg_confidence,
        ROUND(AVG(clarity_score), 2) AS avg_clarity,
        ROUND(AVG(grammar_score), 2) AS avg_grammar,
        ROUND(AVG(fluency_score), 2) AS avg_fluency,
        ROUND(AVG(vocabulary_score), 2) AS avg_vocabulary
      FROM communication_attempts
      WHERE user_id = ?`,
      [userId]
    );

    return res.json({
      ok: true,
      data: summary || {},
    });
  } catch (error) {
    console.error("getCommunicationSummary error:", error);
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch communication summary",
    });
  }
};

const getAdminCommunicationResults = async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.*, u.name, u.email
       FROM communication_attempts c
       JOIN users u ON u.id = c.user_id
       ORDER BY c.id DESC`
    );

    return res.json({
      ok: true,
      data: rows,
    });
  } catch (error) {
    console.error("getAdminCommunicationResults error:", error);
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch admin communication results",
    });
  }
};

module.exports = {
  submitCommunicationAttempt,
  getMyCommunicationAttempts,
  getCommunicationSummary,
  getAdminCommunicationResults,
};