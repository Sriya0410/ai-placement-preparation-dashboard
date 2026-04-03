const pool = require("../../config/db");

exports.createQuestion = async ({
  testId,
  sectionId,
  questionText,
  optionA,
  optionB,
  optionC,
  optionD,
  correctOption,
  marks = 1,
  negativeMarks = 0,
}) => {
  const [result] = await pool.query(
    `INSERT INTO aptitude_questions
     (
       test_id,
       section_id,
       question_text,
       option_a,
       option_b,
       option_c,
       option_d,
       correct_option,
       marks,
       negative_marks,
       is_active
     )
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [
      Number(testId),
      Number(sectionId),
      questionText,
      optionA,
      optionB,
      optionC,
      optionD,
      correctOption,
      Number(marks),
      Number(negativeMarks),
    ]
  );

  await pool.query(
    `UPDATE aptitude_test_sections
     SET question_count = (
       SELECT COUNT(*)
       FROM aptitude_questions
       WHERE section_id = ? AND is_active = 1
     )
     WHERE id = ?`,
    [sectionId, sectionId]
  );

  return result;
};

exports.getQuestionsBySectionId = async (sectionId) => {
  const [rows] = await pool.query(
    `SELECT *
     FROM aptitude_questions
     WHERE section_id = ?
     ORDER BY id DESC`,
    [sectionId]
  );

  return rows;
};