const pool = require("../config/db");

exports.getCategories = async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, created_at
       FROM problem_categories
       ORDER BY name ASC`
    );

    return res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("getCategories error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch categories",
    });
  }
};

exports.getAllProblems = async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
          p.id,
          p.title,
          p.slug,
          p.description,
          p.difficulty,
          p.category_id,
          c.name AS category_name,
          p.input_format,
          p.output_format,
          p.constraints_text,
          p.sample_input,
          p.sample_output,
          p.explanation,
          p.created_at,
          p.updated_at
       FROM problems p
       LEFT JOIN problem_categories c ON c.id = p.category_id
       ORDER BY p.id DESC`
    );

    return res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("getAllProblems error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch problems",
    });
  }
};

exports.getProblemById = async (req, res) => {
  try {
    const problemId = Number(req.params.id);

    const [[problem]] = await pool.query(
      `SELECT
          p.id,
          p.title,
          p.slug,
          p.description,
          p.difficulty,
          p.category_id,
          c.name AS category_name,
          p.input_format,
          p.output_format,
          p.constraints_text,
          p.sample_input,
          p.sample_output,
          p.explanation,
          p.created_at,
          p.updated_at
       FROM problems p
       LEFT JOIN problem_categories c ON c.id = p.category_id
       WHERE p.id = ?`,
      [problemId]
    );

    if (!problem) {
      return res.status(404).json({
        success: false,
        message: "Problem not found",
      });
    }

    const [starterCodes] = await pool.query(
      `SELECT id, language, starter_code
       FROM problem_starter_codes
       WHERE problem_id = ?
       ORDER BY id ASC`,
      [problemId]
    );

    const [testCases] = await pool.query(
      `SELECT
          id,
          input_data,
          input_data AS stdin,
          expected_output,
          is_sample,
          is_hidden
       FROM problem_test_cases
       WHERE problem_id = ?
       ORDER BY id ASC`,
      [problemId]
    );

    return res.json({
      success: true,
      data: {
        ...problem,
        starter_codes: starterCodes,
        test_cases: testCases,
      },
    });
  } catch (error) {
    console.error("getProblemById error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch problem",
    });
  }
};

exports.createProblem = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const {
      title,
      slug,
      description,
      difficulty,
      category_id,
      input_format,
      output_format,
      constraints_text,
      sample_input,
      sample_output,
      explanation,
      starter_codes = [],
      test_cases = [],
    } = req.body;

    if (!title || !slug || !description) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "title, slug and description are required",
      });
    }

    const [result] = await connection.query(
      `INSERT INTO problems
        (
          category_id,
          title,
          slug,
          description,
          difficulty,
          input_format,
          output_format,
          constraints_text,
          sample_input,
          sample_output,
          explanation
        )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        category_id || null,
        title,
        slug,
        description,
        difficulty || "Easy",
        input_format || null,
        output_format || null,
        constraints_text || null,
        sample_input || null,
        sample_output || null,
        explanation || null,
      ]
    );

    const problemId = result.insertId;

    for (const item of starter_codes) {
      if (!item?.language || !item?.starter_code) continue;

      await connection.query(
        `INSERT INTO problem_starter_codes (problem_id, language, starter_code)
         VALUES (?, ?, ?)`,
        [problemId, item.language, item.starter_code]
      );
    }

    for (const item of test_cases) {
      const inputData = item.input_data ?? item.stdin ?? "";
      const expectedOutput = item.expected_output ?? "";

      if (!String(inputData).trim() || !String(expectedOutput).trim()) {
        continue;
      }

      await connection.query(
        `INSERT INTO problem_test_cases
          (problem_id, input_data, expected_output, is_sample, is_hidden)
         VALUES (?, ?, ?, ?, ?)`,
        [
          problemId,
          inputData,
          expectedOutput,
          item.is_sample ? 1 : 0,
          item.is_hidden ? 1 : 0,
        ]
      );
    }

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Problem created successfully",
      data: { id: problemId },
    });
  } catch (error) {
    await connection.rollback();
    console.error("createProblem error:", error);
    console.error("createProblem sql error:", error?.sqlMessage || error?.message);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create problem",
    });
  } finally {
    connection.release();
  }
};

exports.updateProblem = async (req, res) => {
  try {
    const problemId = Number(req.params.id);

    const {
      title,
      slug,
      description,
      difficulty,
      category_id,
      input_format,
      output_format,
      constraints_text,
      sample_input,
      sample_output,
      explanation,
    } = req.body;

    const [result] = await pool.query(
      `UPDATE problems
       SET
         category_id = ?,
         title = ?,
         slug = ?,
         description = ?,
         difficulty = ?,
         input_format = ?,
         output_format = ?,
         constraints_text = ?,
         sample_input = ?,
         sample_output = ?,
         explanation = ?
       WHERE id = ?`,
      [
        category_id || null,
        title,
        slug,
        description,
        difficulty || "Easy",
        input_format || null,
        output_format || null,
        constraints_text || null,
        sample_input || null,
        sample_output || null,
        explanation || null,
        problemId,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Problem not found",
      });
    }

    return res.json({
      success: true,
      message: "Problem updated successfully",
    });
  } catch (error) {
    console.error("updateProblem error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update problem",
    });
  }
};

exports.getProblemStarterCodes = async (req, res) => {
  try {
    const problemId = Number(req.params.id);

    const [rows] = await pool.query(
      `SELECT id, language, starter_code
       FROM problem_starter_codes
       WHERE problem_id = ?
       ORDER BY id ASC`,
      [problemId]
    );

    return res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("getProblemStarterCodes error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch starter codes",
    });
  }
};

exports.saveProblemStarterCodes = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const problemId = Number(req.params.id);
    const { starter_codes = [] } = req.body;

    await connection.query(
      `DELETE FROM problem_starter_codes WHERE problem_id = ?`,
      [problemId]
    );

    for (const item of starter_codes) {
      if (!item?.language || !item?.starter_code) continue;

      await connection.query(
        `INSERT INTO problem_starter_codes (problem_id, language, starter_code)
         VALUES (?, ?, ?)`,
        [problemId, item.language, item.starter_code]
      );
    }

    await connection.commit();

    return res.json({
      success: true,
      message: "Starter codes saved successfully",
    });
  } catch (error) {
    await connection.rollback();
    console.error("saveProblemStarterCodes error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to save starter codes",
    });
  } finally {
    connection.release();
  }
};

exports.getProblemTestCases = async (req, res) => {
  try {
    const problemId = Number(req.params.id);

    const [rows] = await pool.query(
      `SELECT
          id,
          input_data,
          input_data AS stdin,
          expected_output,
          is_sample,
          is_hidden
       FROM problem_test_cases
       WHERE problem_id = ?
       ORDER BY id ASC`,
      [problemId]
    );

    return res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("getProblemTestCases error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch test cases",
    });
  }
};

exports.saveProblemTestCases = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const problemId = Number(req.params.id);
    const { test_cases = [] } = req.body;

    await connection.query(
      `DELETE FROM problem_test_cases WHERE problem_id = ?`,
      [problemId]
    );

    for (const item of test_cases) {
      const inputData = item.input_data ?? item.stdin ?? "";
      const expectedOutput = item.expected_output ?? "";

      if (!String(inputData).trim() || !String(expectedOutput).trim()) {
        continue;
      }

      await connection.query(
        `INSERT INTO problem_test_cases
          (problem_id, input_data, expected_output, is_sample, is_hidden)
         VALUES (?, ?, ?, ?, ?)`,
        [
          problemId,
          inputData,
          expectedOutput,
          item.is_sample ? 1 : 0,
          item.is_hidden ? 1 : 0,
        ]
      );
    }

    await connection.commit();

    return res.json({
      success: true,
      message: "Test cases saved successfully",
    });
  } catch (error) {
    await connection.rollback();
    console.error("saveProblemTestCases error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to save test cases",
    });
  } finally {
    connection.release();
  }
};