const db = require("../config/db");

const QUESTIONS_PER_TEST = 20;

exports.getAptitudeQuestions = async (_req, res) => {
  try {
    const [questions] = await db.query(
      `
      SELECT id, section, difficulty, question,
             option_a, option_b, option_c, option_d, marks
      FROM aptitude_questions
      WHERE is_active = 1
        AND company = 'GENERAL'
      ORDER BY section, id
      `
    );

    return res.status(200).json({
      success: true,
      questions,
    });
  } catch (error) {
    console.error("getAptitudeQuestions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch aptitude questions",
    });
  }
};

exports.startAptitudeTest = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const [questions] = await db.query(
      `
      SELECT id, marks
      FROM aptitude_questions
      WHERE is_active = 1
        AND company = 'GENERAL'
      ORDER BY RAND()
      LIMIT ?
      `,
      [QUESTIONS_PER_TEST]
    );

    if (!questions.length) {
      return res.status(400).json({
        success: false,
        message: "No aptitude questions found",
      });
    }

    const totalQuestions = questions.length;
    const totalMarks = questions.reduce((sum, q) => sum + (q.marks || 1), 0);

    const [testResult] = await db.query(
      `
      INSERT INTO aptitude_tests (user_id, total_questions, total_marks, status)
      VALUES (?, ?, ?, 'STARTED')
      `,
      [userId, totalQuestions, totalMarks]
    );

    const testId = testResult.insertId;

    for (const q of questions) {
      await db.query(
        `
        INSERT INTO aptitude_test_answers (test_id, question_id)
        VALUES (?, ?)
        `,
        [testId, q.id]
      );
    }

    return res.status(201).json({
      success: true,
      message: "Aptitude test started",
      testId,
      totalQuestions,
    });
  } catch (error) {
    console.error("startAptitudeTest error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to start aptitude test",
    });
  }
};

exports.getTestQuestions = async (req, res) => {
  try {
    const { testId } = req.params;
    const userId = req.user?.id;

    const [tests] = await db.query(
      `
      SELECT *
      FROM aptitude_tests
      WHERE id = ? AND user_id = ?
      LIMIT 1
      `,
      [testId, userId]
    );

    if (!tests.length) {
      return res.status(404).json({
        success: false,
        message: "Test not found",
      });
    }

    const [questions] = await db.query(
      `
      SELECT
        q.id,
        q.section,
        q.difficulty,
        q.question,
        q.option_a,
        q.option_b,
        q.option_c,
        q.option_d,
        q.marks,
        a.selected_option
      FROM aptitude_test_answers a
      JOIN aptitude_questions q ON q.id = a.question_id
      WHERE a.test_id = ?
      ORDER BY a.id ASC
      `,
      [testId]
    );

    return res.status(200).json({
      success: true,
      test: tests[0],
      questions,
    });
  } catch (error) {
    console.error("getTestQuestions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch test questions",
    });
  }
};

exports.saveAnswer = async (req, res) => {
  try {
    const { testId, questionId } = req.params;
    const { selectedOption } = req.body;
    const userId = req.user?.id;

    if (!["A", "B", "C", "D"].includes(selectedOption)) {
      return res.status(400).json({
        success: false,
        message: "Invalid option selected",
      });
    }

    const [tests] = await db.query(
      `
      SELECT *
      FROM aptitude_tests
      WHERE id = ? AND user_id = ? AND status = 'STARTED'
      LIMIT 1
      `,
      [testId, userId]
    );

    if (!tests.length) {
      return res.status(404).json({
        success: false,
        message: "Active test not found",
      });
    }

    const [existing] = await db.query(
      `
      SELECT id
      FROM aptitude_test_answers
      WHERE test_id = ? AND question_id = ?
      LIMIT 1
      `,
      [testId, questionId]
    );

    if (!existing.length) {
      return res.status(404).json({
        success: false,
        message: "Question does not belong to this test",
      });
    }

    await db.query(
      `
      UPDATE aptitude_test_answers
      SET selected_option = ?
      WHERE test_id = ? AND question_id = ?
      `,
      [selectedOption, testId, questionId]
    );

    return res.status(200).json({
      success: true,
      message: "Answer saved",
    });
  } catch (error) {
    console.error("saveAnswer error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save answer",
    });
  }
};

exports.submitTest = async (req, res) => {
  try {
    const { testId } = req.params;
    const userId = req.user?.id;

    const [tests] = await db.query(
      `
      SELECT *
      FROM aptitude_tests
      WHERE id = ? AND user_id = ? AND status = 'STARTED'
      LIMIT 1
      `,
      [testId, userId]
    );

    if (!tests.length) {
      return res.status(404).json({
        success: false,
        message: "Active test not found",
      });
    }

    const [answers] = await db.query(
      `
      SELECT
        a.id,
        a.question_id,
        a.selected_option,
        q.correct_option,
        q.marks
      FROM aptitude_test_answers a
      JOIN aptitude_questions q ON q.id = a.question_id
      WHERE a.test_id = ?
      `,
      [testId]
    );

    let score = 0;

    for (const ans of answers) {
      const isCorrect = ans.selected_option === ans.correct_option ? 1 : 0;
      const marksObtained = isCorrect ? (ans.marks || 1) : 0;

      score += marksObtained;

      await db.query(
        `
        UPDATE aptitude_test_answers
        SET is_correct = ?, marks_obtained = ?
        WHERE id = ?
        `,
        [isCorrect, marksObtained, ans.id]
      );
    }

    const totalMarks = tests[0].total_marks || 0;
    const percentage =
      totalMarks > 0 ? Number(((score / totalMarks) * 100).toFixed(2)) : 0;

    await db.query(
      `
      UPDATE aptitude_tests
      SET score = ?, percentage = ?, status = 'SUBMITTED', submitted_at = NOW()
      WHERE id = ?
      `,
      [score, percentage, testId]
    );

    return res.status(200).json({
      success: true,
      message: "Test submitted successfully",
      score,
      totalMarks,
      percentage,
    });
  } catch (error) {
    console.error("submitTest error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit test",
    });
  }
};

exports.getTestResult = async (req, res) => {
  try {
    const { testId } = req.params;
    const userId = req.user?.id;

    const [tests] = await db.query(
      `
      SELECT *
      FROM aptitude_tests
      WHERE id = ? AND user_id = ?
      LIMIT 1
      `,
      [testId, userId]
    );

    if (!tests.length) {
      return res.status(404).json({
        success: false,
        message: "Test result not found",
      });
    }

    const [answers] = await db.query(
      `
      SELECT
        q.section,
        q.question,
        q.option_a,
        q.option_b,
        q.option_c,
        q.option_d,
        q.correct_option,
        a.selected_option,
        a.is_correct,
        a.marks_obtained
      FROM aptitude_test_answers a
      JOIN aptitude_questions q ON q.id = a.question_id
      WHERE a.test_id = ?
      ORDER BY a.id ASC
      `,
      [testId]
    );

    return res.status(200).json({
      success: true,
      result: tests[0],
      answers,
    });
  } catch (error) {
    console.error("getTestResult error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch result",
    });
  }
};

exports.getMyAptitudeHistory = async (req, res) => {
  try {
    const userId = req.user?.id;

    const [history] = await db.query(
      `
      SELECT
        id,
        total_questions,
        total_marks,
        score,
        percentage,
        status,
        started_at,
        submitted_at
      FROM aptitude_tests
      WHERE user_id = ?
      ORDER BY id DESC
      `,
      [userId]
    );

    return res.status(200).json({
      success: true,
      history,
    });
  } catch (error) {
    console.error("getMyAptitudeHistory error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch aptitude history",
    });
  }
};

exports.getLatestAptitudeScore = async (req, res) => {
  try {
    const userId = req.user?.id;

    const [rows] = await db.query(
      `
      SELECT
        id,
        score,
        total_marks,
        percentage,
        status,
        started_at,
        submitted_at
      FROM aptitude_tests
      WHERE user_id = ?
        AND status = 'SUBMITTED'
      ORDER BY submitted_at DESC, id DESC
      LIMIT 1
      `,
      [userId]
    );

    return res.status(200).json({
      success: true,
      data: rows[0] || null,
    });
  } catch (error) {
    console.error("getLatestAptitudeScore error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch latest aptitude score",
    });
  }
};