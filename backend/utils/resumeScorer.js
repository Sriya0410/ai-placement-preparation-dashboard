const TARGET_PROFILES = {
  software_developer: {
    title: "Software Developer",
    requiredKeywords: [
      "java",
      "python",
      "javascript",
      "html",
      "css",
      "sql",
      "mysql",
      "react",
      "node",
      "express",
      "api",
      "rest api",
      "git",
      "github",
      "oops",
      "dbms",
      "data structures",
      "algorithms",
      "problem solving",
      "debugging",
    ],
    preferredKeywords: [
      "mongodb",
      "typescript",
      "redux",
      "bootstrap",
      "tailwind",
      "authentication",
      "jwt",
      "deployment",
      "cloud",
      "testing",
      "agile",
      "teamwork",
      "communication",
    ],
  },

  full_stack_developer: {
    title: "Full Stack Developer",
    requiredKeywords: [
      "react",
      "node",
      "express",
      "mysql",
      "mongodb",
      "javascript",
      "html",
      "css",
      "rest api",
      "api",
      "authentication",
      "jwt",
      "frontend",
      "backend",
      "database",
      "git",
      "github",
    ],
    preferredKeywords: [
      "typescript",
      "redux",
      "tailwind",
      "bootstrap",
      "deployment",
      "vercel",
      "render",
      "cloud",
      "testing",
      "mvc",
      "socket",
      "payment",
    ],
  },

  data_analyst: {
    title: "Data Analyst",
    requiredKeywords: [
      "python",
      "sql",
      "excel",
      "power bi",
      "tableau",
      "data analysis",
      "data visualization",
      "statistics",
      "pandas",
      "numpy",
      "dashboard",
      "reporting",
    ],
    preferredKeywords: [
      "machine learning",
      "matplotlib",
      "seaborn",
      "data cleaning",
      "business intelligence",
      "kpi",
      "analytics",
      "presentation",
    ],
  },

  ai_ml_engineer: {
    title: "AI / ML Engineer",
    requiredKeywords: [
      "python",
      "machine learning",
      "deep learning",
      "tensorflow",
      "keras",
      "scikit-learn",
      "pandas",
      "numpy",
      "model training",
      "classification",
      "prediction",
      "dataset",
      "accuracy",
    ],
    preferredKeywords: [
      "cnn",
      "rnn",
      "lstm",
      "opencv",
      "nlp",
      "computer vision",
      "feature extraction",
      "matplotlib",
      "data preprocessing",
    ],
  },
};

const ACTION_VERBS = [
  "developed",
  "built",
  "designed",
  "implemented",
  "created",
  "optimized",
  "integrated",
  "deployed",
  "tested",
  "analyzed",
  "managed",
  "improved",
  "automated",
  "configured",
  "maintained",
  "collaborated",
  "led",
  "delivered",
  "solved",
  "trained",
];

const COMMON_STOP_WORDS = new Set([
  "and",
  "or",
  "the",
  "a",
  "an",
  "to",
  "for",
  "of",
  "in",
  "on",
  "with",
  "by",
  "using",
  "is",
  "are",
  "was",
  "were",
  "this",
  "that",
  "from",
]);

function cleanText(value = "") {
  return String(value || "").trim();
}

function normalizeText(value = "") {
  return cleanText(value)
    .toLowerCase()
    .replace(/[^\w\s.+#-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function toArray(value) {
  return Array.isArray(value) ? value : [];
}

function uniqueList(items = []) {
  return [...new Set(items.map((x) => cleanText(x)).filter(Boolean))];
}

function scoreLabel(score) {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Strong";
  if (score >= 55) return "Good";
  if (score >= 40) return "Basic";
  return "Poor";
}

function hasEmail(text = "") {
  return /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(text);
}

function hasPhone(text = "") {
  return /(?:\+91[\s-]?)?[6-9]\d{9}\b/.test(text);
}

function hasUrl(value = "") {
  return /^https?:\/\//i.test(cleanText(value));
}

function hasQuantifiedImpact(text = "") {
  return /\b\d+(\+|%|x|k|K)?\b/.test(text);
}

function countKeywordMatches(text = "", keywords = []) {
  const normalized = normalizeText(text);

  return keywords.filter((keyword) => {
    const key = normalizeText(keyword);
    if (!key) return false;

    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(^|\\s)${escaped}(\\s|$)`, "i");

    return regex.test(normalized);
  });
}

function extractWords(text = "") {
  return normalizeText(text)
    .split(/\s+/)
    .filter((word) => word.length > 2 && !COMMON_STOP_WORDS.has(word));
}

function buildJobKeywords(jobDescription = "", targetRole = "software_developer") {
  const profile = TARGET_PROFILES[targetRole] || TARGET_PROFILES.software_developer;

  const jdWords = extractWords(jobDescription);

  const customKeywords = jdWords
    .filter((word) => word.length >= 4)
    .slice(0, 40);

  return {
    title: profile.title,
    requiredKeywords: uniqueList([
      ...profile.requiredKeywords,
      ...customKeywords.slice(0, 20),
    ]),
    preferredKeywords: uniqueList([
      ...profile.preferredKeywords,
      ...customKeywords.slice(20, 40),
    ]),
  };
}

function joinTexts(items, keys = []) {
  return toArray(items)
    .map((item) =>
      keys
        .map((key) => cleanText(item?.[key]))
        .filter(Boolean)
        .join(" ")
    )
    .filter(Boolean)
    .join(" ");
}

function buildStructuredResumeText(payload = {}) {
  return [
    payload.full_name,
    payload.email,
    payload.phone,
    payload.linkedin_url,
    payload.github_url,
    payload.portfolio_url,
    payload.objective,

    joinTexts(payload.education, [
      "institution_name",
      "degree",
      "specialization",
      "cgpa_percentage",
    ]),

    joinTexts(payload.skills, ["skill_name", "skill_type"]),

    joinTexts(payload.projects, [
      "project_type",
      "title",
      "description",
      "tech_stack",
      "github_url",
      "live_url",
    ]),

    joinTexts(payload.experience, [
      "experience_type",
      "company_name",
      "role",
      "description",
    ]),

    joinTexts(payload.certifications, ["title", "provider", "year"]),
    joinTexts(payload.achievements, ["achievement_text"]),
  ]
    .filter(Boolean)
    .join(" ");
}

function sectionScoreFromStructured(payload = {}) {
  const education = toArray(payload.education);
  const skills = toArray(payload.skills);
  const projects = toArray(payload.projects);
  const experience = toArray(payload.experience);
  const certifications = toArray(payload.certifications);
  const achievements = toArray(payload.achievements);

  let score = 0;
  const missing = [];
  const weak = [];

  if (cleanText(payload.full_name)) score += 3;
  else missing.push("Full Name");

  if (cleanText(payload.email)) score += 3;
  else missing.push("Email");

  if (cleanText(payload.phone)) score += 2;
  else weak.push("Add phone number");

  if (cleanText(payload.linkedin_url)) score += 2;
  else weak.push("Add LinkedIn profile");

  if (cleanText(payload.github_url)) score += 2;
  else weak.push("Add GitHub profile");

  if (cleanText(payload.objective).length >= 50) score += 6;
  else {
    missing.push("Professional Summary");
    weak.push("Write a stronger professional summary with role, skills, and career goal");
  }

  if (education.length > 0) score += 6;
  else missing.push("Education");

  if (skills.length >= 8) score += 8;
  else if (skills.length >= 5) score += 6;
  else if (skills.length > 0) {
    score += 3;
    weak.push("Add more relevant technical skills");
  } else {
    missing.push("Technical Skills");
  }

  if (projects.length >= 2) score += 8;
  else if (projects.length === 1) {
    score += 5;
    weak.push("Add one more strong project");
  } else {
    missing.push("Projects");
  }

  if (experience.length > 0) score += 4;
  else if (projects.length > 0) score += 2;

  if (certifications.length > 0) score += 3;
  else weak.push("Add certifications or courses");

  if (achievements.length > 0) score += 3;
  else weak.push("Add achievements or activities");

  return {
    score: Math.min(score, 50),
    missing,
    weak,
  };
}

function sectionScoreFromRawText(text = "") {
  const lower = normalizeText(text);

  const checks = [
    {
      name: "Email",
      ok: hasEmail(text),
      score: 3,
    },
    {
      name: "Phone",
      ok: hasPhone(text),
      score: 2,
    },
    {
      name: "Education",
      ok:
        lower.includes("education") ||
        lower.includes("b.tech") ||
        lower.includes("bachelor") ||
        lower.includes("mca") ||
        lower.includes("bca") ||
        lower.includes("degree"),
      score: 6,
    },
    {
      name: "Technical Skills",
      ok:
        lower.includes("skills") ||
        lower.includes("technical skills") ||
        lower.includes("technologies"),
      score: 8,
    },
    {
      name: "Projects",
      ok: lower.includes("project") || lower.includes("projects"),
      score: 8,
    },
    {
      name: "Professional Summary",
      ok:
        lower.includes("summary") ||
        lower.includes("objective") ||
        lower.includes("profile"),
      score: 6,
    },
    {
      name: "Experience / Internship",
      ok:
        lower.includes("experience") ||
        lower.includes("internship") ||
        lower.includes("training"),
      score: 4,
    },
    {
      name: "Certifications",
      ok:
        lower.includes("certification") ||
        lower.includes("certifications") ||
        lower.includes("course"),
      score: 3,
    },
    {
      name: "Achievements",
      ok:
        lower.includes("achievement") ||
        lower.includes("achievements") ||
        lower.includes("activities"),
      score: 3,
    },
  ];

  let score = 0;
  const missing = [];
  const weak = [];

  checks.forEach((item) => {
    if (item.ok) score += item.score;
    else missing.push(item.name);
  });

  if (!lower.includes("github")) weak.push("Add GitHub profile");
  if (!lower.includes("linkedin")) weak.push("Add LinkedIn profile");

  return {
    score: Math.min(score, 50),
    missing,
    weak,
  };
}

function keywordMatchScore(text = "", jobDescription = "", targetRole = "software_developer") {
  const profile = buildJobKeywords(jobDescription, targetRole);

  const requiredMatches = countKeywordMatches(text, profile.requiredKeywords);
  const preferredMatches = countKeywordMatches(text, profile.preferredKeywords);

  const requiredRatio =
    profile.requiredKeywords.length > 0
      ? requiredMatches.length / profile.requiredKeywords.length
      : 0;

  const preferredRatio =
    profile.preferredKeywords.length > 0
      ? preferredMatches.length / profile.preferredKeywords.length
      : 0;

  const requiredScore = Math.min(requiredRatio * 22, 22);
  const preferredScore = Math.min(preferredRatio * 8, 8);

  const score = Math.round(requiredScore + preferredScore);

  const missingRequired = profile.requiredKeywords.filter(
    (keyword) => !requiredMatches.includes(keyword)
  );

  const keywordSuggestions =
    missingRequired.length > 0
      ? [`Add important keywords: ${missingRequired.slice(0, 12).join(", ")}`]
      : [];

  return {
    score,
    requiredMatches,
    preferredMatches,
    missingRequired,
    keywordSuggestions,
    targetTitle: profile.title,
  };
}

function qualityScoreFromStructured(payload = {}) {
  const projects = toArray(payload.projects);
  const experience = toArray(payload.experience);

  let score = 0;
  const weak = [];

  const allProjectText = joinTexts(projects, [
    "title",
    "description",
    "tech_stack",
    "project_type",
  ]);

  const allExperienceText = joinTexts(experience, [
    "role",
    "company_name",
    "description",
    "experience_type",
  ]);

  const fullWorkText = `${allProjectText} ${allExperienceText}`;

  const actionVerbMatches = countKeywordMatches(fullWorkText, ACTION_VERBS);

  if (actionVerbMatches.length >= 5) score += 5;
  else if (actionVerbMatches.length >= 3) score += 3;
  else weak.push("Use action verbs like developed, implemented, optimized, integrated");

  const strongProjects = projects.filter((project) => {
    const desc = cleanText(project.description);
    const tech = cleanText(project.tech_stack);
    return desc.length >= 80 && tech.length >= 8;
  });

  if (strongProjects.length >= 2) score += 6;
  else if (strongProjects.length === 1) score += 3;
  else weak.push("Improve project descriptions with features, tech stack, and impact");

  if (hasQuantifiedImpact(fullWorkText)) score += 4;
  else weak.push("Add measurable impact like %, count, users, accuracy, or time saved");

  if (projects.some((project) => cleanText(project.github_url))) score += 2;
  else weak.push("Add GitHub links for projects");

  if (projects.some((project) => cleanText(project.live_url))) score += 1;

  return {
    score: Math.min(score, 18),
    weak,
  };
}

function qualityScoreFromRawText(text = "") {
  let score = 0;
  const weak = [];

  const actionVerbMatches = countKeywordMatches(text, ACTION_VERBS);

  if (actionVerbMatches.length >= 5) score += 5;
  else if (actionVerbMatches.length >= 3) score += 3;
  else weak.push("Use more action verbs like developed, implemented, optimized");

  if (hasQuantifiedImpact(text)) score += 4;
  else weak.push("Add measurable impact using numbers or percentages");

  if (normalizeText(text).includes("github")) score += 2;
  else weak.push("Add GitHub project links");

  if (normalizeText(text).includes("deployed") || normalizeText(text).includes("live")) {
    score += 1;
  }

  if (text.length >= 1800 && text.length <= 6000) score += 6;
  else if (text.length >= 900) score += 3;
  else weak.push("Resume content is too short. Add more project and skill details");

  return {
    score: Math.min(score, 18),
    weak,
  };
}

function formattingScore(text = "") {
  const weak = [];
  let score = 0;

  const clean = cleanText(text);
  const words = clean.split(/\s+/).filter(Boolean).length;

  if (words >= 250 && words <= 900) score += 5;
  else if (words > 900) weak.push("Resume may be too lengthy. Keep it concise");
  else weak.push("Resume content is too short for ATS evaluation");

  const hasBullets =
    clean.includes("•") ||
    clean.includes("- ") ||
    clean.includes("* ") ||
    /\n\d+\./.test(clean);

  if (hasBullets) score += 3;
  else weak.push("Use bullet points for better ATS readability");

  const badCharacters = /[|]{3,}|[_]{5,}|[^\x00-\x7F]{8,}/.test(clean);

  if (!badCharacters) score += 2;
  else weak.push("Avoid excessive symbols, tables, or unreadable formatting");

  return {
    score: Math.min(score, 10),
    weak,
  };
}

function buildResult({
  finalScore,
  label,
  missingSections,
  weakAreas,
  keywordSuggestions,
  keywordData,
  mode,
}) {
  const feedback = [
    `Your ATS resume score is ${finalScore}/100.`,
    `Target role used: ${keywordData.targetTitle}.`,
    `Evaluation mode: ${mode}.`,
    finalScore >= 85
      ? "Excellent resume. It has strong ATS keyword matching, complete sections, and good project impact."
      : finalScore >= 70
      ? "Good resume. It is placement-ready with minor improvements."
      : finalScore >= 55
      ? "Average resume. Improve keywords, projects, and missing sections."
      : "Resume needs improvement before applying for placements.",
    `Matched required keywords: ${keywordData.requiredMatches.length}.`,
    `Matched preferred keywords: ${keywordData.preferredMatches.length}.`,
  ].join(" ");

  return {
    ats_score: Number(finalScore.toFixed(2)),
    score_label: label,
    missing_sections: uniqueList(missingSections).join(", "),
    weak_areas: uniqueList(weakAreas).join(", "),
    keyword_suggestions: uniqueList(keywordSuggestions).join(", "),
    feedback,
  };
}

function analyzeResume(payload = {}, options = {}) {
  const targetRole = options.targetRole || payload.target_role || "software_developer";
  const jobDescription = options.jobDescription || payload.job_description || "";

  const text = buildStructuredResumeText(payload);

  const section = sectionScoreFromStructured(payload);
  const keyword = keywordMatchScore(text, jobDescription, targetRole);
  const quality = qualityScoreFromStructured(payload);
  const format = formattingScore(text);

  let finalScore = section.score + keyword.score + quality.score + format.score;
  finalScore = Math.max(0, Math.min(Math.round(finalScore), 100));

  return buildResult({
    finalScore,
    label: scoreLabel(finalScore),
    missingSections: section.missing,
    weakAreas: [...section.weak, ...quality.weak, ...format.weak],
    keywordSuggestions: keyword.keywordSuggestions,
    keywordData: keyword,
    mode: "Structured Resume Builder",
  });
}

function analyzeResumeText(text = "", options = {}) {
  const targetRole = options.targetRole || "software_developer";
  const jobDescription = options.jobDescription || "";

  const section = sectionScoreFromRawText(text);
  const keyword = keywordMatchScore(text, jobDescription, targetRole);
  const quality = qualityScoreFromRawText(text);
  const format = formattingScore(text);

  let finalScore = section.score + keyword.score + quality.score + format.score;
  finalScore = Math.max(0, Math.min(Math.round(finalScore), 100));

  return buildResult({
    finalScore,
    label: scoreLabel(finalScore),
    missingSections: section.missing,
    weakAreas: [...section.weak, ...quality.weak, ...format.weak],
    keywordSuggestions: keyword.keywordSuggestions,
    keywordData: keyword,
    mode: "Uploaded Resume Text",
  });
}

module.exports = {
  analyzeResume,
  analyzeResumeText,
};