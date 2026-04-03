const pool = require("../../config/db");

exports.createTest = async ({ title, company, description, duration }) => {
  const [result] = await pool.query(
    `INSERT INTO aptitude_tests
     (title, company, description, total_duration_minutes, is_active)
     VALUES (?, ?, ?, ?, 1)`,
    [title, company, description || "", Number(duration)]
  );

  return result;
};

exports.getAllTests = async () => {
  const [rows] = await pool.query(
    `SELECT *
     FROM aptitude_tests
     ORDER BY id DESC`
  );
  return rows;
};

exports.getTestById = async (testId) => {
  const [[row]] = await pool.query(
    `SELECT *
     FROM aptitude_tests
     WHERE id = ?`,
    [testId]
  );
  return row || null;
};