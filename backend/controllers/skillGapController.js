const db = require("../config/db");

const BENCHMARKS = {
  Coding: 75,
  Aptitude: 70,
  Communication: 75,
  Resume: 70,
  Interview: 72,
};

const getReadinessLevel = (score) => {
  if (score >= 80) return "Placement Ready";
  if (score >= 60) return "Moderately Ready";
  return "Not Ready";
};

// ================= STUDENT =================
exports.getStudentSkillGap = async (req, res) => {
  try {
    const userId = req.user.id;

    // CODING SCORE
    const [codingRows] = await db.query(
      `
      SELECT 
        COALESCE(MAX((passed_count / total_count) * 100), 0) AS score
      FROM problem_submissions
      WHERE user_id = ? AND total_count > 0
      `,
      [userId]
    );

    // APTITUDE SCORE
    const [aptitudeRows] = await db.query(
      `
      SELECT COALESCE(MAX(percentage), 0) AS score
      FROM aptitude_tests
      WHERE user_id = ? AND status = 'SUBMITTED'
      `,
      [userId]
    );

    // COMMUNICATION SCORE
    const [commRows] = await db.query(
      `
      SELECT COALESCE(MAX(overall_score), 0) AS score
      FROM communication_attempts
      WHERE user_id = ?
      `,
      [userId]
    );

    // INTERVIEW SCORE
    const [interviewRows] = await db.query(
      `
      SELECT COALESCE(MAX(overall_score), 0) AS score
      FROM mock_interview_attempts
      WHERE user_id = ?
      `,
      [userId]
    );

    // RESUME SCORE
    const [resumeRows] = await db.query(
      `
      SELECT COALESCE(MAX(ats_score), 0) AS score
      FROM resume_scores
      WHERE user_id = ?
      `,
      [userId]
    );

    const modules = [
      {
        name: "Coding",
        current: Math.round(codingRows[0].score || 0),
        target: BENCHMARKS.Coding,
      },
      {
        name: "Aptitude",
        current: Math.round(aptitudeRows[0].score || 0),
        target: BENCHMARKS.Aptitude,
      },
      {
        name: "Communication",
        current: Math.round(commRows[0].score || 0),
        target: BENCHMARKS.Communication,
      },
      {
        name: "Resume",
        current: Math.round(resumeRows[0].score || 0),
        target: BENCHMARKS.Resume,
      },
      {
        name: "Interview",
        current: Math.round(interviewRows[0].score || 0),
        target: BENCHMARKS.Interview,
      },
    ];

    const readinessScore = Math.round(
      modules.reduce((sum, m) => sum + m.current, 0) / modules.length
    );

    return res.json({
      success: true,
      data: {
        readinessScore,
        readinessLevel: getReadinessLevel(readinessScore),
        modules,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Error fetching skill gap",
    });
  }
};

// ================= ADMIN =================
exports.getAdminSkillGap = async (req, res) => {
  try {
    const [students] = await db.query(`
      SELECT id, name, email, branch
      FROM users
      WHERE role = 'student'
    `);

    const moduleStats = {
      Coding: 0,
      Aptitude: 0,
      Communication: 0,
      Resume: 0,
      Interview: 0,
    };

    const criticalList = [];

    for (const student of students) {
      const userId = student.id;

      const [[coding]] = await db.query(
        `SELECT COALESCE(MAX((passed_count / total_count) * 100),0) AS score 
         FROM problem_submissions WHERE user_id=? AND total_count>0`,
        [userId]
      );

      const [[apt]] = await db.query(
        `SELECT COALESCE(MAX(percentage),0) AS score 
         FROM aptitude_tests WHERE user_id=? AND status='SUBMITTED'`,
        [userId]
      );

      const [[comm]] = await db.query(
        `SELECT COALESCE(MAX(overall_score),0) AS score 
         FROM communication_attempts WHERE user_id=?`,
        [userId]
      );

      const [[intv]] = await db.query(
        `SELECT COALESCE(MAX(overall_score),0) AS score 
         FROM mock_interview_attempts WHERE user_id=?`,
        [userId]
      );

      const [[resume]] = await db.query(
        `SELECT COALESCE(MAX(ats_score),0) AS score 
         FROM resume_scores WHERE user_id=?`,
        [userId]
      );

      const scores = {
        Coding: coding.score,
        Aptitude: apt.score,
        Communication: comm.score,
        Resume: resume.score,
        Interview: intv.score,
      };

      let weakest = "";
      let maxGap = -1;

      Object.keys(scores).forEach((mod) => {
        const gap = Math.max(BENCHMARKS[mod] - scores[mod], 0);

        if (gap > 0) moduleStats[mod]++;

        if (gap > maxGap) {
          maxGap = gap;
          weakest = mod;
        }
      });

      if (maxGap >= 15) {
        criticalList.push({
          name: student.name,
          email: student.email,
          department: student.branch,
          weakestArea: weakest,
          gap: Math.round(maxGap),
        });
      }
    }

    const moduleStatsArray = Object.entries(moduleStats).map(
      ([module, count]) => ({ module, count })
    );

    const mostWeakSkill =
      moduleStatsArray.sort((a, b) => b.count - a.count)[0]?.module;

    res.json({
      success: true,
      data: {
        totalStudents: students.length,
        criticalStudents: criticalList.length,
        mostWeakSkill,
        moduleStats: moduleStatsArray,
        criticalList: criticalList.slice(0, 10),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Admin skill gap error",
    });
  }
};