const pool = require("../config/db");

const toNumber = (value, fallback = 0) => {
  const num = Number(value);
  return Number.isNaN(num) ? fallback : num;
};

const getAdminCodingSubmissions = async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    const verdict = String(req.query.verdict || "").trim();
    const language = String(req.query.language || "").trim();

    const where = [];
    const params = [];

    if (search) {
      where.push(
        `(
          LOWER(COALESCE(u.name, "")) LIKE ?
          OR LOWER(COALESCE(u.email, "")) LIKE ?
          OR LOWER(COALESCE(p.title, "")) LIKE ?
          OR LOWER(COALESCE(ps.language, "")) LIKE ?
          OR LOWER(COALESCE(ps.verdict, "")) LIKE ?
        )`
      );

      const like = `%${search.toLowerCase()}%`;
      params.push(like, like, like, like, like);
    }

    if (verdict && verdict !== "all") {
      where.push(`LOWER(COALESCE(ps.verdict, "")) = ?`);
      params.push(verdict.toLowerCase());
    }

    if (language && language !== "all") {
      where.push(`LOWER(COALESCE(ps.language, "")) = ?`);
      params.push(language.toLowerCase());
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [rows] = await pool.query(
      `
      SELECT
        ps.id,
        ps.problem_id,
        ps.user_id,
        ps.language,
        ps.verdict,
        ps.passed_count,
        ps.total_count,
        ps.execution_time_ms,
        ps.memory_used_kb,
        ps.created_at,

        p.title AS problem_title,
        p.difficulty AS problem_difficulty,

        pc.name AS category_name,

        u.name AS student_name,
        u.email AS student_email
      FROM problem_submissions ps
      LEFT JOIN problems p ON p.id = ps.problem_id
      LEFT JOIN problem_categories pc ON pc.id = p.category_id
      LEFT JOIN users u ON u.id = ps.user_id
      ${whereSql}
      ORDER BY ps.id DESC
      LIMIT 500
      `,
      params
    );

    const [[stats]] = await pool.query(
      `
      SELECT
        COUNT(*) AS total_submissions,
        SUM(CASE WHEN verdict = 'Accepted' THEN 1 ELSE 0 END) AS accepted_submissions,
        SUM(CASE WHEN verdict <> 'Accepted' THEN 1 ELSE 0 END) AS failed_submissions,
        COUNT(DISTINCT user_id) AS active_students,
        COUNT(DISTINCT problem_id) AS attempted_problems
      FROM problem_submissions
      `
    );

    return res.status(200).json({
      success: true,
      data: {
        stats: {
          totalSubmissions: toNumber(stats?.total_submissions),
          acceptedSubmissions: toNumber(stats?.accepted_submissions),
          failedSubmissions: toNumber(stats?.failed_submissions),
          activeStudents: toNumber(stats?.active_students),
          attemptedProblems: toNumber(stats?.attempted_problems),
        },
        submissions: rows || [],
      },
    });
  } catch (error) {
    console.error("GET ADMIN CODING SUBMISSIONS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch coding submissions",
    });
  }
};

const getAdminCodingSubmissionById = async (req, res) => {
  try {
    const submissionId = Number(req.params.id);

    if (!submissionId || Number.isNaN(submissionId)) {
      return res.status(400).json({
        success: false,
        message: "Valid submission id is required",
      });
    }

    const [[row]] = await pool.query(
      `
      SELECT
        ps.id,
        ps.problem_id,
        ps.user_id,
        ps.language,
        ps.source_code,
        ps.verdict,
        ps.passed_count,
        ps.total_count,
        ps.stdout,
        ps.stderr,
        ps.error_message,
        ps.execution_time_ms,
        ps.memory_used_kb,
        ps.created_at,

        p.title AS problem_title,
        p.description AS problem_description,
        p.difficulty AS problem_difficulty,
        p.input_format,
        p.output_format,
        p.constraints_text,
        p.time_limit_ms,
        p.memory_limit_kb,

        pc.name AS category_name,

        u.name AS student_name,
        u.email AS student_email
      FROM problem_submissions ps
      LEFT JOIN problems p ON p.id = ps.problem_id
      LEFT JOIN problem_categories pc ON pc.id = p.category_id
      LEFT JOIN users u ON u.id = ps.user_id
      WHERE ps.id = ?
      LIMIT 1
      `,
      [submissionId]
    );

    if (!row) {
      return res.status(404).json({
        success: false,
        message: "Submission not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: row,
    });
  } catch (error) {
    console.error("GET ADMIN CODING SUBMISSION DETAIL ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch submission details",
    });
  }
};

module.exports = {
  getAdminCodingSubmissions,
  getAdminCodingSubmissionById,
};