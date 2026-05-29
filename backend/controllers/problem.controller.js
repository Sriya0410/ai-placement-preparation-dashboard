const pool = require("../config/db");

async function getProblems(req, res) {
  try {
    const {
      search = "",
      category = "",
      difficulty = "",
      userId = 0,
    } = req.query;

    const currentUserId = Number(userId) || 0;

    let sql = `
      SELECT
        p.id,
        p.category_id,
        p.title,
        p.slug,
        p.description,
        p.difficulty,
        p.input_format,
        p.output_format,
        p.constraints_text,
        p.sample_input,
        p.sample_output,
        p.explanation,
        p.time_limit_ms,
        p.memory_limit_kb,
        p.judge_type,
        p.created_at,
        p.updated_at,
        c.name AS category_name,

        (
          SELECT COUNT(*)
          FROM problem_submissions ps
          WHERE ps.problem_id = p.id
          AND ps.user_id = ?
        ) AS total_submissions,

        (
          SELECT COUNT(*)
          FROM problem_submissions ps
          WHERE ps.problem_id = p.id
          AND ps.user_id = ?
          AND ps.verdict = 'Accepted'
        ) AS accepted_submissions

      FROM problems p
      LEFT JOIN problem_categories c ON c.id = p.category_id
      WHERE 1 = 1
    `;

    const values = [currentUserId, currentUserId];

    if (search.trim()) {
      sql += ` AND (p.title LIKE ? OR p.description LIKE ?)`;
      values.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }

    if (category.trim()) {
      sql += ` AND c.name = ?`;
      values.push(category.trim());
    }

    if (difficulty.trim()) {
      sql += ` AND p.difficulty = ?`;
      values.push(difficulty.trim());
    }

    sql += ` ORDER BY p.id DESC`;

    const [rows] = await pool.query(sql, values);

    const enriched = rows.map((row) => {
      const total = Number(row.total_submissions || 0);
      const accepted = Number(row.accepted_submissions || 0);

      return {
        ...row,
        total_submissions: total,
        accepted_submissions: accepted,
        acceptance_rate:
          total > 0 ? ((accepted / total) * 100).toFixed(1) : "0.0",
      };
    });

    return res.json({
      success: true,
      data: enriched,
    });
  } catch (error) {
    console.error("GET PROBLEMS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch problems",
    });
  }
}

async function getProblemCategories(_req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT id, name FROM problem_categories ORDER BY name ASC`
    );

    return res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("GET PROBLEM CATEGORIES ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch categories",
    });
  }
}

async function getProblemById(req, res) {
  try {
    const id = Number(req.params.id);
    const currentUserId = Number(req.query.userId) || 0;

    if (!id || Number.isNaN(id)) {
      return res.status(400).json({
        success: false,
        message: "Valid problem id is required",
      });
    }

    const [[problem]] = await pool.query(
      `SELECT
         p.*,
         c.name AS category_name,

         (
           SELECT COUNT(*)
           FROM problem_submissions ps
           WHERE ps.problem_id = p.id
           AND ps.user_id = ?
         ) AS total_submissions,

         (
           SELECT COUNT(*)
           FROM problem_submissions ps
           WHERE ps.problem_id = p.id
           AND ps.user_id = ?
           AND ps.verdict = 'Accepted'
         ) AS accepted_submissions

       FROM problems p
       LEFT JOIN problem_categories c ON c.id = p.category_id
       WHERE p.id = ?`,
      [currentUserId, currentUserId, id]
    );

    if (!problem) {
      return res.status(404).json({
        success: false,
        message: "Problem not found",
      });
    }

    const [starterCodes] = await pool.query(
      `SELECT language, starter_code
       FROM problem_starter_codes
       WHERE problem_id = ?
       ORDER BY language ASC`,
      [id]
    );

    const [sampleCases] = await pool.query(
      `SELECT id, problem_id, input_data, expected_output, is_sample, is_hidden
       FROM problem_test_cases
       WHERE problem_id = ? AND is_sample = 1
       ORDER BY id ASC`,
      [id]
    );

    const total = Number(problem.total_submissions || 0);
    const accepted = Number(problem.accepted_submissions || 0);

    return res.json({
      success: true,
      data: {
        ...problem,
        total_submissions: total,
        accepted_submissions: accepted,
        acceptance_rate:
          total > 0 ? ((accepted / total) * 100).toFixed(1) : "0.0",
        starter_codes: starterCodes,
        sample_test_cases: sampleCases,
      },
    });
  } catch (error) {
    console.error("GET PROBLEM BY ID ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch problem",
    });
  }
}

async function getStarterCodes(req, res) {
  try {
    const id = Number(req.params.id);

    if (!id || Number.isNaN(id)) {
      return res.status(400).json({
        success: false,
        message: "Valid problem id is required",
      });
    }

    const [rows] = await pool.query(
      `SELECT language, starter_code
       FROM problem_starter_codes
       WHERE problem_id = ?
       ORDER BY language ASC`,
      [id]
    );

    return res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("GET STARTER CODES ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch starter codes",
    });
  }
}

async function getProblemTestCases(req, res) {
  try {
    const id = Number(req.params.id);

    if (!id || Number.isNaN(id)) {
      return res.status(400).json({
        success: false,
        message: "Valid problem id is required",
      });
    }

    const [rows] = await pool.query(
      `SELECT id, problem_id, input_data, expected_output, is_sample, is_hidden
       FROM problem_test_cases
       WHERE problem_id = ? AND is_sample = 1
       ORDER BY id ASC`,
      [id]
    );

    return res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("GET PROBLEM TEST CASES ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch test cases",
    });
  }
}

module.exports = {
  getProblems,
  getProblemCategories,
  getProblemById,
  getStarterCodes,
  getProblemTestCases,
};