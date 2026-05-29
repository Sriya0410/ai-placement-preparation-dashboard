const pool = require("../config/db");
const { scoreCommunicationAttempt } = require("../utils/communicationScorer");

const DEFAULT_DURATION_SECONDS = 120;

const safeDuration = (value) => {
  const duration = Number(value || DEFAULT_DURATION_SECONDS);

  if (Number.isNaN(duration)) return DEFAULT_DURATION_SECONDS;
  if (duration < 30) return 30;
  if (duration > 600) return 600;

  return Math.round(duration);
};

const getUserIdFromRequest = (req) => {
  return req.user?.id || req.user?.userId || req.user?.user_id;
};

const submitCommunicationAttempt = async (req, res) => {
  try {
    const userId = getUserIdFromRequest(req);

    const {
      topic,
      transcript,
      duration_seconds = DEFAULT_DURATION_SECONDS,
    } = req.body;

    const cleanTopic = String(topic || "").trim();
    const cleanTranscript = String(transcript || "").trim();
    const finalDuration = safeDuration(duration_seconds);

    if (!userId) {
      return res.status(401).json({
        ok: false,
        success: false,
        message: "Invalid user token",
      });
    }

    if (!cleanTopic || !cleanTranscript) {
      return res.status(400).json({
        ok: false,
        success: false,
        message: "Topic and transcript are required",
      });
    }

    if (cleanTranscript.split(/\s+/).filter(Boolean).length < 20) {
      return res.status(400).json({
        ok: false,
        success: false,
        message: "Please write at least 20 words for better analysis",
      });
    }

    const scores = scoreCommunicationAttempt({
      transcript: cleanTranscript,
      duration_seconds: finalDuration,
    });

    const [result] = await pool.query(
      `
      INSERT INTO communication_attempts
      (
        user_id,
        topic,
        transcript,
        confidence_score,
        clarity_score,
        grammar_score,
        fluency_score,
        vocabulary_score,
        overall_score,
        feedback,
        strengths,
        improvements,
        duration_seconds
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        userId,
        cleanTopic,
        cleanTranscript,
        scores.confidence_score,
        scores.clarity_score,
        scores.grammar_score,
        scores.fluency_score,
        scores.vocabulary_score,
        scores.overall_score,
        scores.feedback,
        scores.strengths,
        scores.improvements,
        finalDuration,
      ]
    );

    return res.status(201).json({
      ok: true,
      success: true,
      message: "Communication attempt saved successfully",
      data: {
        id: result.insertId,
        user_id: userId,
        topic: cleanTopic,
        transcript: cleanTranscript,
        duration_seconds: finalDuration,
        ...scores,
      },
    });
  } catch (error) {
    console.error("submitCommunicationAttempt error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to save communication attempt",
      error: error.message,
    });
  }
};

const getMyCommunicationAttempts = async (req, res) => {
  try {
    const userId = getUserIdFromRequest(req);

    if (!userId) {
      return res.status(401).json({
        ok: false,
        success: false,
        message: "Invalid user token",
      });
    }

    const [rows] = await pool.query(
      `
      SELECT
        id,
        user_id,
        topic,
        transcript,
        confidence_score,
        clarity_score,
        grammar_score,
        fluency_score,
        vocabulary_score,
        overall_score,
        feedback,
        strengths,
        improvements,
        duration_seconds,
        attempt_date
      FROM communication_attempts
      WHERE user_id = ?
      ORDER BY attempt_date DESC, id DESC
      `,
      [userId]
    );

    return res.status(200).json({
      ok: true,
      success: true,
      data: rows || [],
    });
  } catch (error) {
    console.error("getMyCommunicationAttempts error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to fetch communication attempts",
      error: error.message,
    });
  }
};

const getCommunicationSummary = async (req, res) => {
  try {
    const userId = getUserIdFromRequest(req);

    if (!userId) {
      return res.status(401).json({
        ok: false,
        success: false,
        message: "Invalid user token",
      });
    }

    const [[summary]] = await pool.query(
      `
      SELECT
        COUNT(*) AS total_attempts,
        ROUND(COALESCE(AVG(overall_score), 0), 2) AS avg_overall_score,
        ROUND(COALESCE(MAX(overall_score), 0), 2) AS best_score,
        ROUND(COALESCE(AVG(confidence_score), 0), 2) AS avg_confidence,
        ROUND(COALESCE(AVG(clarity_score), 0), 2) AS avg_clarity,
        ROUND(COALESCE(AVG(grammar_score), 0), 2) AS avg_grammar,
        ROUND(COALESCE(AVG(fluency_score), 0), 2) AS avg_fluency,
        ROUND(COALESCE(AVG(vocabulary_score), 0), 2) AS avg_vocabulary,
        ROUND(COALESCE(AVG(duration_seconds), 0), 2) AS avg_duration_seconds
      FROM communication_attempts
      WHERE user_id = ?
      `,
      [userId]
    );

    return res.status(200).json({
      ok: true,
      success: true,
      data: summary || {
        total_attempts: 0,
        avg_overall_score: 0,
        best_score: 0,
        avg_confidence: 0,
        avg_clarity: 0,
        avg_grammar: 0,
        avg_fluency: 0,
        avg_vocabulary: 0,
        avg_duration_seconds: 0,
      },
    });
  } catch (error) {
    console.error("getCommunicationSummary error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to fetch communication summary",
      error: error.message,
    });
  }
};

const getAdminCommunicationResults = async (req, res) => {
  try {
    const role = req.user?.role;

    if (role !== "ADMIN" && role !== "admin") {
      return res.status(403).json({
        ok: false,
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    const [rows] = await pool.query(
      `
      SELECT
        c.id,
        c.user_id,
        c.topic,
        c.transcript,
        c.confidence_score,
        c.clarity_score,
        c.grammar_score,
        c.fluency_score,
        c.vocabulary_score,
        c.overall_score,
        c.feedback,
        c.strengths,
        c.improvements,
        c.duration_seconds,
        c.attempt_date,
        u.name,
        u.email,
        u.branch,
        u.college
      FROM communication_attempts c
      JOIN users u ON u.id = c.user_id
      ORDER BY c.attempt_date DESC, c.id DESC
      `
    );

    return res.status(200).json({
      ok: true,
      success: true,
      data: rows || [],
    });
  } catch (error) {
    console.error("getAdminCommunicationResults error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to fetch admin communication results",
      error: error.message,
    });
  }
};

module.exports = {
  submitCommunicationAttempt,
  getMyCommunicationAttempts,
  getCommunicationSummary,
  getAdminCommunicationResults,
};