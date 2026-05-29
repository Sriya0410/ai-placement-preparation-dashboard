const db = require("../config/db");

const BENCHMARKS = {
  Coding: 75,
  Aptitude: 70,
  Communication: 75,
  Interview: 72,
  Resume: 70,
  Profile: 85,
};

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

const getReadinessLevel = (score) => {
  if (score >= 80) return "Placement Ready";
  if (score >= 60) return "Moderately Ready";
  return "Needs Improvement";
};

const getReadinessMeaning = (score) => {
  if (score >= 80) {
    return "You are performing well across most placement modules. Continue practicing to maintain consistency.";
  }

  if (score >= 60) {
    return "You are progressing well, but some important modules still need focused improvement before placements.";
  }

  return "You need structured preparation. Focus first on the modules with the highest skill gap.";
};

const getGapLevel = (gap) => {
  if (gap <= 0) return "Strong";
  if (gap <= 10) return "Mild Gap";
  if (gap <= 20) return "Moderate Gap";
  return "Critical Gap";
};

const getPriority = (gap) => {
  if (gap <= 0) return "Low";
  if (gap <= 10) return "Medium";
  if (gap <= 20) return "High";
  return "Urgent";
};

const getMeaning = (moduleName, current, target, gap) => {
  const name = String(moduleName || "").toLowerCase();

  if (gap <= 0) {
    return `Your ${moduleName} score is meeting the target benchmark. Keep practicing regularly to maintain this level.`;
  }

  if (name.includes("coding")) {
    return `Your coding score is ${current}%, but the target is ${target}%. This means you need to improve problem-solving, coding accuracy, and DSA concepts.`;
  }

  if (name.includes("aptitude")) {
    return `Your aptitude score is ${current}%, while the expected target is ${target}%. You need to improve speed, accuracy, and logical thinking.`;
  }

  if (name.includes("communication")) {
    return `Your communication score is ${current}%, but the target is ${target}%. This may affect HR answers, project explanation, and interview confidence.`;
  }

  if (name.includes("interview")) {
    return `Your interview score is ${current}%, while the target is ${target}%. You need more practice in answer structure, confidence, and technical explanation.`;
  }

  if (name.includes("resume")) {
    return `Your resume score is ${current}%, but the target is ${target}%. Your resume needs stronger project points, keywords, formatting, and achievements.`;
  }

  if (name.includes("profile")) {
    return `Your profile completion score is ${current}%, while the target is ${target}%. Complete your academic and personal details for better analysis.`;
  }

  return `Your current score is below the target. Focused practice is required to reduce this gap.`;
};

const getRecommendation = (moduleName, gap) => {
  const name = String(moduleName || "").toLowerCase();

  if (gap <= 0) {
    return "You are meeting the expected benchmark. Continue consistent practice.";
  }

  if (name.includes("coding")) {
    return "Solve 2–3 coding problems daily. Focus on arrays, strings, loops, recursion, sorting, searching, and basic DSA.";
  }

  if (name.includes("aptitude")) {
    return "Practice percentages, ratios, averages, time and work, profit and loss, number series, and logical reasoning.";
  }

  if (name.includes("communication")) {
    return "Practice speaking for 2 minutes daily. Prepare answers for self-introduction, strengths, weakness, and project explanation.";
  }

  if (name.includes("interview")) {
    return "Attend mock interviews regularly. Use the STAR method and explain technical answers step-by-step.";
  }

  if (name.includes("resume")) {
    return "Add strong project descriptions, technologies used, GitHub links, measurable achievements, and ATS-friendly keywords.";
  }

  if (name.includes("profile")) {
    return "Update phone number, college, branch, CGPA, skills, projects, and profile details.";
  }

  return "Work consistently on this area to reduce your skill gap.";
};

const getSingleScore = async (query, params = []) => {
  try {
    const [[row]] = await db.query(query, params);
    return safeScore(row?.score);
  } catch (error) {
    console.error("Skill gap score query failed:", error.message);
    return 0;
  }
};

const buildModule = (name, current) => {
  const target = BENCHMARKS[name] || 70;
  const currentScore = safeScore(current);
  const gap = Math.max(target - currentScore, 0);

  return {
    name,
    current: currentScore,
    target,
    gap,
    level: getGapLevel(gap),
    priority: getPriority(gap),
    meaning: getMeaning(name, currentScore, target, gap),
    recommendation: getRecommendation(name, gap),
    progress:
      target > 0 ? Math.min(Math.round((currentScore / target) * 100), 100) : 0,
  };
};

const getStudentScores = async (userId) => {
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
    WHERE user_id = ? AND completed_at IS NOT NULL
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

  return {
    Coding: codingScore,
    Aptitude: aptitudeScore,
    Communication: communicationScore,
    Interview: interviewScore,
    Resume: resumeScore,
    Profile: profileScore,
  };
};

const buildSevenDayPlan = (weakAreas = []) => {
  const first = weakAreas[0]?.name || "Coding";
  const second = weakAreas[1]?.name || "Communication";
  const third = weakAreas[2]?.name || "Interview";

  return [
    {
      day: "Day 1",
      title: `Focus on ${first}`,
      task: `Study basics and practice one improvement activity related to ${first}.`,
    },
    {
      day: "Day 2",
      title: `${first} Practice`,
      task: `Spend at least 45 minutes practicing ${first} and note your mistakes.`,
    },
    {
      day: "Day 3",
      title: `Improve ${second}`,
      task: `Practice ${second} using timed exercises or sample questions.`,
    },
    {
      day: "Day 4",
      title: `Revise ${third}`,
      task: `Work on ${third} and review feedback from previous attempts.`,
    },
    {
      day: "Day 5",
      title: "Resume/Profile Improvement",
      task: "Update resume, projects, skills, profile details, and important achievements.",
    },
    {
      day: "Day 6",
      title: "Mock Practice",
      task: "Take one mock test or mock interview and compare your score with the target.",
    },
    {
      day: "Day 7",
      title: "Progress Review",
      task: "Review all weak areas, retake practice, and check if your gap reduced.",
    },
  ];
};

const buildSkillGapPayload = async (userId) => {
  const scores = await getStudentScores(userId);

  const modules = [
    buildModule("Coding", scores.Coding),
    buildModule("Aptitude", scores.Aptitude),
    buildModule("Communication", scores.Communication),
    buildModule("Interview", scores.Interview),
    buildModule("Resume", scores.Resume),
    buildModule("Profile", scores.Profile),
  ];

  const readinessScore = safeScore(
    modules.reduce((sum, item) => sum + item.current, 0) / modules.length
  );

  const weakAreas = modules
    .filter((item) => item.gap > 0)
    .sort((a, b) => b.gap - a.gap);

  const strongAreas = modules
    .filter((item) => item.gap <= 0)
    .sort((a, b) => b.current - a.current);

  const criticalAreas = modules
    .filter((item) => item.priority === "Urgent" || item.priority === "High")
    .sort((a, b) => b.gap - a.gap);

  const topFocus =
    weakAreas.length > 0 ? weakAreas[0].name : "Maintain current performance";

  return {
    readinessScore,
    readinessLevel: getReadinessLevel(readinessScore),
    readinessMeaning: getReadinessMeaning(readinessScore),
    topFocus,
    weakAreas,
    strongAreas,
    criticalAreas,
    sevenDayPlan: buildSevenDayPlan(weakAreas),
    modules,
  };
};

exports.getStudentSkillGap = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        ok: false,
        message: "Invalid user token",
      });
    }

    const data = await buildSkillGapPayload(userId);

    return res.status(200).json({
      success: true,
      ok: true,
      data,
    });
  } catch (error) {
    console.error("getStudentSkillGap error:", error);

    return res.status(500).json({
      success: false,
      ok: false,
      message: "Error fetching skill gap",
      error: error.message,
    });
  }
};

exports.getAdminSkillGap = async (req, res) => {
  try {
    const role = req.user?.role;

    if (role !== "ADMIN" && role !== "admin" && role !== "Admin") {
      return res.status(403).json({
        success: false,
        ok: false,
        message: "Access denied. Admin only.",
      });
    }

    const [students] = await db.query(
      `
      SELECT id, name, email, branch, role
      FROM users
      WHERE role IN ('STUDENT', 'student', 'Student', 'USER', 'user')
      ORDER BY id DESC
      `
    );

    const moduleStats = {
      Coding: 0,
      Aptitude: 0,
      Communication: 0,
      Interview: 0,
      Resume: 0,
      Profile: 0,
    };

    const criticalList = [];
    const studentReports = [];

    for (const student of students) {
      const payload = await buildSkillGapPayload(student.id);

      payload.modules.forEach((item) => {
        if (item.gap > 0) {
          moduleStats[item.name] += 1;
        }
      });

      const weakestArea =
        payload.weakAreas.length > 0 ? payload.weakAreas[0] : null;

      const report = {
        id: student.id,
        name: student.name || "Student",
        email: student.email || "N/A",
        department: student.branch || "Unknown",
        role: student.role,
        readinessScore: payload.readinessScore,
        readinessLevel: payload.readinessLevel,
        topFocus: payload.topFocus,
        weakestArea: weakestArea?.name || "No major gap",
        gap: weakestArea?.gap || 0,
        priority: weakestArea?.priority || "Low",
        modules: payload.modules,
        weakAreas: payload.weakAreas,
        strongAreas: payload.strongAreas,
        criticalAreas: payload.criticalAreas,
      };

      studentReports.push(report);

      if (weakestArea && weakestArea.gap >= 15) {
        criticalList.push({
          id: student.id,
          name: student.name || "Student",
          email: student.email || "N/A",
          department: student.branch || "Unknown",
          weakestArea: weakestArea.name,
          gap: weakestArea.gap,
          priority: weakestArea.priority,
          readinessScore: payload.readinessScore,
          readinessLevel: payload.readinessLevel,
        });
      }
    }

    const moduleStatsArray = Object.entries(moduleStats).map(
      ([module, count]) => ({
        module,
        count,
      })
    );

    const mostWeakSkill =
      [...moduleStatsArray].sort((a, b) => b.count - a.count)[0]?.module ||
      "Not Available";

    return res.status(200).json({
      success: true,
      ok: true,
      data: {
        totalStudents: students.length,
        criticalStudents: criticalList.length,
        mostWeakSkill,
        moduleStats: moduleStatsArray,
        criticalList: criticalList.slice(0, 20),
        studentReports,
      },
    });
  } catch (error) {
    console.error("getAdminSkillGap error:", error);

    return res.status(500).json({
      success: false,
      ok: false,
      message: "Admin skill gap error",
      error: error.message,
    });
  }
};