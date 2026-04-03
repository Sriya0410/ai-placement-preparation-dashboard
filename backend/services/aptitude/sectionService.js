const pool = require("../../config/db");

exports.createSection = async ({
  testId,
  sectionKey,
  title,
  durationMinutes,
  sectionOrder,
}) => {
  const [[existing]] = await pool.query(
    `SELECT id
     FROM aptitude_test_sections
     WHERE test_id = ? AND section_key = ?`,
    [testId, sectionKey]
  );

  if (existing) {
    throw new Error("This section already exists for the selected test");
  }

  const [result] = await pool.query(
    `INSERT INTO aptitude_test_sections
     (test_id, section_key, title, duration_minutes, question_count, section_order)
     VALUES (?, ?, ?, ?, 0, ?)`,
    [testId, sectionKey, title, Number(durationMinutes), Number(sectionOrder)]
  );

  return result;
};

exports.getSectionsByTestId = async (testId) => {
  const [rows] = await pool.query(
    `SELECT *
     FROM aptitude_test_sections
     WHERE test_id = ?
     ORDER BY section_order ASC`,
    [testId]
  );

  return rows;
};