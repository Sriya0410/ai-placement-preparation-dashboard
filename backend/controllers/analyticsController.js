const db = require("../config/db");

const safeScore = (value) => {
  const num = Math.round(Number(value || 0));
  if (Number.isNaN(num)) return 0;
  return Math.max(0, Math.min(num, 100));
};

const calculateProfileScore = (user = {}) => {
  const fields = [
    user.name,
    user.email,
    user.phone,
    user.college,
    user.branch,
    user.cgpa,
  ];

  const filled = fields.filter((item) => String(item || "").trim()).length;
  return Math.round((filled / fields.length) * 100);
};

const getSingleScore = async (query, params = []) => {
  try {
    const [[row]] = await db.query(query, params);
    return safeScore(row?.score);
  } catch (error) {
    console.error("Score query failed:", error.message);
    return 0;
  }
};

exports.getStudentAnalytics = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID not found in token",
      });
    }

    let profileScore = 0;

    try {
      const [[user]] = await db.query(
        `
        SELECT id, name, email, phone, college, branch, cgpa
        FROM users
        WHERE id = ?
        LIMIT 1
        `,
        [userId]
      );

      profileScore = calculateProfileScore(user || {});
    } catch (error) {
      console.error("Profile score query failed:", error.message);
    }

    const codingScore = await getSingleScore(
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

    const aptitudeScore = await getSingleScore(
      `
      SELECT COALESCE(MAX(percentage), 0) AS score
      FROM aptitude_tests
      WHERE user_id = ? AND status = 'SUBMITTED'
      `,
      [userId]
    );

    const communicationScore = await getSingleScore(
      `
      SELECT COALESCE(MAX(overall_score), 0) AS score
      FROM communication_attempts
      WHERE user_id = ?
      `,
      [userId]
    );

    const interviewScore = await getSingleScore(
      `
      SELECT COALESCE(MAX(overall_score), 0) AS score
      FROM mock_interview_attempts
      WHERE user_id = ?
      `,
      [userId]
    );

    const resumeScore = await getSingleScore(
      `
      SELECT COALESCE(MAX(ats_score), 0) AS score
      FROM resume_scores
      WHERE user_id = ?
      `,
      [userId]
    );

    const skills = [
      { name: "Coding", score: codingScore },
      { name: "Aptitude", score: aptitudeScore },
      { name: "Communication", score: communicationScore },
      { name: "Interview", score: interviewScore },
      { name: "Resume", score: resumeScore },
      { name: "Profile", score: profileScore },
    ];

    const averageScore = safeScore(
      skills.reduce((sum, item) => sum + item.score, 0) / skills.length
    );

    let trendRows = [];

    try {
      const [rows] = await db.query(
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

      trendRows = rows || [];
    } catch (error) {
      console.error("Trend query failed:", error.message);
    }

    const trend =
      trendRows.length > 0
        ? trendRows.map((item) => ({
            date: item.date,
            score: safeScore(item.score),
          }))
        : [
            {
              date: "Current",
              score: averageScore,
            },
          ];

    return res.status(200).json({
      success: true,
      data: {
        averageScore,
        readinessLabel:
          averageScore >= 80
            ? "Placement Ready"
            : averageScore >= 60
            ? "Improving"
            : "Needs Focus",
        trend,
        skills,
        scores: {
          coding: codingScore,
          aptitude: aptitudeScore,
          communication: communicationScore,
          interview: interviewScore,
          resume: resumeScore,
          profile: profileScore,
        },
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
      SELECT id, name, email, branch, phone, college, cgpa
      FROM users
      WHERE role = 'student' OR role = 'STUDENT'
    `);

    const departmentMap = {};

    const weakModuleStats = {
      Coding: 0,
      Aptitude: 0,
      Communication: 0,
      Interview: 0,
      Resume: 0,
      Profile: 0,
    };

    const topPerformers = [];
    const criticalList = [];

    let placementReady = 0;
    let moderatelyReady = 0;
    let notReady = 0;

    for (const student of students) {
      const userId = student.id;

      const coding = await getSingleScore(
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

      const aptitude = await getSingleScore(
        `
        SELECT COALESCE(MAX(percentage), 0) AS score
        FROM aptitude_tests
        WHERE user_id = ? AND status = 'SUBMITTED'
        `,
        [userId]
      );

      const communication = await getSingleScore(
        `
        SELECT COALESCE(MAX(overall_score), 0) AS score
        FROM communication_attempts
        WHERE user_id = ?
        `,
        [userId]
      );

      const interview = await getSingleScore(
        `
        SELECT COALESCE(MAX(overall_score), 0) AS score
        FROM mock_interview_attempts
        WHERE user_id = ?
        `,
        [userId]
      );

      const resume = await getSingleScore(
        `
        SELECT COALESCE(MAX(ats_score), 0) AS score
        FROM resume_scores
        WHERE user_id = ?
        `,
        [userId]
      );

      const profile = calculateProfileScore(student);

      const scores = {
        Coding: coding,
        Aptitude: aptitude,
        Communication: communication,
        Interview: interview,
        Resume: resume,
        Profile: profile,
      };

      const avgScore = safeScore(
        Object.values(scores).reduce((sum, score) => sum + score, 0) /
          Object.values(scores).length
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

      Object.entries(scores).forEach(([moduleName, score]) => {
        if (score < weakestScore) {
          weakestScore = score;
          weakestModule = moduleName;
        }
      });

      weakModuleStats[weakestModule] += 1;

      topPerformers.push({
        name: student.name,
        email: student.email,
        branch,
        avgScore,
        scores,
      });

      if (avgScore < 60) {
        criticalList.push({
          name: student.name,
          email: student.email,
          branch,
          weakestModule,
          avgScore,
          scores,
        });
      }
    }

    const departmentPerformance = Object.values(departmentMap).map((item) => ({
      branch: item.branch,
      avgScore: safeScore(item.totalScore / item.count),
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