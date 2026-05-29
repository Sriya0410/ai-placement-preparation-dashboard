const pool = require("../config/db");
const mammoth = require("mammoth");
const resumeScorer = require("../utils/resumeScorer");

const analyzeResume =
  typeof resumeScorer.analyzeResume === "function"
    ? resumeScorer.analyzeResume
    : () => ({
        ats_score: 0,
        score_label: "Poor",
        missing_sections: "",
        weak_areas: "",
        keyword_suggestions: "",
        feedback: "Resume analysis function not available.",
      });

const analyzeResumeText =
  typeof resumeScorer.analyzeResumeText === "function"
    ? resumeScorer.analyzeResumeText
    : null;

const DEFAULT_DEGREE = "Degree / Qualification";
const DEFAULT_ROLE = "Candidate";
const DEFAULT_ORGANIZATION = "Organization";
const DEFAULT_PROJECT_DESCRIPTION = "Project details extracted from uploaded resume.";

async function parsePdfBuffer(buffer) {
  try {
    const pdfParseModule = require("pdf-parse");

    if (typeof pdfParseModule === "function") {
      const parsed = await pdfParseModule(buffer);
      return parsed?.text || "";
    }

    const oldParser =
      pdfParseModule.default || pdfParseModule.pdfParse || pdfParseModule.parse;

    if (typeof oldParser === "function") {
      const parsed = await oldParser(buffer);
      return parsed?.text || "";
    }

    const PDFParse = pdfParseModule.PDFParse;

    if (typeof PDFParse === "function") {
      const parser = new PDFParse({ data: buffer });
      try {
        const result = await parser.getText();
        return result?.text || "";
      } finally {
        if (typeof parser.destroy === "function") await parser.destroy();
      }
    }
  } catch (error) {
    console.error("PDF require parse error:", error.message);
  }

  try {
    const imported = await import("pdf-parse");

    if (typeof imported.default === "function") {
      const parsed = await imported.default(buffer);
      return parsed?.text || "";
    }

    const oldParser = imported.pdfParse || imported.parse;

    if (typeof oldParser === "function") {
      const parsed = await oldParser(buffer);
      return parsed?.text || "";
    }

    const PDFParse = imported.PDFParse || imported.default?.PDFParse;

    if (typeof PDFParse === "function") {
      const parser = new PDFParse({ data: buffer });
      try {
        const result = await parser.getText();
        return result?.text || "";
      } finally {
        if (typeof parser.destroy === "function") await parser.destroy();
      }
    }
  } catch (error) {
    console.error("PDF dynamic import parse error:", error.message);
  }

  throw new Error(
    "Unable to parse PDF. Run: npm uninstall pdf-parse && npm install pdf-parse@1.1.1"
  );
}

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

function safeText(value = "") {
  const text = String(value || "").trim();
  return text || null;
}

function requiredText(value = "", fallback = "Not specified") {
  const text = String(value || "").trim();
  return text || fallback;
}

function normalizeUrl(url = "") {
  const value = String(url || "").trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;

  if (
    value.includes(".") ||
    value.toLowerCase().includes("github") ||
    value.toLowerCase().includes("linkedin")
  ) {
    return `https://${value}`;
  }

  return null;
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
  await conn.query(`DELETE FROM resume_education WHERE resume_id = ?`, [resumeId]);
  await conn.query(`DELETE FROM resume_skills WHERE resume_id = ?`, [resumeId]);
  await conn.query(`DELETE FROM resume_projects WHERE resume_id = ?`, [resumeId]);
  await conn.query(`DELETE FROM resume_experience WHERE resume_id = ?`, [resumeId]);
  await conn.query(`DELETE FROM resume_certifications WHERE resume_id = ?`, [resumeId]);
  await conn.query(`DELETE FROM resume_achievements WHERE resume_id = ?`, [resumeId]);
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
      Number(analysis.ats_score || 0),
      analysis.score_label || scoreLabel(Number(analysis.ats_score || 0)),
      analysis.missing_sections || null,
      analysis.weak_areas || null,
      analysis.keyword_suggestions || null,
      analysis.feedback || null,
    ]
  );
}

function getLines(value = "") {
  return String(value || "")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function cleanBullet(line = "") {
  return String(line || "")
    .replace(/^[-*•●▪▫➢✓\d.)\s]+/, "")
    .replace(/\uFFFD/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeHeading(line = "") {
  return String(line || "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[:\-–—]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function extractSection(text = "", sectionNames = [], stopNames = []) {
  const lines = getLines(text);
  const sectionKeys = sectionNames.map(normalizeHeading);
  const stopKeys = stopNames.map(normalizeHeading);

  let startIndex = -1;

  for (let i = 0; i < lines.length; i += 1) {
    const clean = normalizeHeading(lines[i]);

    if (
      sectionKeys.some(
        (key) => clean === key || clean.startsWith(`${key} `) || clean.includes(key)
      )
    ) {
      startIndex = i;
      break;
    }
  }

  if (startIndex === -1) return "";

  const collected = [];

  for (let i = startIndex + 1; i < lines.length; i += 1) {
    const clean = normalizeHeading(lines[i]);

    const reachedStop = stopKeys.some(
      (key) => clean === key || clean.startsWith(`${key} `) || clean.includes(key)
    );

    if (reachedStop) break;
    collected.push(lines[i]);
  }

  return collected.join("\n").trim();
}

function extractEmail(text = "") {
  const match = String(text || "").match(
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i
  );
  return match ? match[0] : "";
}

function extractPhone(text = "") {
  const match = String(text || "").match(/(?:\+91[\s-]?)?[6-9]\d{9}\b/);
  return match ? match[0] : "";
}

function extractName(text = "") {
  const lines = getLines(text);
  const badWords = [
    "resume",
    "curriculum vitae",
    "email",
    "phone",
    "linkedin",
    "github",
    "portfolio",
    "education",
    "skills",
    "projects",
    "profile",
    "summary",
  ];

  for (const line of lines.slice(0, 15)) {
    const lower = line.toLowerCase();

    if (
      line.length >= 3 &&
      line.length <= 60 &&
      !line.includes("@") &&
      !/\d{4,}/.test(line) &&
      /^[A-Za-z.\s]+$/.test(line) &&
      !badWords.some((word) => lower.includes(word))
    ) {
      return line;
    }
  }

  return "";
}

function extractLinks(text = "") {
  const rawText = String(text || "");
  const urls = rawText.match(/https?:\/\/[^\s)]+/gi) || [];

  const words = rawText
    .split(/\s+/)
    .map((x) => x.trim())
    .filter(Boolean);

  const possibleLinks = [
    ...urls,
    ...words.filter((word) =>
      /github\.com|linkedin\.com|vercel\.app|netlify\.app|portfolio/i.test(word)
    ),
  ].map((x) => x.replace(/[),.]+$/g, ""));

  const github_url =
    possibleLinks.find((url) => url.toLowerCase().includes("github.com")) || "";

  const linkedin_url =
    possibleLinks.find((url) => url.toLowerCase().includes("linkedin.com")) || "";

  const portfolio_url =
    possibleLinks.find((url) => {
      const lower = url.toLowerCase();
      return (
        !lower.includes("github.com") &&
        !lower.includes("linkedin.com") &&
        (lower.includes("vercel") ||
          lower.includes("netlify") ||
          lower.includes("portfolio") ||
          lower.startsWith("http"))
      );
    }) || "";

  return { github_url, linkedin_url, portfolio_url };
}

function splitSmartLines(value = "") {
  return String(value || "")
    .split(/\n|•|●|▪|▫|➢|✓/)
    .map(cleanBullet)
    .filter((item) => item.length >= 2);
}

function extractYearRange(line = "") {
  const years = String(line || "").match(/\b(19|20)\d{2}\b/g) || [];
  return {
    start_year: years[0] || "",
    end_year: years[1] || "",
  };
}

function extractCgpaOrPercentage(line = "") {
  const text = String(line || "");
  const cgpa = text.match(/\b\d+(\.\d+)?\s*(cgpa|gpa)\b/i);
  if (cgpa) return cgpa[0];

  const percentage = text.match(/\b\d+(\.\d+)?\s*%/);
  if (percentage) return percentage[0];

  const plainScore = text.match(/\b\d{2}(\.\d+)?\b/);
  if (plainScore && /intermediate|ssc|school|college/i.test(text)) {
    return `${plainScore[0]}%`;
  }

  return "";
}

function detectSpecialization(line = "") {
  const text = String(line || "").toLowerCase();

  if (text.includes("information technology")) return "Information Technology";
  if (text.includes("computer applications")) return "Computer Applications";
  if (text.includes("computer application")) return "Computer Applications";
  if (text.includes("computer science")) return "Computer Science";
  if (text.includes("artificial intelligence")) return "Artificial Intelligence";
  if (text.includes("data science")) return "Data Science";
  if (text.includes("cyber")) return "Cyber Security";
  if (text.includes("electronics")) return "Electronics and Communication";
  if (text.includes("business")) return "Business Administration";

  return "";
}

function detectDegree(line = "") {
  const text = String(line || "").toLowerCase();

  if (text.includes("mca")) return "MCA";
  if (text.includes("mba")) return "MBA";
  if (text.includes("m.tech") || text.includes("mtech")) return "M.Tech";
  if (text.includes("b.tech") || text.includes("btech")) return "B.Tech";
  if (text.includes("bca")) return "BCA";
  if (text.includes("b.sc") || text.includes("bsc")) return "B.Sc";
  if (text.includes("b.com") || text.includes("bcom")) return "B.Com";
  if (text.includes("diploma")) return "Diploma";
  if (text.includes("intermediate") || text.includes("12th")) return "Intermediate";
  if (text.includes("ssc") || text.includes("10th")) return "SSC";

  return DEFAULT_DEGREE;
}

function detectSkillType(skill = "") {
  const text = String(skill || "").toLowerCase();

  if (["java", "python", "javascript", " c", "c++", "sql", "kotlin"].some((x) => text.includes(x))) {
    return "Programming Languages";
  }

  if (["html", "css", "react", "bootstrap", "tailwind"].some((x) => text.includes(x))) {
    return "Frontend Technologies";
  }

  if (["node", "express", "spring", "django", "flask"].some((x) => text.includes(x))) {
    return "Backend Technologies";
  }

  if (["mysql", "mongodb", "room db", "database", "dbms"].some((x) => text.includes(x))) {
    return "Database Skills";
  }

  if (["git", "github", "vscode", "postman", "power bi"].some((x) => text.includes(x))) {
    return "Tools & Platforms";
  }

  if (["machine learning", "ai", "deep learning", "tensorflow", "keras", "opencv"].some((x) => text.includes(x))) {
    return "AI / ML Skills";
  }

  if (["data structures", "algorithms", "oops", "operating systems"].some((x) => text.includes(x))) {
    return "Core CS Concepts";
  }

  return "Technical Skills";
}

function parseSkillsSection(skillsText = "") {
  const lines = getLines(skillsText);
  const result = [];

  const addSkills = (line, type) => {
    const value = String(line || "")
      .replace(/^[A-Za-z /&]+:/, "")
      .trim();

    value
      .split(/,|•|\||;/)
      .map((item) => cleanBullet(item))
      .filter(Boolean)
      .forEach((skill) => {
        result.push({
          skill_name: skill,
          skill_type: type || detectSkillType(skill),
        });
      });
  };

  lines.forEach((line) => {
    const lower = line.toLowerCase();

    if (lower.startsWith("languages:")) addSkills(line, "Programming Languages");
    else if (lower.startsWith("web:")) addSkills(line, "Frontend Technologies");
    else if (lower.startsWith("databases:")) addSkills(line, "Database Skills");
    else if (lower.startsWith("tools:")) addSkills(line, "Tools & Platforms");
    else if (lower.startsWith("core:")) addSkills(line, "Core CS Concepts");
    else addSkills(line, null);
  });

  const seen = new Set();
  return result
    .filter((item) => {
      const key = item.skill_name.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 30);
}

function parseEducationSection(educationText = "") {
  const lines = getLines(educationText);
  const education = [];

  const btechLine = lines.find((line) => /b\.?tech|btech|bachelor/i.test(line));
  if (btechLine) {
    const years = extractYearRange(btechLine);
    const parts = btechLine.split(",").map((x) => x.trim()).filter(Boolean);

    education.push({
      institution_name:
        parts[1]?.replace(/\b(19|20)\d{2}.*$/g, "").trim() ||
        btechLine.replace(/\b(19|20)\d{2}.*$/g, "").trim(),
      degree: "B.Tech",
      specialization: detectSpecialization(btechLine) || "Information Technology",
      start_year: years.start_year,
      end_year: years.end_year,
      cgpa_percentage:
        lines.find((line) => /cgpa|gpa/i.test(line))?.replace(/^CGPA:\s*/i, "") || "",
    });
  }

  const intermediateLine = lines.find((line) => /intermediate|junior college|12th/i.test(line));
  if (intermediateLine) {
    education.push({
      institution_name: intermediateLine.replace(/\d+(\.\d+)?%?\s*$/g, "").trim(),
      degree: "Intermediate",
      specialization: "",
      start_year: "",
      end_year: "",
      cgpa_percentage: extractCgpaOrPercentage(intermediateLine),
    });
  }

  const sscLine = lines.find((line) => /ssc|school|10th/i.test(line));
  if (sscLine) {
    education.push({
      institution_name: sscLine.replace(/\d+(\.\d+)?%?\s*$/g, "").trim(),
      degree: "SSC",
      specialization: "",
      start_year: "",
      end_year: "",
      cgpa_percentage: extractCgpaOrPercentage(sscLine),
    });
  }

  if (!education.length) {
    splitSmartLines(educationText)
      .filter((line) => /college|university|school|degree|b\.?tech|mca|bca|ssc|intermediate|\b(19|20)\d{2}\b/i.test(line))
      .slice(0, 4)
      .forEach((line) => {
        const years = extractYearRange(line);
        education.push({
          institution_name: line,
          degree: detectDegree(line),
          specialization: detectSpecialization(line),
          start_year: years.start_year,
          end_year: years.end_year,
          cgpa_percentage: extractCgpaOrPercentage(line),
        });
      });
  }

  return education;
}

function parseProjectsSection(projectsText = "") {
  const rawLines = getLines(projectsText).map(cleanBullet).filter(Boolean);
  const projects = [];
  let current = null;

  const isTitleLine = (line) => {
    const lower = line.toLowerCase();

    if (lower.startsWith("tech:")) return false;
    if (line.length > 90) return false;
    if (/^(full-stack|real-time|integrated|designed|incorporated|developed|utilized|optimized|implemented|database|to help|backend|enhance|applied|created)/i.test(line)) {
      return false;
    }

    return /^[A-Z0-9][A-Za-z0-9\s/&().-]+\s*[–-]?$/.test(line);
  };

  rawLines.forEach((line) => {
    const clean = line.replace(/\s+/g, " ").trim();

    if (/^Tech:/i.test(clean)) {
      if (current) {
        current.tech_stack = clean.replace(/^Tech:\s*/i, "").trim();
        projects.push(current);
        current = null;
      }
      return;
    }

    if (isTitleLine(clean)) {
      if (current) projects.push(current);

      current = {
        project_type: "Academic Major Project",
        title: clean.replace(/[–-]\s*$/g, "").trim(),
        description: "",
        tech_stack: "",
        github_url: "",
        live_url: "",
      };
    } else if (current) {
      current.description = `${current.description} ${clean}`.trim();
    } else {
      current = {
        project_type: "Academic Major Project",
        title: clean.slice(0, 70),
        description: clean,
        tech_stack: "",
        github_url: "",
        live_url: "",
      };
    }
  });

  if (current) projects.push(current);

  return projects
    .filter((project) => project.title && project.title.length > 2)
    .slice(0, 6)
    .map((project) => ({
      ...project,
      description: project.description || DEFAULT_PROJECT_DESCRIPTION,
    }));
}

function parseCertificationsSection(certText = "") {
  const lines = splitSmartLines(certText);

  return lines
    .filter((line) => {
      const lower = line.toLowerCase();
      return (
        lower.includes("hp life") ||
        lower.includes("tata") ||
        lower.includes("cisco") ||
        lower.includes("freecodecamp") ||
        lower.includes("google") ||
        lower.includes("great learning") ||
        lower.includes("certification")
      );
    })
    .map((line) => {
      const clean = line.replace(/^•\s*/, "").trim();
      const parts = clean.split(/–|-/).map((x) => x.trim()).filter(Boolean);

      return {
        title: parts[0] || clean,
        provider: parts[0] || "",
        year: extractYearRange(clean).start_year,
      };
    })
    .slice(0, 8);
}

function parseAchievementsSection(certText = "") {
  const lines = splitSmartLines(certText);

  return lines
    .filter((line) => {
      const lower = line.toLowerCase();
      return (
        lower.includes("hackathon") ||
        lower.includes("certificate of merit") ||
        lower.includes("awarded") ||
        lower.includes("participated")
      );
    })
    .map((line) => ({ achievement_text: line.replace(/^•\s*/, "").trim() }))
    .slice(0, 4);
}

function detectRole(line = "") {
  const text = String(line || "").toLowerCase();

  if (text.includes("frontend")) return "Frontend Developer Intern";
  if (text.includes("backend")) return "Backend Developer Intern";
  if (text.includes("full stack") || text.includes("fullstack")) return "Full Stack Developer Intern";
  if (text.includes("data")) return "Data Analyst Intern";
  if (text.includes("machine learning") || text.includes("ml")) return "Machine Learning Intern";
  if (text.includes("intern")) return "Intern";

  return DEFAULT_ROLE;
}

function extractTechStack(line = "") {
  const known = [
    "React",
    "Node.js",
    "Express",
    "MongoDB",
    "MySQL",
    "SQL",
    "Python",
    "Java",
    "JavaScript",
    "HTML",
    "CSS",
    "Bootstrap",
    "Tailwind",
    "Machine Learning",
    "Deep Learning",
    "TensorFlow",
    "Keras",
    "OpenCV",
    "Flask",
    "Django",
    "Android",
    "Kotlin",
    "Firebase",
    "Room DB",
    "Jetpack Compose",
    "MVVM",
  ];

  const text = String(line || "").toLowerCase();
  return known.filter((tech) => text.includes(tech.toLowerCase())).join(", ");
}

function countKeywordMatches(text = "", keywords = []) {
  const lower = String(text || "").toLowerCase();
  return keywords.filter((keyword) => lower.includes(String(keyword).toLowerCase())).length;
}

function buildAnalysisFromRawText(text = "") {
  const lower = String(text || "").toLowerCase();
  const hasEmail = /\S+@\S+\.\S+/.test(text);
  const hasPhone = /(?:\+91[\s-]?)?[6-9]\d{9}\b/.test(text);
  const hasEducation = /education|b\.tech|bachelor|degree|mca|bca/i.test(lower);
  const hasSkills = /skills|technical skills|technologies/i.test(lower);
  const hasProjects = /project|projects/i.test(lower);
  const hasExperience = /experience|internship|work experience/i.test(lower);
  const hasCertifications = /certification|certifications|course/i.test(lower);
  const hasAchievements = /achievement|achievements|activities/i.test(lower);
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
  else if (hasProjects) score += 4;
  else weakAreas.push("Add internship, training, freelance, or practical experience");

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
  else weakAreas.push("Use action verbs like developed, implemented, optimized, integrated, deployed");

  if (/\b\d+(\+|%|x|k)?\b/i.test(text)) score += 4;
  else weakAreas.push("Add measurable impact such as percentages, counts, or results");

  score = Math.min(Math.round(score), 100);

  return {
    ats_score: Number(score.toFixed(2)),
    score_label: scoreLabel(score),
    missing_sections: uniqueList(missingSections).join(", "),
    weak_areas: uniqueList(weakAreas).join(", "),
    keyword_suggestions: uniqueList(keywordSuggestions).join(", "),
    feedback: `Your uploaded resume scored ${score}/100 based on contact details, sections, keywords, projects, action verbs, and measurable impact.`,
  };
}

function buildAutoFilledResumeFromText({ text = "", user = null, selectedTemplate = "modern" }) {
  const extractedName = extractName(text);
  const extractedEmail = extractEmail(text);
  const extractedPhone = extractPhone(text);
  const links = extractLinks(text);

  const profileText = extractSection(
    text,
    ["profile", "professional summary", "summary", "career objective", "objective"],
    ["technical skills", "skills", "education", "projects", "experience"]
  );

  const skillsText = extractSection(
    text,
    ["technical skills", "skills"],
    ["education", "projects", "experience", "achievements", "certifications", "languages"]
  );

  const educationText = extractSection(
    text,
    ["education"],
    ["projects", "technical skills", "skills", "experience", "achievements", "certifications"]
  );

  const projectsText = extractSection(
    text,
    ["projects"],
    ["achievements", "certifications", "achievements and certifications", "experience", "education", "languages"]
  );

  const certText = extractSection(
    text,
    ["achievements and certifications", "achievements & certifications", "certifications", "achievements"],
    ["languages"]
  );

  const skills = parseSkillsSection(skillsText);
  const education = parseEducationSection(educationText);
  const projects = parseProjectsSection(projectsText);
  const certifications = parseCertificationsSection(certText);
  const achievements = parseAchievementsSection(certText);

  return {
    selected_template: selectedTemplate || "modern",
    full_name: extractedName || user?.name || "Student",
    email: extractedEmail || user?.email || "student@example.com",
    phone: extractedPhone || "",
    linkedin_url: links.linkedin_url,
    github_url: links.github_url,
    portfolio_url: links.portfolio_url,
    objective:
      profileText ||
      "Motivated candidate with strong technical skills, project experience, and interest in software development.",
    education,
    skills,
    projects,
    experience: [],
    certifications,
    achievements,
  };
}

async function insertResumeChildData({
  conn,
  resumeId,
  education = [],
  skills = [],
  projects = [],
  experience = [],
  certifications = [],
  achievements = [],
}) {
  for (const item of education || []) {
    if (!String(item.institution_name || "").trim()) continue;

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
        requiredText(item.institution_name, "Institution"),
        requiredText(item.degree, DEFAULT_DEGREE),
        safeText(item.specialization),
        safeText(item.start_year),
        safeText(item.end_year),
        safeText(item.cgpa_percentage),
      ]
    );
  }

  for (const item of skills || []) {
    if (!String(item.skill_name || "").trim()) continue;

    await conn.query(
      `
      INSERT INTO resume_skills
      (
        resume_id,
        skill_name,
        skill_type
      )
      VALUES (?, ?, ?)
      `,
      [resumeId, requiredText(item.skill_name, "Skill"), requiredText(item.skill_type, "TECHNICAL")]
    );
  }

  for (const item of projects || []) {
    if (!String(item.title || "").trim()) continue;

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
        requiredText(item.title, "Project"),
        requiredText(item.description, DEFAULT_PROJECT_DESCRIPTION),
        safeText(item.tech_stack),
        normalizeUrl(item.github_url),
        normalizeUrl(item.live_url),
      ]
    );
  }

  for (const item of experience || []) {
    const hasExperience =
      String(item.company_name || "").trim() ||
      String(item.role || "").trim() ||
      String(item.description || "").trim();

    if (!hasExperience) continue;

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
        requiredText(item.company_name, DEFAULT_ORGANIZATION),
        requiredText(item.role, DEFAULT_ROLE),
        safeText(item.start_date),
        safeText(item.end_date),
        safeText(item.description),
      ]
    );
  }

  for (const item of certifications || []) {
    if (!String(item.title || "").trim()) continue;

    await conn.query(
      `
      INSERT INTO resume_certifications
      (
        resume_id,
        title,
        provider,
        year
      )
      VALUES (?, ?, ?, ?)
      `,
      [resumeId, requiredText(item.title, "Certification"), safeText(item.provider), safeText(item.year)]
    );
  }

  for (const item of achievements || []) {
    if (!String(item.achievement_text || "").trim()) continue;

    await conn.query(
      `
      INSERT INTO resume_achievements
      (
        resume_id,
        achievement_text
      )
      VALUES (?, ?)
      `,
      [resumeId, requiredText(item.achievement_text, "Achievement")]
    );
  }
}

const getMyResume = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;

    if (!userId) {
      return res.status(401).json({ ok: false, success: false, message: "Invalid user token" });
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
    return res.status(200).json({ ok: true, success: true, data: resumeBundle });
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

const saveMyResume = async (req, res) => {
  const conn = await pool.getConnection();
  let transactionStarted = false;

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
      return res.status(401).json({ ok: false, success: false, message: "Invalid user token" });
    }

    if (!String(full_name || "").trim() || !String(email || "").trim()) {
      conn.release();
      return res.status(400).json({ ok: false, success: false, message: "Full name and email are required" });
    }

    education = cleanRows(education, "institution_name");
    skills = cleanRows(skills, "skill_name");
    projects = cleanRows(projects, "title");
    experience = cleanRows(experience, "company_name");
    certifications = cleanRows(certifications, "title");
    achievements = cleanRows(achievements, "achievement_text");

    await conn.beginTransaction();
    transactionStarted = true;

    const cleanTemplate = String(selected_template || "modern").trim();
    let finalTemplate = cleanTemplate || "modern";

    try {
      const [[template]] = await conn.query(
        `SELECT template_key FROM resume_templates WHERE template_key = ? AND is_active = 1 LIMIT 1`,
        [cleanTemplate]
      );
      if (template?.template_key) finalTemplate = template.template_key;
    } catch (_error) {
      finalTemplate = cleanTemplate || "modern";
    }

    let resumeId = await getResumeIdByUser(userId, conn);

    const mainPayload = [
      finalTemplate,
      String(full_name || "").trim(),
      String(email || "").trim(),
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
        [userId, ...mainPayload]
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
        WHERE id = ? AND user_id = ?
        `,
        [...mainPayload, resumeId, userId]
      );
      await clearResumeChildTables(resumeId, conn);
    }

    await insertResumeChildData({
      conn,
      resumeId,
      education,
      skills,
      projects,
      experience,
      certifications,
      achievements,
    });

    const resumeBundle = await fetchResumeBundle(resumeId, conn);
    const analysis = analyzeResume(resumeBundle || {});
    await upsertResumeScore({ userId, resumeId, analysis }, conn);

    await conn.commit();
    conn.release();

    return res.status(200).json({
      ok: true,
      success: true,
      message: "Resume saved and score updated successfully",
      data: { resume_id: resumeId, resume: resumeBundle, score: analysis },
    });
  } catch (error) {
    if (transactionStarted) {
      try {
        await conn.rollback();
      } catch (_rollbackError) {}
    }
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

const analyzeMyResume = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;

    if (!userId) {
      return res.status(401).json({ ok: false, success: false, message: "Invalid user token" });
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

const uploadAndAnalyzeResume = async (req, res) => {
  const conn = await pool.getConnection();
  let transactionStarted = false;

  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;
    const file = req.file;

    if (!userId) {
      conn.release();
      return res.status(401).json({ ok: false, success: false, message: "Invalid user token" });
    }

    if (!file) {
      conn.release();
      return res.status(400).json({ ok: false, success: false, message: "Resume file is required" });
    }

    let extractedText = "";

    if (file.mimetype === "application/pdf") {
      extractedText = await parsePdfBuffer(file.buffer);
    } else if (
      file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      file.mimetype === "application/msword"
    ) {
      const parsed = await mammoth.extractRawText({ buffer: file.buffer });
      extractedText = parsed?.value || "";
    } else {
      conn.release();
      return res.status(400).json({
        ok: false,
        success: false,
        message: "Only PDF, DOC, and DOCX files are allowed",
      });
    }

    if (!String(extractedText || "").trim() || extractedText.trim().length < 80) {
      conn.release();
      return res.status(400).json({
        ok: false,
        success: false,
        message:
          "This PDF appears to be image-based or scanned. Please upload a text-based ATS PDF or DOCX resume for auto-fill.",
      });
    }

    const user = await getUserBasicInfo(userId, conn);
    let resumeId = await getResumeIdByUser(userId, conn);
    let selectedTemplate = "modern";

    if (resumeId) {
      const [[oldResume]] = await conn.query(
        `SELECT selected_template FROM student_resumes WHERE id = ? AND user_id = ? LIMIT 1`,
        [resumeId, userId]
      );
      selectedTemplate = oldResume?.selected_template || "modern";
    }

    const parsedResume = buildAutoFilledResumeFromText({
      text: extractedText,
      user,
      selectedTemplate,
    });

    let textAnalysis;
    try {
      textAnalysis = analyzeResumeText
        ? analyzeResumeText(extractedText, {
            targetRole: req.body?.target_role || "software_developer",
            jobDescription: req.body?.job_description || "",
          })
        : buildAnalysisFromRawText(extractedText);
    } catch (_error) {
      textAnalysis = buildAnalysisFromRawText(extractedText);
    }

    await conn.beginTransaction();
    transactionStarted = true;

    const mainPayload = [
      parsedResume.selected_template || "modern",
      parsedResume.full_name || user?.name || "Student",
      parsedResume.email || user?.email || "student@example.com",
      parsedResume.phone || null,
      normalizeUrl(parsedResume.linkedin_url),
      normalizeUrl(parsedResume.github_url),
      normalizeUrl(parsedResume.portfolio_url),
      parsedResume.objective || null,
      file.originalname,
      file.mimetype,
      file.size,
      extractedText,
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
          objective,
          uploaded_file_name,
          uploaded_file_type,
          uploaded_file_size,
          uploaded_resume_text
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [userId, ...mainPayload]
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
            objective = ?,
            uploaded_file_name = ?,
            uploaded_file_type = ?,
            uploaded_file_size = ?,
            uploaded_resume_text = ?
        WHERE id = ? AND user_id = ?
        `,
        [...mainPayload, resumeId, userId]
      );
      await clearResumeChildTables(resumeId, conn);
    }

    await insertResumeChildData({
      conn,
      resumeId,
      education: parsedResume.education,
      skills: parsedResume.skills,
      projects: parsedResume.projects,
      experience: parsedResume.experience,
      certifications: parsedResume.certifications,
      achievements: parsedResume.achievements,
    });

    const resumeBundle = await fetchResumeBundle(resumeId, conn);
    const structuredAnalysis = analyzeResume(resumeBundle || {});

    const finalAnalysis =
      Number(structuredAnalysis?.ats_score || 0) >= Number(textAnalysis?.ats_score || 0)
        ? structuredAnalysis
        : textAnalysis;

    await upsertResumeScore({ userId, resumeId, analysis: finalAnalysis }, conn);

    await conn.commit();
    conn.release();

    return res.status(200).json({
      ok: true,
      success: true,
      message: "Resume uploaded, auto-filled, and score generated successfully",
      data: {
        resume_id: resumeId,
        resume: resumeBundle,
        parsed_resume: parsedResume,
        score: finalAnalysis,
        extracted: {
          name: parsedResume.full_name,
          email: parsedResume.email,
          phone: parsedResume.phone,
          text_preview: extractedText.slice(0, 500),
        },
      },
    });
  } catch (error) {
    if (transactionStarted) {
      try {
        await conn.rollback();
      } catch (_rollbackError) {}
    }

    conn.release();
    console.error("UPLOAD RESUME FULL ERROR:", error);
    console.error("UPLOAD RESUME ERROR MESSAGE:", error.message);
    console.error("UPLOAD RESUME ERROR STACK:", error.stack);

    return res.status(500).json({
      ok: false,
      success: false,
      message: "Failed to upload and analyze resume",
      error: error.message,
    });
  }
};

const getMyResumeScore = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;

    if (!userId) {
      return res.status(401).json({ ok: false, success: false, message: "Invalid user token" });
    }

    const resumeId = await getResumeIdByUser(userId);

    if (!resumeId) {
      return res.status(200).json({ ok: true, success: true, data: null });
    }

    const [[score]] = await pool.query(
      `SELECT * FROM resume_scores WHERE resume_id = ? AND user_id = ? ORDER BY id DESC LIMIT 1`,
      [resumeId, userId]
    );

    return res.status(200).json({ ok: true, success: true, data: score || null });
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
      ORDER BY id ASC
      `
    );

    return res.status(200).json({ ok: true, success: true, data: rows || [] });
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
      return res.status(401).json({ ok: false, success: false, message: "Invalid user token" });
    }

    const cleanTemplate = String(selected_template || "modern").trim();
    const resumeId = await getResumeIdByUser(userId);

    if (!resumeId) {
      return res.status(404).json({
        ok: false,
        success: false,
        message: "Please save your resume before selecting a template",
      });
    }

    await pool.query(
      `UPDATE student_resumes SET selected_template = ? WHERE id = ? AND user_id = ?`,
      [cleanTemplate, resumeId, userId]
    );

    return res.status(200).json({
      ok: true,
      success: true,
      message: "Resume template updated successfully",
      data: { selected_template: cleanTemplate },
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

const getAdminResumeList = async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT
        sr.id AS resume_id,
        sr.id,
        sr.user_id,
        sr.full_name,
        sr.email,
        sr.phone,
        sr.linkedin_url,
        sr.github_url,
        sr.portfolio_url,
        sr.selected_template,
        sr.created_at,
        sr.updated_at,
        u.name AS user_name,
        u.email AS user_email,
        latest_score.ats_score,
        latest_score.score_label,
        latest_score.missing_sections,
        latest_score.weak_areas,
        latest_score.keyword_suggestions,
        latest_score.feedback,
        latest_score.id AS score_id,
        COALESCE(sr.updated_at, sr.created_at) AS analyzed_at
      FROM student_resumes sr
      LEFT JOIN users u ON u.id = sr.user_id
      LEFT JOIN resume_scores latest_score
        ON latest_score.id = (
          SELECT rs2.id
          FROM resume_scores rs2
          WHERE rs2.resume_id = sr.id
          ORDER BY rs2.id DESC
          LIMIT 1
        )
      ORDER BY sr.id DESC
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
      message: "Failed to fetch resume list",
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
        COUNT(DISTINCT latest_score.resume_id) AS total_analyzed,
        ROUND(COALESCE(AVG(latest_score.ats_score), 0), 2) AS avg_ats_score,
        COALESCE(MAX(latest_score.ats_score), 0) AS best_ats_score,
        COALESCE(MIN(latest_score.ats_score), 0) AS lowest_ats_score,

        SUM(CASE WHEN latest_score.score_label = 'Excellent' THEN 1 ELSE 0 END) AS excellent_count,
        SUM(CASE WHEN latest_score.score_label = 'Strong' THEN 1 ELSE 0 END) AS strong_count,
        SUM(CASE WHEN latest_score.score_label = 'Good' THEN 1 ELSE 0 END) AS good_count,
        SUM(CASE WHEN latest_score.score_label = 'Basic' THEN 1 ELSE 0 END) AS basic_count,
        SUM(CASE WHEN latest_score.score_label = 'Poor' THEN 1 ELSE 0 END) AS poor_count,
        SUM(CASE WHEN latest_score.score_label IN ('Basic', 'Poor') THEN 1 ELSE 0 END) AS improvement_count
      FROM student_resumes sr
      LEFT JOIN resume_scores latest_score
        ON latest_score.id = (
          SELECT rs2.id
          FROM resume_scores rs2
          WHERE rs2.resume_id = sr.id
          ORDER BY rs2.id DESC
          LIMIT 1
        )
      `
    );

    const [labelStats] = await pool.query(
      `
      SELECT
        COALESCE(latest_score.score_label, 'Not Labeled') AS score_label,
        COUNT(*) AS total
      FROM student_resumes sr
      INNER JOIN resume_scores latest_score
        ON latest_score.id = (
          SELECT rs2.id
          FROM resume_scores rs2
          WHERE rs2.resume_id = sr.id
          ORDER BY rs2.id DESC
          LIMIT 1
        )
      GROUP BY COALESCE(latest_score.score_label, 'Not Labeled')
      ORDER BY total DESC
      `
    );

    const [templateStats] = await pool.query(
      `
      SELECT
        COALESCE(selected_template, 'modern') AS selected_template,
        COUNT(*) AS total
      FROM student_resumes
      GROUP BY COALESCE(selected_template, 'modern')
      ORDER BY total DESC
      `
    );

    const [recent] = await pool.query(
      `
      SELECT
        sr.id AS resume_id,
        sr.full_name,
        sr.email,
        sr.selected_template,
        latest_score.ats_score,
        latest_score.score_label,
        latest_score.id AS score_id,
        COALESCE(sr.updated_at, sr.created_at) AS analyzed_at
      FROM student_resumes sr
      INNER JOIN resume_scores latest_score
        ON latest_score.id = (
          SELECT rs2.id
          FROM resume_scores rs2
          WHERE rs2.resume_id = sr.id
          ORDER BY rs2.id DESC
          LIMIT 1
        )
      ORDER BY latest_score.id DESC
      LIMIT 10
      `
    );

    return res.status(200).json({
      ok: true,
      success: true,
      data: {
        summary: {
          total_resumes: Number(summary?.total_resumes || 0),
          total_analyzed: Number(summary?.total_analyzed || 0),
          avg_ats_score: Number(summary?.avg_ats_score || 0),
          best_ats_score: Number(summary?.best_ats_score || 0),
          lowest_ats_score: Number(summary?.lowest_ats_score || 0),
          excellent_count: Number(summary?.excellent_count || 0),
          strong_count: Number(summary?.strong_count || 0),
          good_count: Number(summary?.good_count || 0),
          basic_count: Number(summary?.basic_count || 0),
          poor_count: Number(summary?.poor_count || 0),
          improvement_count: Number(summary?.improvement_count || 0),
        },
        labelStats: labelStats || [],
        templateStats: templateStats || [],
        recent: recent || [],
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
      ORDER BY id DESC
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