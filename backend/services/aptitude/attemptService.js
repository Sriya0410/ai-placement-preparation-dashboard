const pool = require("../../config/db");
const {
  formatDateTime,
  addMinutes,
  getRemainingSeconds,
  normalizeOption,
  calculateAnswerMarks,
} = require("../../utils/aptitudeHelpers");

async function getActiveTests(company) {
  const params = [];
  let sql = `
    SELECT id, title, company, description, total_duration_minutes, is_active
    FROM aptitude_tests
    WHERE is_active = 1
  `;

  if (company) {
    sql += ` AND company = ? `;
    params.push(String(company).toUpperCase());
  }

  sql += ` ORDER BY company, id DESC `;
  const [rows] = await pool.query(sql, params);
  return rows;
}

async function getTestMeta(testId) {
  const [[test]] = await pool.query(
    `SELECT id, title, company, description, total_duration_minutes, is_active
     FROM aptitude_tests
     WHERE id = ?`,
    [testId]
  );

  if (!test || !test.is_active) return null;

  const [sections] = await pool.query(
    `SELECT id, test_id, section_key, title, duration_minutes, question_count, section_order
     FROM aptitude_test_sections
     WHERE test_id = ?
     ORDER BY section_order ASC`,
    [testId]
  );

  return { ...test, sections };
}

async function recomputeSectionStats(conn, attemptId, sectionId) {
  const [[stats]] = await conn.query(
    `SELECT
       COALESCE(SUM(marks_obtained), 0) AS score,
       SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) AS correct_count,
       SUM(CASE WHEN is_correct = 0 THEN 1 ELSE 0 END) AS wrong_count,
       SUM(CASE WHEN selected_option IS NULL THEN 1 ELSE 0 END) AS unanswered_count,
       SUM(CASE WHEN selected_option IS NOT NULL THEN 1 ELSE 0 END) AS answered_count
     FROM aptitude_attempt_answers
     WHERE attempt_id = ? AND section_id = ?`,
    [attemptId, sectionId]
  );

  const [[maxStats]] = await conn.query(
    `SELECT COALESCE(SUM(marks), 0) AS max_score
     FROM aptitude_questions
     WHERE section_id = ? AND is_active = 1`,
    [sectionId]
  );

  const [[totalQ]] = await conn.query(
    `SELECT COUNT(*) AS total_questions
     FROM aptitude_questions
     WHERE section_id = ? AND is_active = 1`,
    [sectionId]
  );

  await conn.query(
    `UPDATE aptitude_attempt_section_state
     SET score = ?, max_score = ?, correct_count = ?, wrong_count = ?, unanswered_count = ?
     WHERE attempt_id = ? AND section_id = ?`,
    [
      Number(stats.score || 0),
      Number(maxStats.max_score || 0),
      Number(stats.correct_count || 0),
      Number(stats.wrong_count || 0),
      Number(stats.unanswered_count || 0),
      attemptId,
      sectionId,
    ]
  );

  return {
    answeredCount: Number(stats.answered_count || 0),
    totalQuestions: Number(totalQ.total_questions || 0),
  };
}

async function closeOldInProgressAttempts(conn, studentId, testId) {
  const [rows] = await conn.query(
    `SELECT id
     FROM aptitude_attempts
     WHERE student_id = ? AND test_id = ? AND status = 'IN_PROGRESS'`,
    [studentId, testId]
  );

  for (const row of rows) {
    await conn.query(
      `UPDATE aptitude_attempt_section_state
       SET status = CASE
         WHEN status = 'COMPLETED' THEN 'COMPLETED'
         ELSE 'AUTO_SUBMITTED'
       END,
       submitted_at = COALESCE(submitted_at, NOW())
       WHERE attempt_id = ?`,
      [row.id]
    );

    await conn.query(
      `UPDATE aptitude_attempts
       SET status = 'AUTO_SUBMITTED',
           submitted_at = NOW()
       WHERE id = ?`,
      [row.id]
    );
  }
}

async function createAttempt(studentId, testId) {
  const testMeta = await getTestMeta(testId);
  if (!testMeta) throw new Error("Active aptitude test not found");
  if (!testMeta.sections.length) throw new Error("No sections found for this aptitude test");

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    await closeOldInProgressAttempts(conn, studentId, testId);

    const start = new Date();

    const [attemptResult] = await conn.query(
      `INSERT INTO aptitude_attempts
       (student_id, test_id, company, status, current_section_order, started_at)
       VALUES (?, ?, ?, 'IN_PROGRESS', 1, ?)`,
      [studentId, testId, testMeta.company, formatDateTime(start)]
    );

    const attemptId = attemptResult.insertId;

    for (const section of testMeta.sections) {
      const [questions] = await conn.query(
        `SELECT id
         FROM aptitude_questions
         WHERE test_id = ? AND section_id = ? AND is_active = 1
         ORDER BY id ASC`,
        [testId, section.id]
      );

      if (!questions.length) {
        throw new Error(`No active questions found for section: ${section.title}`);
      }

      const isFirstSection = Number(section.section_order) === 1;
      const sectionStart = isFirstSection ? new Date(start) : null;
      const sectionEnd = isFirstSection ? addMinutes(sectionStart, section.duration_minutes) : null;

      await conn.query(
        `INSERT INTO aptitude_attempt_section_state
         (attempt_id, section_id, section_order, section_started_at, section_ends_at, status)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          attemptId,
          section.id,
          section.section_order,
          sectionStart ? formatDateTime(sectionStart) : null,
          sectionEnd ? formatDateTime(sectionEnd) : null,
          isFirstSection ? "ACTIVE" : "LOCKED",
        ]
      );

      for (const q of questions) {
        await conn.query(
          `INSERT INTO aptitude_attempt_answers (attempt_id, section_id, question_id)
           VALUES (?, ?, ?)`,
          [attemptId, section.id, q.id]
        );
      }
    }

    await conn.commit();
    return { attemptId };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

async function promoteNextSection(conn, attemptId) {
  const [nextRows] = await conn.query(
    `SELECT ass.id, ass.section_id, ass.section_order, ats.duration_minutes
     FROM aptitude_attempt_section_state ass
     JOIN aptitude_test_sections ats ON ats.id = ass.section_id
     WHERE ass.attempt_id = ?
       AND ass.status IN ('LOCKED', 'AVAILABLE')
     ORDER BY ass.section_order ASC
     LIMIT 1`,
    [attemptId]
  );

  if (!nextRows.length) return null;

  const nextSection = nextRows[0];
  const start = new Date();
  const end = addMinutes(start, nextSection.duration_minutes);

  await conn.query(
    `UPDATE aptitude_attempt_section_state
     SET status = 'ACTIVE',
         section_started_at = ?,
         section_ends_at = ?
     WHERE id = ?`,
    [formatDateTime(start), formatDateTime(end), nextSection.id]
  );

  await conn.query(
    `UPDATE aptitude_attempts
     SET current_section_order = ?
     WHERE id = ?`,
    [nextSection.section_order, attemptId]
  );

  return nextSection;
}

async function ensureActiveSection(conn, attemptId) {
  const [activeRows] = await conn.query(
    `SELECT ass.id, ass.section_id, ass.section_order, ass.section_ends_at, ass.status
     FROM aptitude_attempt_section_state ass
     WHERE ass.attempt_id = ? AND ass.status = 'ACTIVE'
     ORDER BY ass.section_order ASC
     LIMIT 1`,
    [attemptId]
  );

  if (activeRows.length) return activeRows[0];

  const [[attempt]] = await conn.query(
    `SELECT id, status, current_section_order
     FROM aptitude_attempts
     WHERE id = ?`,
    [attemptId]
  );

  if (!attempt || attempt.status !== "IN_PROGRESS") return null;

  const [candidateRows] = await conn.query(
    `SELECT ass.id, ass.section_id, ass.section_order, ats.duration_minutes
     FROM aptitude_attempt_section_state ass
     JOIN aptitude_test_sections ats ON ats.id = ass.section_id
     WHERE ass.attempt_id = ?
       AND ass.status IN ('LOCKED', 'AVAILABLE')
     ORDER BY
       CASE WHEN ass.section_order >= ? THEN 0 ELSE 1 END,
       ass.section_order ASC
     LIMIT 1`,
    [attemptId, Number(attempt.current_section_order || 1)]
  );

  if (!candidateRows.length) return null;

  const candidate = candidateRows[0];
  const start = new Date();
  const end = addMinutes(start, candidate.duration_minutes);

  await conn.query(
    `UPDATE aptitude_attempt_section_state
     SET status = 'ACTIVE',
         section_started_at = ?,
         section_ends_at = ?
     WHERE id = ?`,
    [formatDateTime(start), formatDateTime(end), candidate.id]
  );

  await conn.query(
    `UPDATE aptitude_attempts
     SET current_section_order = ?
     WHERE id = ?`,
    [candidate.section_order, attemptId]
  );

  return {
    ...candidate,
    section_ends_at: formatDateTime(end),
    status: "ACTIVE",
  };
}

async function ensureSectionState(attemptId) {
  const [[attempt]] = await pool.query(
    `SELECT * FROM aptitude_attempts WHERE id = ?`,
    [attemptId]
  );

  if (!attempt) throw new Error("Attempt not found");
  if (attempt.status !== "IN_PROGRESS") return { attempt, autoSubmitted: false };

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    let activeSection = await ensureActiveSection(conn, attemptId);
    if (!activeSection) {
      await conn.commit();
      return { attempt, autoSubmitted: false };
    }

    let activeEnd = activeSection.section_ends_at
      ? new Date(activeSection.section_ends_at).getTime()
      : 0;
    let now = Date.now();

    while (activeSection && activeEnd && now >= activeEnd) {
      await recomputeSectionStats(conn, attemptId, activeSection.section_id);

      await conn.query(
        `UPDATE aptitude_attempt_section_state
         SET status = 'AUTO_SUBMITTED',
             submitted_at = NOW()
         WHERE attempt_id = ? AND section_id = ?`,
        [attemptId, activeSection.section_id]
      );

      const promoted = await promoteNextSection(conn, attemptId);

      if (!promoted) {
        await conn.query(
          `UPDATE aptitude_attempts
           SET status = 'AUTO_SUBMITTED',
               submitted_at = NOW()
           WHERE id = ?`,
          [attemptId]
        );

        await conn.commit();

        const [[updatedAttempt]] = await pool.query(
          `SELECT * FROM aptitude_attempts WHERE id = ?`,
          [attemptId]
        );

        return { attempt: updatedAttempt, autoSubmitted: true };
      }

      activeSection = await ensureActiveSection(conn, attemptId);
      if (!activeSection) break;

      activeEnd = activeSection.section_ends_at
        ? new Date(activeSection.section_ends_at).getTime()
        : 0;
      now = Date.now();
    }

    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }

  const [[updatedAttempt]] = await pool.query(
    `SELECT * FROM aptitude_attempts WHERE id = ?`,
    [attemptId]
  );

  return { attempt: updatedAttempt, autoSubmitted: false };
}

async function getAttemptDetails(attemptId, studentId) {
  await ensureSectionState(attemptId);

  const [[attempt]] = await pool.query(
    `SELECT aa.*, at.title AS test_title, at.company AS test_company, at.description AS test_description
     FROM aptitude_attempts aa
     JOIN aptitude_tests at ON at.id = aa.test_id
     WHERE aa.id = ? AND aa.student_id = ?`,
    [attemptId, studentId]
  );

  if (!attempt) throw new Error("Attempt not found for student");

  const [sectionsRaw] = await pool.query(
    `SELECT ass.id AS state_id,
            ass.section_id,
            ass.section_order,
            ass.section_started_at,
            ass.section_ends_at,
            ass.submitted_at,
            ass.status,
            ass.score,
            ass.max_score,
            ass.correct_count,
            ass.wrong_count,
            ass.unanswered_count,
            ats.section_key,
            ats.title,
            ats.duration_minutes
     FROM aptitude_attempt_section_state ass
     JOIN aptitude_test_sections ats ON ats.id = ass.section_id
     WHERE ass.attempt_id = ?
     ORDER BY ass.section_order ASC`,
    [attemptId]
  );

  const sections = sectionsRaw.map((section) => {
    const remaining =
      section.status === "ACTIVE" && section.section_ends_at
        ? getRemainingSeconds(section.section_ends_at)
        : 0;

    return {
      ...section,
      remaining_seconds: remaining > 0 ? remaining : 0,
    };
  });

  const activeSection = sections.find((section) => section.status === "ACTIVE");
  const currentSectionId = activeSection ? activeSection.section_id : null;

  let questions = [];
  if (currentSectionId) {
    const [questionRows] = await pool.query(
      `SELECT q.id,
              q.question_text,
              q.option_a,
              q.option_b,
              q.option_c,
              q.option_d,
              q.marks,
              q.negative_marks,
              aa.selected_option
       FROM aptitude_questions q
       LEFT JOIN aptitude_attempt_answers aa
         ON aa.question_id = q.id AND aa.attempt_id = ?
       WHERE q.section_id = ? AND q.is_active = 1
       ORDER BY q.id ASC`,
      [attemptId, currentSectionId]
    );
    questions = questionRows;
  }

  const [[progress]] = await pool.query(
    `SELECT COUNT(*) AS answered_total
     FROM aptitude_attempt_answers
     WHERE attempt_id = ? AND selected_option IS NOT NULL`,
    [attemptId]
  );

  return {
    attempt,
    sections,
    active_questions: questions,
    answered_total: Number(progress.answered_total || 0),
    current_section_id: currentSectionId,
  };
}

async function saveAnswer({ attemptId, studentId, questionId, selectedOption }) {
  const normalized = normalizeOption(selectedOption);
  if (!normalized) throw new Error("Invalid option selected");

  const details = await getAttemptDetails(attemptId, studentId);
  if (details.attempt.status !== "IN_PROGRESS") throw new Error("Attempt already submitted");

  const activeSection = details.sections.find((section) => section.status === "ACTIVE");
  if (!activeSection) throw new Error("No active section found");

  const [[question]] = await pool.query(
    `SELECT id, section_id, correct_option, marks, negative_marks
     FROM aptitude_questions
     WHERE id = ? AND is_active = 1`,
    [questionId]
  );

  if (!question) throw new Error("Question not found");
  if (Number(question.section_id) !== Number(activeSection.section_id)) {
    throw new Error("Question does not belong to the active section");
  }

  const evaluation = calculateAnswerMarks(question, normalized);

  await pool.query(
    `UPDATE aptitude_attempt_answers
     SET selected_option = ?, is_correct = ?, marks_obtained = ?, answered_at = NOW()
     WHERE attempt_id = ? AND question_id = ?`,
    [normalized, evaluation.isCorrect, evaluation.marksObtained, attemptId, questionId]
  );

  return getAttemptDetails(attemptId, studentId);
}

async function nextSection({ attemptId, studentId }) {
  const details = await getAttemptDetails(attemptId, studentId);
  if (details.attempt.status !== "IN_PROGRESS") throw new Error("Attempt already submitted");

  const activeSection = details.sections.find((section) => section.status === "ACTIVE");
  if (!activeSection) throw new Error("No active section available");

  const next = details.sections.find(
    (section) => Number(section.section_order) === Number(activeSection.section_order) + 1
  );

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const stats = await recomputeSectionStats(conn, attemptId, activeSection.section_id);
    if (stats.answeredCount !== stats.totalQuestions) {
      throw new Error("Please answer all questions before submitting this section.");
    }

    await conn.query(
      `UPDATE aptitude_attempt_section_state
       SET status = 'COMPLETED', submitted_at = NOW()
       WHERE attempt_id = ? AND section_id = ?`,
      [attemptId, activeSection.section_id]
    );

    if (next) {
      const start = new Date();
      const end = addMinutes(start, next.duration_minutes);

      await conn.query(
        `UPDATE aptitude_attempt_section_state
         SET status = 'ACTIVE',
             section_started_at = ?,
             section_ends_at = ?
         WHERE attempt_id = ? AND section_id = ?`,
        [formatDateTime(start), formatDateTime(end), attemptId, next.section_id]
      );

      await conn.query(
        `UPDATE aptitude_attempts
         SET current_section_order = ?
         WHERE id = ?`,
        [next.section_order, attemptId]
      );
    }

    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }

  if (!next) {
    await submitAttempt(attemptId, false);
  }

  return getAttemptDetails(attemptId, studentId);
}

async function submitAttempt(attemptId, autoSubmitted = false) {
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [sectionStates] = await conn.query(
      `SELECT section_id, status
       FROM aptitude_attempt_section_state
       WHERE attempt_id = ?`,
      [attemptId]
    );

    for (const section of sectionStates) {
      await recomputeSectionStats(conn, attemptId, section.section_id);
    }

    await conn.query(
      `UPDATE aptitude_attempt_section_state
       SET status = CASE
         WHEN status = 'ACTIVE' AND ? = 1 THEN 'AUTO_SUBMITTED'
         WHEN status IN ('ACTIVE', 'LOCKED', 'AVAILABLE') AND ? = 0 THEN 'COMPLETED'
         WHEN status = 'LOCKED' AND ? = 1 THEN 'AUTO_SUBMITTED'
         ELSE status
       END,
       submitted_at = CASE
         WHEN submitted_at IS NULL THEN NOW()
         ELSE submitted_at
       END
       WHERE attempt_id = ?`,
      [autoSubmitted ? 1 : 0, autoSubmitted ? 1 : 0, autoSubmitted ? 1 : 0, attemptId]
    );

    const [[totals]] = await conn.query(
      `SELECT
         COALESCE(SUM(score), 0) AS total_score,
         COALESCE(SUM(max_score), 0) AS max_score
       FROM aptitude_attempt_section_state
       WHERE attempt_id = ?`,
      [attemptId]
    );

    const totalScore = Number(totals.total_score || 0);
    const maxScore = Number(totals.max_score || 0);
    const percentage = maxScore > 0 ? Number(((totalScore / maxScore) * 100).toFixed(2)) : 0;

    await conn.query(
      `UPDATE aptitude_attempts
       SET status = ?, submitted_at = NOW(), total_score = ?, max_score = ?, percentage = ?
       WHERE id = ?`,
      [autoSubmitted ? "AUTO_SUBMITTED" : "SUBMITTED", totalScore, maxScore, percentage, attemptId]
    );

    await conn.commit();

    return {
      attemptId,
      status: autoSubmitted ? "AUTO_SUBMITTED" : "SUBMITTED",
      totalScore,
      maxScore,
      percentage,
    };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

async function getAttemptResult(attemptId, studentId) {
  const [[attempt]] = await pool.query(
    `SELECT aa.*, at.title AS test_title, at.company AS company_name
     FROM aptitude_attempts aa
     JOIN aptitude_tests at ON at.id = aa.test_id
     WHERE aa.id = ? AND aa.student_id = ?`,
    [attemptId, studentId]
  );

  if (!attempt) throw new Error("Result not found");

  const [sections] = await pool.query(
    `SELECT ass.section_id,
            ats.title,
            ats.section_key,
            ass.score,
            ass.max_score,
            ass.correct_count,
            ass.wrong_count,
            ass.unanswered_count,
            ass.status
     FROM aptitude_attempt_section_state ass
     JOIN aptitude_test_sections ats ON ats.id = ass.section_id
     WHERE ass.attempt_id = ?
     ORDER BY ass.section_order ASC`,
    [attemptId]
  );

  return { attempt, sections };
}

module.exports = {
  getActiveTests,
  createAttempt,
  getAttemptDetails,
  saveAnswer,
  nextSection,
  submitAttempt,
  getAttemptResult,
};