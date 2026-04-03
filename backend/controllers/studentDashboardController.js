const pool = require('../config/db');

exports.getStudentDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    const [[coding]] = await pool.query(
      `SELECT COUNT(*) AS solved_count FROM problem_submissions WHERE user_id = ? AND verdict = 'Accepted'`,
      [userId]
    ).catch(() => [[{ solved_count: 0 }]]);

    const [[communication]] = await pool.query(
      `SELECT ROUND(AVG(overall_score), 2) AS communication_score FROM communication_attempts WHERE user_id = ?`,
      [userId]
    );

    const [[interview]] = await pool.query(
      `SELECT ROUND(AVG(overall_score), 2) AS interview_score FROM mock_interview_attempts WHERE user_id = ?`,
      [userId]
    );

    const [[readiness]] = await pool.query(
      `SELECT readiness_score, readiness_level, weak_areas, recommendation
       FROM readiness_predictions
       WHERE user_id = ?
       ORDER BY id DESC LIMIT 1`,
      [userId]
    ).catch(() => [[null]]);

    return res.json({
      ok: true,
      data: {
        solved_count: coding?.solved_count || 0,
        communication_score: Number(communication?.communication_score || 0),
        interview_score: Number(interview?.interview_score || 0),
        readiness_score: Number(readiness?.readiness_score || 0),
        readiness_level: readiness?.readiness_level || 'Not Available',
        weak_areas: readiness?.weak_areas || '',
        recommendation: readiness?.recommendation || ''
      }
    });
  } catch (error) {
    console.error('getStudentDashboard error:', error);
    return res.status(500).json({ ok: false, message: 'Failed to load dashboard data' });
  }
};