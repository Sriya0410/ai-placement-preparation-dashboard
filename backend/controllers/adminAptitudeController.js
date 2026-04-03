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