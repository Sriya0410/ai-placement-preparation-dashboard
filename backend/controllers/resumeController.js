const pool = require("../config/db");
const { analyzeResume } = require("../utils/resumeScorer");

async function getResumeIdByUser(userId) {
  const [[resume]] = await pool.query(
    `SELECT id FROM student_resumes WHERE user_id = ?`,
    [userId]
  );
  return resume?.id || null;
}

async function clearResumeChildTables(resumeId) {
  await pool.query(`DELETE FROM resume_education WHERE resume_id = ?`, [resumeId]);
  await pool.query(`DELETE FROM resume_skills WHERE resume_id = ?`, [resumeId]);
  await pool.query(`DELETE FROM resume_projects WHERE resume_id = ?`, [resumeId]);
  await pool.query(`DELETE FROM resume_experience WHERE resume_id = ?`, [resumeId]);
  await pool.query(`DELETE FROM resume_certifications WHERE resume_id = ?`, [resumeId]);
  await pool.query(`DELETE FROM resume_achievements WHERE resume_id = ?`, [resumeId]);
}

const saveMyResume = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      full_name,
      email,
      phone,
      linkedin_url,
      github_url,
      portfolio_url,
      objective,
      education = [],
      skills = [],
      projects = [],
      experience = [],
      certifications = [],
      achievements = []
    } = req.body;

    if (!userId) {
      return res.status(401).json({ ok: false, message: "Invalid user token" });
    }

    if (!full_name || !email) {
      return res.status(400).json({ ok: false, message: "Full name and email are required" });
    }

    let resumeId = await getResumeIdByUser(userId);

    if (!resumeId) {
      const [insertResult] = await pool.query(
        `INSERT INTO student_resumes
        (user_id, full_name, email, phone, linkedin_url, github_url, portfolio_url, objective)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, full_name, email, phone || null, linkedin_url || null, github_url || null, portfolio_url || null, objective || null]
      );
      resumeId = insertResult.insertId;
    } else {
      await pool.query(
        `UPDATE student_resumes
         SET full_name = ?, email = ?, phone = ?, linkedin_url = ?, github_url = ?, portfolio_url = ?, objective = ?
         WHERE id = ?`,
        [full_name, email, phone || null, linkedin_url || null, github_url || null, portfolio_url || null, objective || null, resumeId]
      );
      await clearResumeChildTables(resumeId);
    }

    for (const item of education) {
      await pool.query(
        `INSERT INTO resume_education
        (resume_id, institution_name, degree, specialization, start_year, end_year, cgpa_percentage)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          resumeId,
          item.institution_name || "",
          item.degree || "",
          item.specialization || null,
          item.start_year || null,
          item.end_year || null,
          item.cgpa_percentage || null
        ]
      );
    }

    for (const item of skills) {
      await pool.query(
        `INSERT INTO resume_skills (resume_id, skill_name, skill_type)
         VALUES (?, ?, ?)`,
        [resumeId, item.skill_name || "", item.skill_type || "TECHNICAL"]
      );
    }

    for (const item of projects) {
      await pool.query(
        `INSERT INTO resume_projects
        (resume_id, title, description, tech_stack, github_url, live_url)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [
          resumeId,
          item.title || "",
          item.description || "",
          item.tech_stack || null,
          item.github_url || null,
          item.live_url || null
        ]
      );
    }

    for (const item of experience) {
      await pool.query(
        `INSERT INTO resume_experience
        (resume_id, company_name, role, start_date, end_date, description)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [
          resumeId,
          item.company_name || "",
          item.role || "",
          item.start_date || null,
          item.end_date || null,
          item.description || null
        ]
      );
    }

    for (const item of certifications) {
      await pool.query(
        `INSERT INTO resume_certifications
        (resume_id, title, provider, year)
        VALUES (?, ?, ?, ?)`,
        [resumeId, item.title || "", item.provider || null, item.year || null]
      );
    }

    for (const item of achievements) {
      await pool.query(
        `INSERT INTO resume_achievements (resume_id, achievement_text)
         VALUES (?, ?)`,
        [resumeId, item.achievement_text || ""]
      );
    }

    return res.json({
      ok: true,
      message: "Resume saved successfully",
      data: { resume_id: resumeId }
    });
  } catch (error) {
    console.error("saveMyResume error:", error);
    return res.status(500).json({ ok: false, message: "Failed to save resume" });
  }
};

const getMyResume = async (req, res) => {
  try {
    const userId = req.user.id;
    const resumeId = await getResumeIdByUser(userId);

    if (!resumeId) {
      return res.json({ ok: true, data: null });
    }

    const [[resume]] = await pool.query(`SELECT * FROM student_resumes WHERE id = ?`, [resumeId]);
    const [education] = await pool.query(`SELECT * FROM resume_education WHERE resume_id = ? ORDER BY id ASC`, [resumeId]);
    const [skills] = await pool.query(`SELECT * FROM resume_skills WHERE resume_id = ? ORDER BY id ASC`, [resumeId]);
    const [projects] = await pool.query(`SELECT * FROM resume_projects WHERE resume_id = ? ORDER BY id ASC`, [resumeId]);
    const [experience] = await pool.query(`SELECT * FROM resume_experience WHERE resume_id = ? ORDER BY id ASC`, [resumeId]);
    const [certifications] = await pool.query(`SELECT * FROM resume_certifications WHERE resume_id = ? ORDER BY id ASC`, [resumeId]);
    const [achievements] = await pool.query(`SELECT * FROM resume_achievements WHERE resume_id = ? ORDER BY id ASC`, [resumeId]);

    return res.json({
      ok: true,
      data: {
        ...resume,
        education,
        skills,
        projects,
        experience,
        certifications,
        achievements
      }
    });
  } catch (error) {
    console.error("getMyResume error:", error);
    return res.status(500).json({ ok: false, message: "Failed to fetch resume" });
  }
};

const analyzeMyResume = async (req, res) => {
  try {
    const userId = req.user.id;
    const resumeId = await getResumeIdByUser(userId);

    if (!resumeId) {
      return res.status(404).json({ ok: false, message: "Resume not found" });
    }

    const [[resume]] = await pool.query(`SELECT * FROM student_resumes WHERE id = ?`, [resumeId]);
    const [education] = await pool.query(`SELECT * FROM resume_education WHERE resume_id = ?`, [resumeId]);
    const [skills] = await pool.query(`SELECT * FROM resume_skills WHERE resume_id = ?`, [resumeId]);
    const [projects] = await pool.query(`SELECT * FROM resume_projects WHERE resume_id = ?`, [resumeId]);
    const [experience] = await pool.query(`SELECT * FROM resume_experience WHERE resume_id = ?`, [resumeId]);
    const [certifications] = await pool.query(`SELECT * FROM resume_certifications WHERE resume_id = ?`, [resumeId]);
    const [achievements] = await pool.query(`SELECT * FROM resume_achievements WHERE resume_id = ?`, [resumeId]);

    const analysis = analyzeResume({
      ...resume,
      education,
      skills,
      projects,
      experience,
      certifications,
      achievements
    });

    await pool.query(`DELETE FROM resume_scores WHERE resume_id = ?`, [resumeId]);

    await pool.query(
      `INSERT INTO resume_scores
      (resume_id, user_id, ats_score, score_label, missing_sections, weak_areas, keyword_suggestions, feedback)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        resumeId,
        userId,
        analysis.ats_score,
        analysis.score_label,
        analysis.missing_sections || null,
        analysis.weak_areas || null,
        analysis.keyword_suggestions || null,
        analysis.feedback || null
      ]
    );

    return res.json({
      ok: true,
      message: "Resume analyzed successfully",
      data: analysis
    });
  } catch (error) {
    console.error("analyzeMyResume error:", error);
    return res.status(500).json({ ok: false, message: "Failed to analyze resume" });
  }
};

const getMyResumeScore = async (req, res) => {
  try {
    const userId = req.user.id;
    const [[score]] = await pool.query(
      `SELECT * FROM resume_scores WHERE user_id = ? ORDER BY id DESC LIMIT 1`,
      [userId]
    );

    return res.json({ ok: true, data: score || null });
  } catch (error) {
    console.error("getMyResumeScore error:", error);
    return res.status(500).json({ ok: false, message: "Failed to fetch resume score" });
  }
};

const getAdminResumeList = async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.id AS resume_id, r.user_id, r.full_name, r.email, s.ats_score, s.score_label, s.analyzed_at
       FROM student_resumes r
       LEFT JOIN resume_scores s ON s.resume_id = r.id
       ORDER BY r.updated_at DESC`
    );

    return res.json({ ok: true, data: rows });
  } catch (error) {
    console.error("getAdminResumeList error:", error);
    return res.status(500).json({ ok: false, message: "Failed to fetch admin resumes" });
  }
};

const getAdminResumeAnalytics = async (_req, res) => {
  try {
    const [[summary]] = await pool.query(
      `SELECT
        COUNT(*) AS total_analyzed,
        ROUND(AVG(ats_score), 2) AS avg_ats_score,
        ROUND(MAX(ats_score), 2) AS best_ats_score,
        ROUND(MIN(ats_score), 2) AS lowest_ats_score
       FROM resume_scores`
    );

    return res.json({ ok: true, data: summary || {} });
  } catch (error) {
    console.error("getAdminResumeAnalytics error:", error);
    return res.status(500).json({ ok: false, message: "Failed to fetch resume analytics" });
  }
};

module.exports = {
  saveMyResume,
  getMyResume,
  analyzeMyResume,
  getMyResumeScore,
  getAdminResumeList,
  getAdminResumeAnalytics
};