const pool = require("../config/db");

function buildUnavailable(source, reason = null) {
  return {
    value: null,
    available: false,
    source,
    meta: reason ? { reason } : null,
  };
}

async function safeRun(fn, fallbackSource) {
  try {
    return await fn();
  } catch (error) {
    console.error(`Assessment autofill source failed [${fallbackSource}]:`, error);
    return buildUnavailable(fallbackSource, "query_failed");
  }
}

async function tableExists(tableName) {
  const [rows] = await pool.query(
    `
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = DATABASE()
      AND table_name = ?
    LIMIT 1
    `,
    [tableName]
  );

  return rows.length > 0;
}

async function getCodingScore(userId) {
  const [solvedRows] = await pool.query(
    `
    SELECT COUNT(DISTINCT problem_id) AS solvedCount
    FROM problem_submissions
    WHERE user_id = ? AND verdict = 'Accepted'
    `,
    [userId]
  );

  const [totalRows] = await pool.query(
    `
    SELECT COUNT(*) AS totalProblems
    FROM problems
    `
  );

  const solvedCount = Number(solvedRows[0]?.solvedCount || 0);
  const totalProblems = Number(totalRows[0]?.totalProblems || 0);

  const overallScore =
    totalProblems > 0
      ? Number(((solvedCount / totalProblems) * 100).toFixed(2))
      : 0;

  return {
    value: overallScore,
    available: true,
    source: "coding_practice",
    meta: {
      solvedCount,
      totalProblems,
      display: `${solvedCount}/${totalProblems}`,
    },
  };
}

async function getLatestAptitudeScore(userId) {
  const [rows] = await pool.query(
    `
    SELECT id, percentage, score, total_marks, submitted_at
    FROM aptitude_tests
    WHERE user_id = ?
      AND status = 'SUBMITTED'
    ORDER BY submitted_at DESC, id DESC
    LIMIT 1
    `,
    [userId]
  );

  if (!rows.length) {
    return buildUnavailable("aptitude_tests", "no_submitted_test");
  }

  const latest = rows[0];

  return {
    value: Number(Number(latest.percentage || 0).toFixed(2)),
    available: true,
    source: "aptitude_tests",
    meta: {
      testId: latest.id,
      rawScore: Number(latest.score || 0),
      totalMarks: Number(latest.total_marks || 0),
      submittedAt: latest.submitted_at,
    },
  };
}

async function getLatestResumeScore(userId) {
  const [rows] = await pool.query(
    `
    SELECT id, ats_score, score_label, analyzed_at
    FROM resume_scores
    WHERE user_id = ?
    ORDER BY analyzed_at DESC, id DESC
    LIMIT 1
    `,
    [userId]
  );

  if (!rows.length) {
    return buildUnavailable("resume_scores", "no_resume_score");
  }

  const latest = rows[0];

  return {
    value: Number(Number(latest.ats_score || 0).toFixed(2)),
    available: true,
    source: "resume_scores",
    meta: {
      scoreId: latest.id,
      scoreLabel: latest.score_label || null,
      analyzedAt: latest.analyzed_at,
    },
  };
}

async function getLatestCommunicationScore(userId) {
  const hasAttemptsTable = await tableExists("communication_attempts");

  if (hasAttemptsTable) {
    const [attemptRows] = await pool.query(
      `
      SELECT
        id,
        overall_score,
        confidence_score,
        clarity_score,
        grammar_score,
        fluency_score,
        vocabulary_score,
        attempt_date
      FROM communication_attempts
      WHERE user_id = ?
      ORDER BY attempt_date DESC, id DESC
      LIMIT 1
      `,
      [userId]
    );

    if (attemptRows.length) {
      const latest = attemptRows[0];

      return {
        value: Number(Number(latest.overall_score || 0).toFixed(2)),
        available: true,
        source: "communication_attempts",
        meta: {
          attemptId: latest.id,
          confidence_score: Number(latest.confidence_score || 0),
          clarity_score: Number(latest.clarity_score || 0),
          grammar_score: Number(latest.grammar_score || 0),
          fluency_score: Number(latest.fluency_score || 0),
          vocabulary_score: Number(latest.vocabulary_score || 0),
          attemptDate: latest.attempt_date,
        },
      };
    }
  }

  const hasCommunicationScoresTable = await tableExists("communication_scores");

  if (hasCommunicationScoresTable) {
    const [rows] = await pool.query(
      `
      SELECT id, score, source, created_at
      FROM communication_scores
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC
      LIMIT 1
      `,
      [userId]
    );

    if (rows.length) {
      const latest = rows[0];

      return {
        value: Number(Number(latest.score || 0).toFixed(2)),
        available: true,
        source: "communication_scores",
        meta: {
          communicationScoreId: latest.id,
          sourceType: latest.source || null,
          createdAt: latest.created_at,
        },
      };
    }
  }

  return buildUnavailable("communication", "no_communication_data");
}

exports.getAssessmentAutofill = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const [coding, aptitude, resume, communication] = await Promise.all([
      safeRun(() => getCodingScore(userId), "coding_practice"),
      safeRun(() => getLatestAptitudeScore(userId), "aptitude_tests"),
      safeRun(() => getLatestResumeScore(userId), "resume_scores"),
      safeRun(() => getLatestCommunicationScore(userId), "communication"),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        coding_score: coding.value,
        aptitude_score: aptitude.value,
        resume_score: resume.value,
        communication_score: communication.value,
        availability: {
          coding_score: coding.available,
          aptitude_score: aptitude.available,
          resume_score: resume.available,
          communication_score: communication.available,
        },
        sources: {
          coding_score: coding.source,
          aptitude_score: aptitude.source,
          resume_score: resume.source,
          communication_score: communication.source,
        },
        meta: {
          coding,
          aptitude,
          resume,
          communication,
        },
      },
    });
  } catch (error) {
    console.error("GET ASSESSMENT AUTOFILL ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch assessment autofill data",
    });
  }
};