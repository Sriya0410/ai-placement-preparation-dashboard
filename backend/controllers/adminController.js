const db = require("../config/db");

const createCategory = async (req, res) => {
  try {
    const { name, slug } = req.body;

    if (!name || !slug) {
      return res.status(400).json({
        success: false,
        message: "name and slug are required",
      });
    }

    const [existing] = await db.query(
      "SELECT id FROM problem_categories WHERE slug = ? OR name = ?",
      [slug, name]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Category already exists",
      });
    }

    const [result] = await db.query(
      "INSERT INTO problem_categories (name, slug) VALUES (?, ?)",
      [name, slug]
    );

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: {
        id: result.insertId,
        name,
        slug,
      },
    });
  } catch (error) {
    console.error("Create Category Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create category",
      error: error.message,
    });
  }
};

const getAllCategories = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, name, slug, created_at FROM problem_categories ORDER BY name ASC"
    );

    return res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("Get Categories Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
      error: error.message,
    });
  }
};

const createProblem = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const {
      category_id,
      title,
      slug,
      difficulty,
      short_description,
      description,
      constraints_text,
      input_format,
      output_format,
      sample_input,
      sample_output,
      explanation,
      starterCodes,
      testCases,
      solution,
    } = req.body;

    if (!category_id || !title || !slug || !difficulty || !description) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message:
          "category_id, title, slug, difficulty, and description are required",
      });
    }

    const [existing] = await connection.query(
      "SELECT id FROM problems WHERE slug = ?",
      [slug]
    );

    if (existing.length > 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Problem slug already exists",
      });
    }

    const [problemResult] = await connection.query(
      `
      INSERT INTO problems
      (
        category_id,
        title,
        slug,
        difficulty,
        short_description,
        description,
        constraints_text,
        input_format,
        output_format,
        sample_input,
        sample_output,
        explanation
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        category_id,
        title,
        slug,
        difficulty,
        short_description || null,
        description,
        constraints_text || null,
        input_format || null,
        output_format || null,
        sample_input || null,
        sample_output || null,
        explanation || null,
      ]
    );

    const problemId = problemResult.insertId;

    if (starterCodes && typeof starterCodes === "object") {
      for (const [language, starter_code] of Object.entries(starterCodes)) {
        await connection.query(
          `
          INSERT INTO problem_starter_codes (problem_id, language, starter_code)
          VALUES (?, ?, ?)
          `,
          [problemId, language, starter_code]
        );
      }
    }

    if (Array.isArray(testCases) && testCases.length > 0) {
      for (const tc of testCases) {
        await connection.query(
          `
          INSERT INTO problem_test_cases
          (problem_id, stdin, expected_output, is_sample, is_hidden, sort_order)
          VALUES (?, ?, ?, ?, ?, ?)
          `,
          [
            problemId,
            tc.stdin || "",
            tc.expected_output || "",
            tc.is_sample ? 1 : 0,
            tc.is_hidden ? 1 : 0,
            tc.sort_order || 1,
          ]
        );
      }
    }

    if (solution) {
      await connection.query(
        `
        INSERT INTO problem_solutions
        (
          problem_id,
          approach_text,
          solution_python,
          solution_javascript,
          solution_java,
          solution_cpp,
          solution_c
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [
          problemId,
          solution.approach_text || "",
          solution.solution_python || "",
          solution.solution_javascript || "",
          solution.solution_java || "",
          solution.solution_cpp || "",
          solution.solution_c || "",
        ]
      );
    }

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Problem created successfully",
      data: {
        id: problemId,
        title,
        slug,
      },
    });
  } catch (error) {
    await connection.rollback();
    console.error("Create Problem Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create problem",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const getAllProblemsForAdmin = async (req, res) => {
  try {
    const [rows] = await db.query(
      `
      SELECT
        p.id,
        p.title,
        p.slug,
        p.difficulty,
        p.is_active,
        c.name AS category,
        c.slug AS category_slug,
        p.created_at,
        p.updated_at
      FROM problems p
      INNER JOIN problem_categories c ON c.id = p.category_id
      ORDER BY p.id DESC
      `
    );

    return res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("Get Admin Problems Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch problems",
      error: error.message,
    });
  }
};

const getProblemFullByIdForAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    const [problemRows] = await db.query(
      `
      SELECT *
      FROM problems
      WHERE id = ?
      `,
      [id]
    );

    if (problemRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Problem not found",
      });
    }

    const [starterRows] = await db.query(
      `SELECT language, starter_code FROM problem_starter_codes WHERE problem_id = ?`,
      [id]
    );

    const [testCaseRows] = await db.query(
      `
      SELECT id, stdin, expected_output, is_sample, is_hidden, sort_order
      FROM problem_test_cases
      WHERE problem_id = ?
      ORDER BY sort_order ASC, id ASC
      `,
      [id]
    );

    const [solutionRows] = await db.query(
      `
      SELECT
        approach_text,
        solution_python,
        solution_javascript,
        solution_java,
        solution_cpp,
        solution_c
      FROM problem_solutions
      WHERE problem_id = ?
      `,
      [id]
    );

    const starterCodes = {};
    starterRows.forEach((row) => {
      starterCodes[row.language] = row.starter_code;
    });

    return res.status(200).json({
      success: true,
      data: {
        ...problemRows[0],
        starterCodes,
        testCases: testCaseRows,
        solution: solutionRows[0] || null,
      },
    });
  } catch (error) {
    console.error("Get Full Problem Admin Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch problem details",
      error: error.message,
    });
  }
};

const updateProblem = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const {
      category_id,
      title,
      slug,
      difficulty,
      short_description,
      description,
      constraints_text,
      input_format,
      output_format,
      sample_input,
      sample_output,
      explanation,
      is_active,
      starterCodes,
      testCases,
      solution,
    } = req.body;

    const [existing] = await connection.query(
      "SELECT id FROM problems WHERE id = ?",
      [id]
    );

    if (existing.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Problem not found",
      });
    }

    await connection.query(
      `
      UPDATE problems
      SET
        category_id = ?,
        title = ?,
        slug = ?,
        difficulty = ?,
        short_description = ?,
        description = ?,
        constraints_text = ?,
        input_format = ?,
        output_format = ?,
        sample_input = ?,
        sample_output = ?,
        explanation = ?,
        is_active = ?
      WHERE id = ?
      `,
      [
        category_id,
        title,
        slug,
        difficulty,
        short_description || null,
        description,
        constraints_text || null,
        input_format || null,
        output_format || null,
        sample_input || null,
        sample_output || null,
        explanation || null,
        is_active ? 1 : 0,
        id,
      ]
    );

    await connection.query(
      `DELETE FROM problem_starter_codes WHERE problem_id = ?`,
      [id]
    );

    if (starterCodes && typeof starterCodes === "object") {
      for (const [language, starter_code] of Object.entries(starterCodes)) {
        await connection.query(
          `
          INSERT INTO problem_starter_codes (problem_id, language, starter_code)
          VALUES (?, ?, ?)
          `,
          [id, language, starter_code]
        );
      }
    }

    await connection.query(
      `DELETE FROM problem_test_cases WHERE problem_id = ?`,
      [id]
    );

    if (Array.isArray(testCases) && testCases.length > 0) {
      for (const tc of testCases) {
        await connection.query(
          `
          INSERT INTO problem_test_cases
          (problem_id, stdin, expected_output, is_sample, is_hidden, sort_order)
          VALUES (?, ?, ?, ?, ?, ?)
          `,
          [
            id,
            tc.stdin || "",
            tc.expected_output || "",
            tc.is_sample ? 1 : 0,
            tc.is_hidden ? 1 : 0,
            tc.sort_order || 1,
          ]
        );
      }
    }

    await connection.query(
      `DELETE FROM problem_solutions WHERE problem_id = ?`,
      [id]
    );

    if (solution) {
      await connection.query(
        `
        INSERT INTO problem_solutions
        (
          problem_id,
          approach_text,
          solution_python,
          solution_javascript,
          solution_java,
          solution_cpp,
          solution_c
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [
          id,
          solution.approach_text || "",
          solution.solution_python || "",
          solution.solution_javascript || "",
          solution.solution_java || "",
          solution.solution_cpp || "",
          solution.solution_c || "",
        ]
      );
    }

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: "Problem updated successfully",
    });
  } catch (error) {
    await connection.rollback();
    console.error("Update Problem Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update problem",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const deleteProblem = async (req, res) => {
  try {
    const { id } = req.params;

    const [existing] = await db.query(
      "SELECT id FROM problems WHERE id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Problem not found",
      });
    }

    await db.query("DELETE FROM problems WHERE id = ?", [id]);

    return res.status(200).json({
      success: true,
      message: "Problem deleted successfully",
    });
  } catch (error) {
    console.error("Delete Problem Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete problem",
      error: error.message,
    });
  }
};

module.exports = {
  createCategory,
  getAllCategories,
  createProblem,
  getAllProblemsForAdmin,
  getProblemFullByIdForAdmin,
  updateProblem,
  deleteProblem,
};