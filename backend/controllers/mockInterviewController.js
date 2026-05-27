const pool = require("../config/db");
const {
  calculateResponseScore,
  summarizeAttempt,
} = require("../utils/interviewScorer");

const safeNumber = (value, fallback = 0) => {
  const num = Number(value);
  return Number.isNaN(num) ? fallback : num;
};

const normalizeMode = (mode = "MIXED") => {
  const value = String(mode || "MIXED").toUpperCase();
  return ["HR", "TECHNICAL", "MIXED"].includes(value) ? value : "MIXED";
};

const startMockInterview = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;

    const {
      mode = "MIXED",
      title = "Mock Interview",
      question_count = 5,
    } = req.body;

    const finalMode = normalizeMode(mode);
    const finalQuestionCount = Math.max(
      3,
      Math.min(10, safeNumber(question_count, 5))
    );

    if (!userId) {
      return res.status(401).json({
        ok: false,
        success: false,
        message: "Invalid user token",
      });
    }

    let questionSql = `
      SELECT *
      FROM interview_questions
      WHERE status = 'ACTIVE'
    `;

    const params = [];

    if (finalMode === "HR") {
      questionSql += `
        AND category IN ('HR', 'BEHAVIORAL', 'COMMUNICATION', 'SITUATIONAL')
      `;
    }

    if (finalMode === "TECHNICAL") {
      questionSql += `
        AND category = 'TECHNICAL'
      `;
    }

    questionSql += `
      ORDER BY RAND()
      LIMIT ?
    `;

    params.push(finalQuestionCount);

    const [questions] = await pool.query(questionSql, params);

    if (!questions.length) {
      return res.status(404).json({
        ok: false,
        success: false,
        message: "No active interview questions found. Please add questions first.",
      });
    }

    const [result] = await pool.query(
      `
      INSERT INTO mock_interview_attempts
      (user_id, title, mode, total_questions, answered_questions, started_at)
      VALUES (?, ?, ?, ?, 0, NOW())
      `,
      [
        userId,
        String(title || `${finalMode} Mock Interview`).trim(),
        finalMode,
        questions.length,
      ]
    );

    return res.status(201).json({
      ok: true,
      success: true,
      message: "Mock interview started",
      data: {
        attempt_id: result.insertId,
        mode: finalMode,
        title: String(title || `${finalMode} Mock Interview`).trim(),
        total_questions: questions.length,
        questions,
      },
    });
  } catch (error) {
    console.error("startMockInterview error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to start mock interview",
      error: error.message,
    });
  }
};

const submitMockInterview = async (req, res) => {
  const conn = await pool.getConnection();

  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;
    const { attempt_id, responses = [] } = req.body;

    if (!userId) {
      conn.release();
      return res.status(401).json({
        ok: false,
        success: false,
        message: "Invalid user token",
      });
    }

    if (!attempt_id || !Array.isArray(responses) || responses.length === 0) {
      conn.release();
      return res.status(400).json({
        ok: false,
        success: false,
        message: "Attempt ID and responses are required",
      });
    }

    await conn.beginTransaction();

    const [[attempt]] = await conn.query(
      `
      SELECT *
      FROM mock_interview_attempts
      WHERE id = ? AND user_id = ?
      LIMIT 1
      `,
      [attempt_id, userId]
    );

    if (!attempt) {
      await conn.rollback();
      conn.release();

      return res.status(404).json({
        ok: false,
        success: false,
        message: "Interview attempt not found",
      });
    }

    if (attempt.completed_at) {
      await conn.rollback();
      conn.release();

      return res.status(400).json({
        ok: false,
        success: false,
        message: "This interview is already submitted",
      });
    }

    await conn.query(
      `
      DELETE FROM mock_interview_responses
      WHERE attempt_id = ?
      `,
      [attempt_id]
    );

    const responseScores = [];
    let answeredCount = 0;

    for (const item of responses) {
      const questionId = Number(item.question_id);
      const answerText = String(item.answer_text || "").trim();

      if (!questionId) continue;

      const [[question]] = await conn.query(
        `
        SELECT *
        FROM interview_questions
        WHERE id = ?
        LIMIT 1
        `,
        [questionId]
      );

      if (!question) continue;

      const score = calculateResponseScore(question, answerText);

      if (answerText) {
        answeredCount += 1;
        responseScores.push(score);
      } else {
        responseScores.push(0);
      }

      const feedback =
        score >= 80
          ? "Strong answer with good depth and relevance"
          : score >= 60
          ? "Decent answer, but add clearer structure, examples, and keywords"
          : "Answer needs more depth, clarity, structure, and supporting points";

      await conn.query(
        `
        INSERT INTO mock_interview_responses
        (attempt_id, question_id, answer_text, score, feedback)
        VALUES (?, ?, ?, ?, ?)
        `,
        [attempt_id, questionId, answerText, score, feedback]
      );
    }

    if (answeredCount === 0) {
      await conn.rollback();
      conn.release();

      return res.status(400).json({
        ok: false,
        success: false,
        message: "Please answer at least one question before submitting",
      });
    }

    const summary = summarizeAttempt(attempt.mode, responseScores);

    await conn.query(
      `
      UPDATE mock_interview_attempts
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
      WHERE id = ?
      `,
      [
        answeredCount,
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

    await conn.commit();
    conn.release();

    return res.status(200).json({
      ok: true,
      success: true,
      message: "Mock interview submitted successfully",
      data: {
        attempt_id,
        answered_questions: answeredCount,
        ...summary,
      },
    });
  } catch (error) {
    await conn.rollback();
    conn.release();

    console.error("submitMockInterview error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to submit mock interview",
      error: error.message,
    });
  }
};

const getMyMockInterviews = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;

    if (!userId) {
      return res.status(401).json({
        ok: false,
        success: false,
        message: "Invalid user token",
      });
    }

    const [rows] = await pool.query(
      `
      SELECT *
      FROM mock_interview_attempts
      WHERE user_id = ?
      ORDER BY id DESC
      `,
      [userId]
    );

    return res.status(200).json({
      ok: true,
      success: true,
      data: rows || [],
    });
  } catch (error) {
    console.error("getMyMockInterviews error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to fetch mock interviews",
      error: error.message,
    });
  }
};

const getMockInterviewDetails = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({
        ok: false,
        success: false,
        message: "Invalid user token",
      });
    }

    const [[attempt]] = await pool.query(
      `
      SELECT *
      FROM mock_interview_attempts
      WHERE id = ? AND user_id = ?
      LIMIT 1
      `,
      [id, userId]
    );

    if (!attempt) {
      return res.status(404).json({
        ok: false,
        success: false,
        message: "Attempt not found",
      });
    }

    const [responses] = await pool.query(
      `
      SELECT
        r.*,
        q.category,
        q.difficulty,
        q.question_text,
        q.expected_points,
        q.sample_answer
      FROM mock_interview_responses r
      JOIN interview_questions q ON q.id = r.question_id
      WHERE r.attempt_id = ?
      ORDER BY r.id ASC
      `,
      [id]
    );

    return res.status(200).json({
      ok: true,
      success: true,
      data: {
        attempt,
        responses: responses || [],
      },
    });
  } catch (error) {
    console.error("getMockInterviewDetails error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to fetch interview details",
      error: error.message,
    });
  }
};

const getAdminMockResults = async (req, res) => {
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
        m.*,
        u.name,
        u.email,
        u.branch,
        u.college
      FROM mock_interview_attempts m
      JOIN users u ON u.id = m.user_id
      ORDER BY m.id DESC
      `
    );

    return res.status(200).json({
      ok: true,
      success: true,
      data: rows || [],
    });
  } catch (error) {
    console.error("getAdminMockResults error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to fetch admin mock interview results",
      error: error.message,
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