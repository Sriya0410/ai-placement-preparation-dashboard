const db = require("../config/db");

exports.getAllAptitudeQuestions = async (req, res) => {
  try {
    const { section = "", difficulty = "", search = "" } = req.query;

    let sql = `
      SELECT
        id,
        section,
        difficulty,
        question,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_option,
        explanation,
        marks,
        is_active,
        company,
        created_at,
        updated_at
      FROM aptitude_questions
      WHERE 1 = 1
    `;

    const params = [];

    if (section) {
      sql += ` AND section = ?`;
      params.push(section);
    }

    if (difficulty) {
      sql += ` AND difficulty = ?`;
      params.push(difficulty);
    }

    if (search) {
      sql += ` AND question LIKE ?`;
      params.push(`%${search}%`);
    }

    sql += ` ORDER BY id DESC`;

    const [questions] = await db.query(sql, params);

    return res.status(200).json({
      success: true,
      questions,
    });
  } catch (error) {
    console.error("getAllAptitudeQuestions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch aptitude questions",
    });
  }
};

exports.createAptitudeQuestion = async (req, res) => {
  try {
    const {
      section,
      difficulty,
      question,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_option,
      explanation,
      marks,
      is_active,
      company,
    } = req.body;

    if (
      !section ||
      !question ||
      !option_a ||
      !option_b ||
      !option_c ||
      !option_d ||
      !correct_option
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required fields",
      });
    }

    if (!["QUANT", "LOGICAL", "VERBAL"].includes(section)) {
      return res.status(400).json({
        success: false,
        message: "Invalid section",
      });
    }

    if (
      difficulty &&
      !["EASY", "MEDIUM", "HARD"].includes(difficulty)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid difficulty",
      });
    }

    if (!["A", "B", "C", "D"].includes(correct_option)) {
      return res.status(400).json({
        success: false,
        message: "Invalid correct option",
      });
    }

    const [result] = await db.query(
      `
      INSERT INTO aptitude_questions
      (
        section,
        difficulty,
        question,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_option,
        explanation,
        marks,
        is_active,
        company
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        section,
        difficulty || "MEDIUM",
        question.trim(),
        option_a.trim(),
        option_b.trim(),
        option_c.trim(),
        option_d.trim(),
        correct_option,
        explanation || null,
        marks || 1,
        typeof is_active === "number" ? is_active : 1,
        company || "GENERAL",
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Question created successfully",
      questionId: result.insertId,
    });
  } catch (error) {
    console.error("createAptitudeQuestion error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create aptitude question",
    });
  }
};

exports.updateAptitudeQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      section,
      difficulty,
      question,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_option,
      explanation,
      marks,
      is_active,
      company,
    } = req.body;

    const [existing] = await db.query(
      `SELECT id FROM aptitude_questions WHERE id = ? LIMIT 1`,
      [id]
    );

    if (!existing.length) {
      return res.status(404).json({
        success: false,
        message: "Question not found",
      });
    }

    await db.query(
      `
      UPDATE aptitude_questions
      SET
        section = ?,
        difficulty = ?,
        question = ?,
        option_a = ?,
        option_b = ?,
        option_c = ?,
        option_d = ?,
        correct_option = ?,
        explanation = ?,
        marks = ?,
        is_active = ?,
        company = ?
      WHERE id = ?
      `,
      [
        section,
        difficulty,
        question,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_option,
        explanation || null,
        marks || 1,
        is_active ? 1 : 0,
        company || "GENERAL",
        id,
      ]
    );

    return res.status(200).json({
      success: true,
      message: "Question updated successfully",
    });
  } catch (error) {
    console.error("updateAptitudeQuestion error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update aptitude question",
    });
  }
};

exports.deleteAptitudeQuestion = async (req, res) => {
  try {
    const { id } = req.params;

    const [existing] = await db.query(
      `SELECT id FROM aptitude_questions WHERE id = ? LIMIT 1`,
      [id]
    );

    if (!existing.length) {
      return res.status(404).json({
        success: false,
        message: "Question not found",
      });
    }

    await db.query(`DELETE FROM aptitude_questions WHERE id = ?`, [id]);

    return res.status(200).json({
      success: true,
      message: "Question deleted successfully",
    });
  } catch (error) {
    console.error("deleteAptitudeQuestion error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete aptitude question",
    });
  }
};

exports.toggleAptitudeQuestionStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query(
      `SELECT id, is_active FROM aptitude_questions WHERE id = ? LIMIT 1`,
      [id]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: "Question not found",
      });
    }

    const nextStatus = rows[0].is_active ? 0 : 1;

    await db.query(
      `UPDATE aptitude_questions SET is_active = ? WHERE id = ?`,
      [nextStatus, id]
    );

    return res.status(200).json({
      success: true,
      message: `Question ${nextStatus ? "activated" : "deactivated"} successfully`,
      is_active: nextStatus,
    });
  } catch (error) {
    console.error("toggleAptitudeQuestionStatus error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to toggle question status",
    });
  }
};

exports.getAdminAptitudeSubmissions = async (req, res) => {
  try {
    const search = String(req.query.search || "").trim().toLowerCase();
    const status = String(req.query.status || "all").trim().toUpperCase();

    const where = [];
    const params = [];

    if (search) {
      where.push(
        `(
          LOWER(COALESCE(u.name, "")) LIKE ?
          OR LOWER(COALESCE(u.email, "")) LIKE ?
          OR CAST(t.id AS CHAR) LIKE ?
          OR LOWER(COALESCE(t.status, "")) LIKE ?
        )`
      );

      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    if (status && status !== "ALL") {
      where.push(`UPPER(COALESCE(t.status, "")) = ?`);
      params.push(status);
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [rows] = await db.query(
      `
      SELECT
        t.id,
        t.user_id,
        t.total_questions,
        t.total_marks,
        t.score,
        t.percentage,
        t.status,
        t.started_at,
        t.submitted_at,

        u.name AS student_name,
        u.email AS student_email,

        SUM(CASE WHEN a.is_correct = 1 THEN 1 ELSE 0 END) AS correct_count,
        SUM(CASE WHEN a.is_correct = 0 AND a.selected_option IS NOT NULL THEN 1 ELSE 0 END) AS wrong_count,
        SUM(CASE WHEN a.selected_option IS NULL THEN 1 ELSE 0 END) AS unanswered_count
      FROM aptitude_tests t
      LEFT JOIN users u ON u.id = t.user_id
      LEFT JOIN aptitude_test_answers a ON a.test_id = t.id
      ${whereSql}
      GROUP BY
        t.id,
        t.user_id,
        t.total_questions,
        t.total_marks,
        t.score,
        t.percentage,
        t.status,
        t.started_at,
        t.submitted_at,
        u.name,
        u.email
      ORDER BY t.id DESC
      LIMIT 500
      `,
      params
    );

    const [[stats]] = await db.query(
      `
      SELECT
        COUNT(*) AS total_attempts,
        SUM(CASE WHEN status = 'SUBMITTED' THEN 1 ELSE 0 END) AS submitted_attempts,
        SUM(CASE WHEN status = 'STARTED' THEN 1 ELSE 0 END) AS started_attempts,
        COUNT(DISTINCT user_id) AS active_students,
        ROUND(COALESCE(AVG(CASE WHEN status = 'SUBMITTED' THEN percentage END), 0), 2) AS average_percentage,
        COALESCE(MAX(percentage), 0) AS best_percentage
      FROM aptitude_tests
      `
    );

    return res.status(200).json({
      success: true,
      data: {
        stats: {
          totalAttempts: Number(stats?.total_attempts || 0),
          submittedAttempts: Number(stats?.submitted_attempts || 0),
          startedAttempts: Number(stats?.started_attempts || 0),
          activeStudents: Number(stats?.active_students || 0),
          averagePercentage: Number(stats?.average_percentage || 0),
          bestPercentage: Number(stats?.best_percentage || 0),
        },
        submissions: rows || [],
      },
    });
  } catch (error) {
    console.error("getAdminAptitudeSubmissions error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch aptitude submissions",
    });
  }
};

exports.getAdminAptitudeSubmissionById = async (req, res) => {
  try {
    const testId = Number(req.params.testId);

    if (!testId || Number.isNaN(testId)) {
      return res.status(400).json({
        success: false,
        message: "Valid testId is required",
      });
    }

    const [[result]] = await db.query(
      `
      SELECT
        t.*,
        u.name AS student_name,
        u.email AS student_email
      FROM aptitude_tests t
      LEFT JOIN users u ON u.id = t.user_id
      WHERE t.id = ?
      LIMIT 1
      `,
      [testId]
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Aptitude submission not found",
      });
    }

    const [answers] = await db.query(
      `
      SELECT
        a.id,
        a.test_id,
        a.question_id,
        a.selected_option,
        a.is_correct,
        a.marks_obtained,

        q.section,
        q.difficulty,
        q.question,
        q.option_a,
        q.option_b,
        q.option_c,
        q.option_d,
        q.correct_option,
        q.marks
      FROM aptitude_test_answers a
      JOIN aptitude_questions q ON q.id = a.question_id
      WHERE a.test_id = ?
      ORDER BY a.id ASC
      `,
      [testId]
    );

    return res.status(200).json({
      success: true,
      data: {
        result,
        answers: answers || [],
      },
    });
  } catch (error) {
    console.error("getAdminAptitudeSubmissionById error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch aptitude submission details",
    });
  }
};