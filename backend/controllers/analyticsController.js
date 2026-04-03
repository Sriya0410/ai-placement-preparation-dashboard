const db = require("../config/db");

exports.getStudentAnalytics = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID not found in token",
      });
    }

    const [trendRows] = await db.query(
      `
      SELECT DATE(created_at) AS date,
             COALESCE(AVG(average_core_score), 0) AS score
      FROM readiness_predictions
      WHERE user_id = ?
      GROUP BY DATE(created_at)
      ORDER BY date ASC
      LIMIT 7
      `,
      [userId]
    );

    const [[coding]] = await db.query(
      `
      SELECT COALESCE(
        MAX(
          CASE
            WHEN total_count > 0 THEN (passed_count / total_count) * 100
            ELSE 0
          END
        ),
        0
      ) AS score
      FROM problem_submissions
      WHERE user_id = ?
      `,
      [userId]
    );

    const [[aptitude]] = await db.query(
      `
      SELECT COALESCE(MAX(percentage), 0) AS score
      FROM aptitude_tests
      WHERE user_id = ? AND status = 'SUBMITTED'
      `,
      [userId]
    );

    const [[communication]] = await db.query(
      `
      SELECT COALESCE(MAX(overall_score), 0) AS score
      FROM communication_attempts
      WHERE user_id = ?
      `,
      [userId]
    );

    const [[interview]] = await db.query(
      `
      SELECT COALESCE(MAX(overall_score), 0) AS score
      FROM mock_interview_attempts
      WHERE user_id = ?
      `,
      [userId]
    );

    const [[resume]] = await db.query(
      `
      SELECT COALESCE(MAX(ats_score), 0) AS score
      FROM resume_scores
      WHERE user_id = ?
      `,
      [userId]
    );

    const skills = [
      { name: "Coding", score: Math.round(Number(coding?.score || 0)) },
      { name: "Aptitude", score: Math.round(Number(aptitude?.score || 0)) },
      { name: "Communication", score: Math.round(Number(communication?.score || 0)) },
      { name: "Interview", score: Math.round(Number(interview?.score || 0)) },
      { name: "Resume", score: Math.round(Number(resume?.score || 0)) },
    ];

    const safeTrend =
      trendRows && trendRows.length
        ? trendRows.map((item) => ({
            date: item.date,
            score: Math.round(Number(item.score || 0)),
          }))
        : [
            {
              date: "Current",
              score: Math.round(
                skills.reduce((sum, item) => sum + item.score, 0) / skills.length
              ),
            },
          ];

    return res.status(200).json({
      success: true,
      data: {
        trend: safeTrend,
        skills,
      },
    });
  } catch (error) {
    console.error("getStudentAnalytics error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load student analytics",
      error: error.message,
    });
  }
};
exports.getAdminAnalytics = async (req, res) => {
  try {
    const role = req.user?.role;

    if (role !== "ADMIN" && role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    const [students] = await db.query(`
      SELECT id, name, email, branch
      FROM users
      WHERE role = 'student'
    `);

    const departmentMap = {};
    const weakModuleStats = {
      Coding: 0,
      Aptitude: 0,
      Communication: 0,
      Interview: 0,
      Resume: 0,
    };

    const topPerformers = [];
    const criticalList = [];

    let placementReady = 0;
    let moderatelyReady = 0;
    let notReady = 0;

    for (const student of students) {
      const userId = student.id;

      const [[coding]] = await db.query(
        `
        SELECT COALESCE(
          MAX(
            CASE
              WHEN total_count > 0 THEN (passed_count / total_count) * 100
              ELSE 0
            END
          ),
          0
        ) AS score
        FROM problem_submissions
        WHERE user_id = ?
        `,
        [userId]
      );

      const [[aptitude]] = await db.query(
        `
        SELECT COALESCE(MAX(percentage), 0) AS score
        FROM aptitude_tests
        WHERE user_id = ? AND status = 'SUBMITTED'
        `,
        [userId]
      );

      const [[communication]] = await db.query(
        `
        SELECT COALESCE(MAX(overall_score), 0) AS score
        FROM communication_attempts
        WHERE user_id = ?
        `,
        [userId]
      );

      const [[interview]] = await db.query(
        `
        SELECT COALESCE(MAX(overall_score), 0) AS score
        FROM mock_interview_attempts
        WHERE user_id = ?
        `,
        [userId]
      );

      const [[resume]] = await db.query(
        `
        SELECT COALESCE(MAX(ats_score), 0) AS score
        FROM resume_scores
        WHERE user_id = ?
        `,
        [userId]
      );

      const scores = {
        Coding: Math.round(Number(coding?.score || 0)),
        Aptitude: Math.round(Number(aptitude?.score || 0)),
        Communication: Math.round(Number(communication?.score || 0)),
        Interview: Math.round(Number(interview?.score || 0)),
        Resume: Math.round(Number(resume?.score || 0)),
      };

      const avgScore = Math.round(
        (scores.Coding +
          scores.Aptitude +
          scores.Communication +
          scores.Interview +
          scores.Resume) / 5
      );

      if (avgScore >= 80) placementReady++;
      else if (avgScore >= 60) moderatelyReady++;
      else notReady++;

      const branch = student.branch || "Unknown";

      if (!departmentMap[branch]) {
        departmentMap[branch] = {
          branch,
          totalScore: 0,
          count: 0,
        };
      }

      departmentMap[branch].totalScore += avgScore;
      departmentMap[branch].count += 1;

      let weakestModule = "Coding";
      let weakestScore = scores.Coding;

      Object.entries(scores).forEach(([module, score]) => {
        if (score < weakestScore) {
          weakestScore = score;
          weakestModule = module;
        }
      });

      weakModuleStats[weakestModule] += 1;

      topPerformers.push({
        name: student.name,
        email: student.email,
        branch,
        avgScore,
      });

      if (avgScore < 60) {
        criticalList.push({
          name: student.name,
          email: student.email,
          branch,
          weakestModule,
          avgScore,
        });
      }
    }

    const departmentPerformance = Object.values(departmentMap).map((item) => ({
      branch: item.branch,
      avgScore: Math.round(item.totalScore / item.count),
    }));

    const weakModuleStatsArray = Object.entries(weakModuleStats).map(
      ([module, count]) => ({
        module,
        count,
      })
    );

    topPerformers.sort((a, b) => b.avgScore - a.avgScore);
    criticalList.sort((a, b) => a.avgScore - b.avgScore);
    departmentPerformance.sort((a, b) => b.avgScore - a.avgScore);

    return res.status(200).json({
      success: true,
      data: {
        totalStudents: students.length,
        criticalStudents: criticalList.length,
        readinessCounts: {
          placementReady,
          moderatelyReady,
          notReady,
        },
        departmentPerformance,
        weakModuleStats: weakModuleStatsArray,
        topPerformers: topPerformers.slice(0, 5),
        criticalList: criticalList.slice(0, 10),
      },
    });
  } catch (error) {
    console.error("getAdminAnalytics error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load admin analytics",
      error: error.message,
    });
  }
};