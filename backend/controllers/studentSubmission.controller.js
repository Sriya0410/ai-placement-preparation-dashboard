const pool = require("../config/db");

async function getStudentProblemSubmissions(req, res) {
  try {
    const userId = Number(req.params.userId);
    const problemId = Number(req.params.problemId);

    if (!userId || Number.isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: "Valid userId is required",
      });
    }

    if (!problemId || Number.isNaN(problemId)) {
      return res.status(400).json({
        success: false,
        message: "Valid problemId is required",
      });
    }

    const [rows] = await pool.query(
      `SELECT
         ps.id,
         ps.problem_id,
         ps.user_id,
         ps.language,
         ps.verdict,
         ps.passed_count,
         ps.total_count,
         ps.execution_time_ms,
         ps.memory_used_kb,
         ps.created_at
       FROM problem_submissions ps
       WHERE ps.user_id = ? AND ps.problem_id = ?
       ORDER BY ps.id DESC
       LIMIT 20`,
      [userId, problemId]
    );

    return res.json({
      success: true,
      type: "student_problem_submissions",
      data: rows,
    });
  } catch (error) {
    console.error("GET STUDENT PROBLEM SUBMISSIONS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch student submissions",
    });
  }
}

async function getRecentProblemSubmissions(req, res) {
  try {
    const problemId = Number(req.params.problemId);

    if (!problemId || Number.isNaN(problemId)) {
      return res.status(400).json({
        success: false,
        message: "Valid problemId is required",
      });
    }

    const [rows] = await pool.query(
      `SELECT
         ps.id,
         ps.problem_id,
         ps.user_id,
         ps.language,
         ps.verdict,
         ps.passed_count,
         ps.total_count,
         ps.execution_time_ms,
         ps.memory_used_kb,
         ps.created_at
       FROM problem_submissions ps
       WHERE ps.problem_id = ?
       ORDER BY ps.id DESC
       LIMIT 20`,
      [problemId]
    );

    return res.json({
      success: true,
      type: "recent_problem_submissions",
      data: rows,
    });
  } catch (error) {
    console.error("GET RECENT PROBLEM SUBMISSIONS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch recent submissions",
    });
  }
}

async function getSubmissionById(req, res) {
  try {
    const submissionId = Number(req.params.submissionId);

    if (!submissionId || Number.isNaN(submissionId)) {
      return res.status(400).json({
        success: false,
        message: "Valid submissionId is required",
      });
    }

    const [[row]] = await pool.query(
      `SELECT
         ps.*,
         p.title AS problem_title,
         c.name AS category_name
       FROM problem_submissions ps
       LEFT JOIN problems p ON p.id = ps.problem_id
       LEFT JOIN problem_categories c ON c.id = p.category_id
       WHERE ps.id = ?`,
      [submissionId]
    );

    if (!row) {
      return res.status(404).json({
        success: false,
        message: "Submission not found",
      });
    }

    return res.json({
      success: true,
      data: row,
    });
  } catch (error) {
    console.error("GET SUBMISSION BY ID ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch submission",
    });
  }
}

module.exports = {
  getStudentProblemSubmissions,
  getRecentProblemSubmissions,
  getSubmissionById,
};