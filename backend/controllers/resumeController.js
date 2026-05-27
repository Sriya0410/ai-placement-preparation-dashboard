const pool = require("../config/db");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const { analyzeResume, analyzeResumeText } = require("../utils/resumeScorer");

async function getResumeIdByUser(userId, conn = pool) {
  const [[resume]] = await conn.query(
    `SELECT id FROM student_resumes WHERE user_id = ? LIMIT 1`,
    [userId]
  );

  return resume?.id || null;
}

async function getUserBasicInfo(userId, conn = pool) {
  try {
    const [[user]] = await conn.query(
      `SELECT name, email FROM users WHERE id = ? LIMIT 1`,
      [userId]
    );

    return user || null;
  } catch (error) {
    console.error("getUserBasicInfo error:", error);
    return null;
  }
}

function cleanRows(items = [], requiredKey) {
  if (!Array.isArray(items)) return [];
  return items.filter((item) => String(item?.[requiredKey] || "").trim());
}

function normalizeUrl(url = "") {
  const value = String(url || "").trim();

  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;

  return `https://${value}`;
}

function safeText(value = "") {
  const text = String(value || "").trim();
  return text || null;
}

function scoreLabel(score) {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Strong";
  if (score >= 55) return "Good";
  if (score >= 40) return "Basic";
  return "Poor";
}

function uniqueList(items = []) {
  return [...new Set(items.filter(Boolean))];
}

async function clearResumeChildTables(resumeId, conn = pool) {
  await conn.query(`DELETE FROM resume_education WHERE resume_id = ?`, [
    resumeId,
  ]);

  await conn.query(`DELETE FROM resume_skills WHERE resume_id = ?`, [
    resumeId,
  ]);

  await conn.query(`DELETE FROM resume_projects WHERE resume_id = ?`, [
    resumeId,
  ]);

  await conn.query(`DELETE FROM resume_experience WHERE resume_id = ?`, [
    resumeId,
  ]);

  await conn.query(`DELETE FROM resume_certifications WHERE resume_id = ?`, [
    resumeId,
  ]);

  await conn.query(`DELETE FROM resume_achievements WHERE resume_id = ?`, [
    resumeId,
  ]);
}

async function fetchResumeBundle(resumeId, conn = pool) {
  const [[resume]] = await conn.query(
    `SELECT * FROM student_resumes WHERE id = ? LIMIT 1`,
    [resumeId]
  );

  if (!resume) return null;

  const [education] = await conn.query(
    `SELECT * FROM resume_education WHERE resume_id = ? ORDER BY id ASC`,
    [resumeId]
  );

  const [skills] = await conn.query(
    `SELECT * FROM resume_skills WHERE resume_id = ? ORDER BY id ASC`,
    [resumeId]
  );

  const [projects] = await conn.query(
    `SELECT * FROM resume_projects WHERE resume_id = ? ORDER BY id ASC`,
    [resumeId]
  );

  const [experience] = await conn.query(
    `SELECT * FROM resume_experience WHERE resume_id = ? ORDER BY id ASC`,
    [resumeId]
  );

  const [certifications] = await conn.query(
    `SELECT * FROM resume_certifications WHERE resume_id = ? ORDER BY id ASC`,
    [resumeId]
  );

  const [achievements] = await conn.query(
    `SELECT * FROM resume_achievements WHERE resume_id = ? ORDER BY id ASC`,
    [resumeId]
  );

  return {
    ...resume,
    selected_template: resume.selected_template || "modern",
    linkedin_url: normalizeUrl(resume.linkedin_url),
    github_url: normalizeUrl(resume.github_url),
    portfolio_url: normalizeUrl(resume.portfolio_url),
    education: education || [],
    skills: skills || [],
    projects: (projects || []).map((item) => ({
      ...item,
      github_url: normalizeUrl(item.github_url),
      live_url: normalizeUrl(item.live_url),
    })),
    experience: experience || [],
    certifications: certifications || [],
    achievements: achievements || [],
  };
}

async function upsertResumeScore({ userId, resumeId, analysis }, conn = pool) {
  await conn.query(`DELETE FROM resume_scores WHERE resume_id = ?`, [resumeId]);

  await conn.query(
    `
    INSERT INTO resume_scores
    (
      resume_id,
      user_id,
      ats_score,
      score_label,
      missing_sections,
      weak_areas,
      keyword_suggestions,
      feedback
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      resumeId,
      userId,
      analysis.ats_score,
      analysis.score_label,
      analysis.missing_sections || null,
      analysis.weak_areas || null,
      analysis.keyword_suggestions || null,
      analysis.feedback || null,
    ]
  );
}

function extractEmail(text = "") {
  const match = text.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i);
  return match ? match[0] : "";
}

function extractPhone(text = "") {
  const match = text.match(/(?:\+91[\s-]?)?[6-9]\d{9}\b/);
  return match ? match[0] : "";
}

function extractName(text = "") {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines.slice(0, 10)) {
    if (
      line.length >= 3 &&
      line.length <= 60 &&
      !line.includes("@") &&
      !/\d{4,}/.test(line) &&
      /^[A-Za-z.\s]+$/.test(line)
    ) {
      return line;
    }
  }

  return "";
}

function countKeywordMatches(text = "", keywords = []) {
  const lower = text.toLowerCase();

  return keywords.filter((keyword) =>
    lower.includes(String(keyword).toLowerCase())
  ).length;
}

function buildAnalysisFromRawText(text = "") {
  const lower = text.toLowerCase();

  const hasEmail = /\S+@\S+\.\S+/.test(text);
  const hasPhone = /(?:\+91[\s-]?)?[6-9]\d{9}\b/.test(text);

  const hasEducation =
    lower.includes("education") ||
    lower.includes("b.tech") ||
    lower.includes("bachelor") ||
    lower.includes("degree") ||
    lower.includes("mca") ||
    lower.includes("bca");

  const hasSkills =
    lower.includes("skills") ||
    lower.includes("technical skills") ||
    lower.includes("technologies");

  const hasProjects = lower.includes("project") || lower.includes("projects");

  const hasExperience =
    lower.includes("experience") ||
    lower.includes("internship") ||
    lower.includes("work experience");

  const hasCertifications =
    lower.includes("certification") ||
    lower.includes("certifications") ||
    lower.includes("course");

  const hasAchievements =
    lower.includes("achievement") ||
    lower.includes("achievements") ||
    lower.includes("activities");

  const hasGithub = lower.includes("github");
  const hasLinkedin = lower.includes("linkedin");

  const roleKeywords = [
    "java",
    "python",
    "javascript",
    "html",
    "css",
    "react",
    "node",
    "express",
    "mysql",
    "mongodb",
    "sql",
    "api",
    "rest",
    "git",
    "github",
    "data structures",
    "oops",
    "dbms",
    "operating systems",
    "problem solving",
    "communication",
    "teamwork",
    "full stack",
    "frontend",
    "backend",
    "machine learning",
    "ai",
    "cloud",
  ];

  const actionVerbs = [
    "developed",
    "built",
    "designed",
    "implemented",
    "created",
    "managed",
    "optimized",
    "integrated",
    "analyzed",
    "deployed",
    "tested",
    "improved",
  ];

  let score = 0;
  const missingSections = [];
  const weakAreas = [];
  const keywordSuggestions = [];

  if (hasEmail) score += 8;
  else missingSections.push("Email");

  if (hasPhone) score += 6;
  else missingSections.push("Phone");

  if (hasEducation) score += 12;
  else missingSections.push("Education");

  if (hasSkills) score += 15;
  else {
    missingSections.push("Technical Skills");
    weakAreas.push("Add a dedicated technical skills section");
  }

  if (hasProjects) score += 18;
  else {
    missingSections.push("Projects");
    weakAreas.push("Add projects with title, technologies, features, and impact");
  }

  if (hasExperience) score += 8;
  else if (hasProjects) {
    score += 4;
    weakAreas.push(
      "No formal experience found. Strengthen project descriptions for fresher resume"
    );
  } else {
    weakAreas.push("Add internship, training, freelance, or practical experience");
  }

  if (hasCertifications) score += 6;
  else weakAreas.push("Add certifications or online courses");

  if (hasAchievements) score += 4;
  else weakAreas.push("Add achievements, activities, or leadership points");

  if (hasGithub) score += 4;
  else keywordSuggestions.push("Add GitHub profile");

  if (hasLinkedin) score += 4;
  else keywordSuggestions.push("Add LinkedIn profile");

  const keywordHits = countKeywordMatches(text, roleKeywords);

  if (keywordHits >= 12) score += 10;
  else if (keywordHits >= 8) score += 7;
  else if (keywordHits >= 5) score += 4;
  else {
    weakAreas.push("Increase ATS-friendly role keywords");
    keywordSuggestions.push(
      "Add keywords like Java, Python, React, Node.js, SQL, REST API, Git, DBMS, OOPs, Data Structures"
    );
  }

  const actionVerbHits = countKeywordMatches(text, actionVerbs);

  if (actionVerbHits >= 5) score += 5;
  else {
    weakAreas.push(
      "Use action verbs like developed, implemented, optimized, integrated, deployed"
    );
  }

  if (/\b\d+(\+|%|x|k)?\b/i.test(text)) score += 4;
  else weakAreas.push("Add measurable impact such as percentages, counts, or results");

  score = Math.min(Math.round(score), 100);

  return {
    ats_score: Number(score.toFixed(2)),
    score_label: scoreLabel(score),
    missing_sections: uniqueList(missingSections).join(", "),
    weak_areas: uniqueList(weakAreas).join(", "),
    keyword_suggestions: uniqueList(keywordSuggestions).join(", "),
    feedback: `Your uploaded resume scored ${score}/100. This score is calculated using ATS-style checks such as contact details, required resume sections, technical keywords, project strength, action verbs, and measurable impact.`,
  };
}

/* =========================
   STUDENT: GET RESUME
========================= */

const getMyResume = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;

    if (!userId) {
      return res.status(401).json({
        ok: false,
        success: false,
        message: "Invalid user token",
      });
    }

    const resumeId = await getResumeIdByUser(userId);

    if (!resumeId) {
      const user = await getUserBasicInfo(userId);

      return res.status(200).json({
        ok: true,
        success: true,
        data: user
          ? {
              selected_template: "modern",
              full_name: user.name || "",
              email: user.email || "",
              phone: "",
              linkedin_url: "",
              github_url: "",
              portfolio_url: "",
              objective: "",
              education: [],
              skills: [],
              projects: [],
              experience: [],
              certifications: [],
              achievements: [],
            }
          : null,
      });
    }

    const resumeBundle = await fetchResumeBundle(resumeId);

    return res.status(200).json({
      ok: true,
      success: true,
      data: resumeBundle,
    });
  } catch (error) {
    console.error("getMyResume error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to fetch resume",
      error: error.message,
    });
  }
};

/* =========================
   STUDENT: SAVE RESUME
========================= */

const saveMyResume = async (req, res) => {
  const conn = await pool.getConnection();

  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;

    let {
      selected_template = "modern",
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
      achievements = [],
    } = req.body;

    if (!userId) {
      conn.release();
      return res.status(401).json({
        ok: false,
        success: false,
        message: "Invalid user token",
      });
    }

    if (!String(full_name || "").trim() || !String(email || "").trim()) {
      conn.release();
      return res.status(400).json({
        ok: false,
        success: false,
        message: "Full name and email are required",
      });
    }

    education = cleanRows(education, "institution_name");
    skills = cleanRows(skills, "skill_name");
    projects = cleanRows(projects, "title");
    experience = cleanRows(experience, "company_name");
    certifications = cleanRows(certifications, "title");
    achievements = cleanRows(achievements, "achievement_text");

    await conn.beginTransaction();

    const cleanTemplate = String(selected_template || "modern").trim();

    let finalTemplate = "modern";

    try {
      const [[template]] = await conn.query(
        `
        SELECT template_key
        FROM resume_templates
        WHERE template_key = ? AND is_active = 1
        LIMIT 1
        `,
        [cleanTemplate]
      );

      if (template?.template_key) {
        finalTemplate = template.template_key;
      }
    } catch (_error) {
      finalTemplate = cleanTemplate || "modern";
    }

    let resumeId = await getResumeIdByUser(userId, conn);

    const payload = [
      finalTemplate,
      full_name.trim(),
      email.trim(),
      safeText(phone),
      normalizeUrl(linkedin_url),
      normalizeUrl(github_url),
      normalizeUrl(portfolio_url),
      safeText(objective),
    ];

    if (!resumeId) {
      const [insertResult] = await conn.query(
        `
        INSERT INTO student_resumes
        (
          user_id,
          selected_template,
          full_name,
          email,
          phone,
          linkedin_url,
          github_url,
          portfolio_url,
          objective
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [userId, ...payload]
      );

      resumeId = insertResult.insertId;
    } else {
      await conn.query(
        `
        UPDATE student_resumes
        SET selected_template = ?,
            full_name = ?,
            email = ?,
            phone = ?,
            linkedin_url = ?,
            github_url = ?,
            portfolio_url = ?,
            objective = ?
        WHERE id = ?
        `,
        [...payload, resumeId]
      );

      await clearResumeChildTables(resumeId, conn);
    }

    for (const item of education) {
      await conn.query(
        `
        INSERT INTO resume_education
        (
          resume_id,
          institution_name,
          degree,
          specialization,
          start_year,
          end_year,
          cgpa_percentage
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [
          resumeId,
          String(item.institution_name || "").trim(),
          String(item.degree || "").trim(),
          safeText(item.specialization),
          safeText(item.start_year),
          safeText(item.end_year),
          safeText(item.cgpa_percentage),
        ]
      );
    }

    for (const item of skills) {
      await conn.query(
        `
        INSERT INTO resume_skills
        (resume_id, skill_name, skill_type)
        VALUES (?, ?, ?)
        `,
        [
          resumeId,
          String(item.skill_name || "").trim(),
          String(item.skill_type || "TECHNICAL").trim() || "TECHNICAL",
        ]
      );
    }

    for (const item of projects) {
      await conn.query(
        `
        INSERT INTO resume_projects
        (
          resume_id,
          project_type,
          title,
          description,
          tech_stack,
          github_url,
          live_url
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [
          resumeId,
          safeText(item.project_type),
          String(item.title || "").trim(),
          safeText(item.description) || "",
          safeText(item.tech_stack),
          normalizeUrl(item.github_url),
          normalizeUrl(item.live_url),
        ]
      );
    }

    for (const item of experience) {
      await conn.query(
        `
        INSERT INTO resume_experience
        (
          resume_id,
          experience_type,
          company_name,
          role,
          start_date,
          end_date,
          description
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [
          resumeId,
          safeText(item.experience_type),
          String(item.company_name || "").trim(),
          String(item.role || "").trim(),
          safeText(item.start_date),
          safeText(item.end_date),
          safeText(item.description),
        ]
      );
    }

    for (const item of certifications) {
      await conn.query(
        `
        INSERT INTO resume_certifications
        (resume_id, title, provider, year)
        VALUES (?, ?, ?, ?)
        `,
        [
          resumeId,
          String(item.title || "").trim(),
          safeText(item.provider),
          safeText(item.year),
        ]
      );
    }

    for (const item of achievements) {
      await conn.query(
        `
        INSERT INTO resume_achievements
        (resume_id, achievement_text)
        VALUES (?, ?)
        `,
        [resumeId, String(item.achievement_text || "").trim()]
      );
    }

    const resumeBundle = await fetchResumeBundle(resumeId, conn);
    const analysis = analyzeResume(resumeBundle || {});

    await upsertResumeScore({ userId, resumeId, analysis }, conn);

    await conn.commit();
    conn.release();

    return res.status(200).json({
      ok: true,
      success: true,
      message: "Resume saved and score updated successfully",
      data: {
        resume_id: resumeId,
        score: analysis,
        resume: resumeBundle,
      },
    });
  } catch (error) {
    await conn.rollback();
    conn.release();

    console.error("saveMyResume error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to save resume",
      error: error.message,
    });
  }
};

/* =========================
   STUDENT: ANALYZE SAVED RESUME
========================= */

const analyzeMyResume = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;

    if (!userId) {
      return res.status(401).json({
        ok: false,
        success: false,
        message: "Invalid user token",
      });
    }

    const resumeId = await getResumeIdByUser(userId);

    if (!resumeId) {
      return res.status(404).json({
        ok: false,
        success: false,
        message: "Please save your resume before analysis",
      });
    }

    const resumeBundle = await fetchResumeBundle(resumeId);
    const analysis = analyzeResume(resumeBundle || {});

    await upsertResumeScore({ userId, resumeId, analysis });

    return res.status(200).json({
      ok: true,
      success: true,
      message: "Resume analyzed and score updated successfully",
      data: analysis,
    });
  } catch (error) {
    console.error("analyzeMyResume error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to analyze resume",
      error: error.message,
    });
  }
};

/* =========================
   STUDENT: UPLOAD + ANALYZE
========================= */

const uploadAndAnalyzeResume = async (req, res) => {
  const conn = await pool.getConnection();

  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;
    const file = req.file;

    if (!userId) {
      conn.release();
      return res.status(401).json({
        ok: false,
        success: false,
        message: "Invalid user token",
      });
    }

    if (!file) {
      conn.release();
      return res.status(400).json({
        ok: false,
        success: false,
        message: "Resume file is required",
      });
    }

    let extractedText = "";

    if (file.mimetype === "application/pdf") {
      const parsed = await pdfParse(file.buffer);
      extractedText = parsed.text || "";
    } else {
      const parsed = await mammoth.extractRawText({
        buffer: file.buffer,
      });
      extractedText = parsed.value || "";
    }

    const analysis = analyzeResumeText(extractedText, {
  targetRole: req.body?.target_role || "software_developer",
  jobDescription: req.body?.job_description || "",
});
    const user = await getUserBasicInfo(userId, conn);

    const extractedName = extractName(extractedText);
    const extractedEmail = extractEmail(extractedText);
    const extractedPhone = extractPhone(extractedText);

    await conn.beginTransaction();

    let resumeId = await getResumeIdByUser(userId, conn);

    if (!resumeId) {
      const [insertResult] = await conn.query(
        `
        INSERT INTO student_resumes
        (
          user_id,
          selected_template,
          full_name,
          email,
          phone,
          objective,
          uploaded_file_name,
          uploaded_file_type,
          uploaded_file_size,
          uploaded_resume_text
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          userId,
          "modern",
          extractedName || user?.name || "Student",
          extractedEmail || user?.email || "",
          extractedPhone || null,
          "Uploaded resume analysis",
          file.originalname,
          file.mimetype,
          file.size,
          extractedText,
        ]
      );

      resumeId = insertResult.insertId;
    } else {
      await conn.query(
        `
        UPDATE student_resumes
        SET uploaded_file_name = ?,
            uploaded_file_type = ?,
            uploaded_file_size = ?,
            uploaded_resume_text = ?
        WHERE id = ? AND user_id = ?
        `,
        [
          file.originalname,
          file.mimetype,
          file.size,
          extractedText,
          resumeId,
          userId,
        ]
      );
    }

    await upsertResumeScore({ userId, resumeId, analysis }, conn);

    await conn.commit();
    conn.release();

    return res.status(200).json({
      ok: true,
      success: true,
      message: "Uploaded resume analyzed successfully",
      data: {
        resume_id: resumeId,
        extracted: {
          name: extractedName,
          email: extractedEmail,
          phone: extractedPhone,
          text_preview: extractedText.slice(0, 500),
        },
        score: analysis,
      },
    });
  } catch (error) {
    await conn.rollback();
    conn.release();

    console.error("uploadAndAnalyzeResume error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to upload and analyze resume",
      error: error.message,
    });
  }
};

/* =========================
   STUDENT: SCORE
========================= */

const getMyResumeScore = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;

    if (!userId) {
      return res.status(401).json({
        ok: false,
        success: false,
        message: "Invalid user token",
      });
    }

    const [[score]] = await pool.query(
      `
      SELECT rs.*
      FROM resume_scores rs
      WHERE rs.user_id = ?
      ORDER BY rs.analyzed_at DESC, rs.id DESC
      LIMIT 1
      `,
      [userId]
    );

    return res.status(200).json({
      ok: true,
      success: true,
      data: score || null,
    });
  } catch (error) {
    console.error("getMyResumeScore error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to fetch resume score",
      error: error.message,
    });
  }
};

/* =========================
   TEMPLATES
========================= */

const getResumeTemplates = async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT
        id,
        template_key,
        template_name,
        template_category,
        description,
        is_ats_friendly,
        is_active,
        preview_image_url
      FROM resume_templates
      WHERE is_active = 1
      ORDER BY
        CASE
          WHEN template_key = 'modern' THEN 1
          WHEN template_key = 'minimal' THEN 2
          WHEN template_key = 'executive' THEN 3
          WHEN template_key = 'sidebar' THEN 4
          WHEN template_key = 'ats' THEN 5
          ELSE 99
        END
      `
    );

    return res.status(200).json({
      ok: true,
      success: true,
      data: rows || [],
    });
  } catch (error) {
    console.error("getResumeTemplates error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to fetch resume templates",
      error: error.message,
    });
  }
};

const updateMyResumeTemplate = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;
    const { selected_template } = req.body;

    if (!userId) {
      return res.status(401).json({
        ok: false,
        success: false,
        message: "Invalid user token",
      });
    }

    const cleanTemplate = String(selected_template || "modern").trim();

    const [[template]] = await pool.query(
      `
      SELECT template_key
      FROM resume_templates
      WHERE template_key = ? AND is_active = 1
      LIMIT 1
      `,
      [cleanTemplate]
    );

    if (!template) {
      return res.status(400).json({
        ok: false,
        success: false,
        message: "Invalid resume template selected",
      });
    }

    const resumeId = await getResumeIdByUser(userId);

    if (!resumeId) {
      return res.status(404).json({
        ok: false,
        success: false,
        message: "Please save your resume before selecting a template",
      });
    }

    await pool.query(
      `
      UPDATE student_resumes
      SET selected_template = ?
      WHERE id = ? AND user_id = ?
      `,
      [cleanTemplate, resumeId, userId]
    );

    return res.status(200).json({
      ok: true,
      success: true,
      message: "Resume template updated successfully",
      data: {
        selected_template: cleanTemplate,
      },
    });
  } catch (error) {
    console.error("updateMyResumeTemplate error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to update resume template",
      error: error.message,
    });
  }
};

/* =========================
   ADMIN
========================= */

const getAdminResumeList = async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT
        sr.id,
        sr.user_id,
        sr.selected_template,
        sr.full_name,
        sr.email,
        sr.phone,
        sr.uploaded_file_name,
        sr.created_at,
        sr.updated_at,
        u.name AS user_name,
        u.email AS user_email,
        u.role,
        rs.ats_score,
        rs.score_label,
        rs.analyzed_at
      FROM student_resumes sr
      LEFT JOIN users u ON u.id = sr.user_id
      LEFT JOIN (
        SELECT r1.*
        FROM resume_scores r1
        INNER JOIN (
          SELECT resume_id, MAX(id) AS latest_id
          FROM resume_scores
          GROUP BY resume_id
        ) latest ON latest.latest_id = r1.id
      ) rs ON rs.resume_id = sr.id
      ORDER BY sr.updated_at DESC, sr.id DESC
      `
    );

    return res.status(200).json({
      ok: true,
      success: true,
      data: rows || [],
    });
  } catch (error) {
    console.error("getAdminResumeList error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to fetch admin resume list",
      error: error.message,
    });
  }
};

const getAdminResumeAnalytics = async (_req, res) => {
  try {
    const [[summary]] = await pool.query(
      `
      SELECT
        COUNT(DISTINCT sr.id) AS total_resumes,
        ROUND(AVG(rs.ats_score), 2) AS avg_ats_score,
        MAX(rs.ats_score) AS best_score,
        MIN(rs.ats_score) AS lowest_score
      FROM student_resumes sr
      LEFT JOIN resume_scores rs ON rs.resume_id = sr.id
      `
    );

    const [labelStats] = await pool.query(
      `
      SELECT score_label, COUNT(*) AS total
      FROM resume_scores
      GROUP BY score_label
      ORDER BY total DESC
      `
    );

    const [templateStats] = await pool.query(
      `
      SELECT selected_template, COUNT(*) AS total
      FROM student_resumes
      GROUP BY selected_template
      ORDER BY total DESC
      `
    );

    return res.status(200).json({
      ok: true,
      success: true,
      data: {
        summary: {
          total_resumes: Number(summary?.total_resumes || 0),
          avg_ats_score: Number(summary?.avg_ats_score || 0),
          best_score: Number(summary?.best_score || 0),
          lowest_score: Number(summary?.lowest_score || 0),
        },
        labelStats: labelStats || [],
        templateStats: templateStats || [],
      },
    });
  } catch (error) {
    console.error("getAdminResumeAnalytics error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to fetch admin resume analytics",
      error: error.message,
    });
  }
};

const getAdminResumeById = async (req, res) => {
  try {
    const { id } = req.params;

    const resumeBundle = await fetchResumeBundle(id);

    if (!resumeBundle) {
      return res.status(404).json({
        ok: false,
        success: false,
        message: "Resume not found",
      });
    }

    const [[score]] = await pool.query(
      `
      SELECT *
      FROM resume_scores
      WHERE resume_id = ?
      ORDER BY analyzed_at DESC, id DESC
      LIMIT 1
      `,
      [id]
    );

    return res.status(200).json({
      ok: true,
      success: true,
      data: {
        resume: resumeBundle,
        score: score || null,
      },
    });
  } catch (error) {
    console.error("getAdminResumeById error:", error);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to fetch resume details",
      error: error.message,
    });
  }
};

module.exports = {
  getMyResume,
  saveMyResume,
  analyzeMyResume,
  uploadAndAnalyzeResume,
  getMyResumeScore,
  getResumeTemplates,
  updateMyResumeTemplate,
  getAdminResumeList,
  getAdminResumeAnalytics,
  getAdminResumeById,
};