function toArray(value) {
  return Array.isArray(value) ? value : [];
}

function joinTexts(items, key = "description") {
  return items
    .map((item) => String(item?.[key] || "").trim())
    .filter(Boolean)
    .join(" ");
}

function countActionVerbs(text = "") {
  const verbs = [
    "built", "developed", "designed", "implemented", "created", "optimized",
    "managed", "led", "improved", "deployed", "integrated", "analyzed",
    "solved", "delivered", "collaborated", "engineered", "automated"
  ];
  const lower = text.toLowerCase();
  return verbs.filter((verb) => lower.includes(verb)).length;
}

function scoreLabel(score) {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Strong";
  if (score >= 55) return "Good";
  if (score >= 40) return "Basic";
  return "Poor";
}

function analyzeResume(payload = {}) {
  const education = toArray(payload.education);
  const skills = toArray(payload.skills);
  const projects = toArray(payload.projects);
  const experience = toArray(payload.experience);
  const certifications = toArray(payload.certifications);
  const achievements = toArray(payload.achievements);

  const missingSections = [];
  const weakAreas = [];
  const keywordSuggestions = [];

  let score = 0;

  if (payload.full_name && payload.email) score += 10;
  else missingSections.push("Personal details");

  if (payload.objective && payload.objective.trim().length >= 40) score += 10;
  else {
    missingSections.push("Career objective");
    weakAreas.push("Add a stronger professional summary/objective");
  }

  if (education.length > 0) score += 10;
  else missingSections.push("Education");

  if (skills.length >= 5) score += 15;
  else {
    weakAreas.push("Add more technical and tool-based skills");
    keywordSuggestions.push("React, Node.js, Express, MySQL, Python, Git, REST API");
    if (skills.length === 0) missingSections.push("Skills");
    score += Math.min(skills.length * 2, 8);
  }

  if (projects.length >= 2) score += 20;
  else {
    weakAreas.push("Add at least 2 strong projects with impact-focused descriptions");
    keywordSuggestions.push("Full Stack Project, API Integration, Authentication, Deployment, Real-time Features");
    score += projects.length ? 10 : 0;
    if (projects.length === 0) missingSections.push("Projects");
  }

  if (experience.length > 0) score += 10;
  else {
    weakAreas.push("Add internship, freelance, or practical experience if available");
  }

  if (certifications.length > 0 || achievements.length > 0) score += 10;
  else {
    weakAreas.push("Include certifications or achievements to strengthen the profile");
  }

  const combinedProjectText = joinTexts(projects, "description");
  const combinedExpText = joinTexts(experience, "description");
  const combinedText = `${payload.objective || ""} ${combinedProjectText} ${combinedExpText}`;

  const actionVerbCount = countActionVerbs(combinedText);
  if (actionVerbCount >= 4) score += 5;
  else {
    weakAreas.push("Use more action verbs like built, developed, implemented, optimized");
  }

  const keywordHits = [
    "react", "node", "express", "mysql", "python", "api", "project", "team",
    "developed", "designed", "implemented", "problem solving", "communication"
  ].filter((word) => combinedText.toLowerCase().includes(word)).length;

  if (keywordHits >= 6) score += 10;
  else {
    weakAreas.push("Increase ATS-friendly keywords related to your target role");
    keywordSuggestions.push("JavaScript, SQL, Data Structures, Problem Solving, Teamwork, Communication");
    score += Math.min(keywordHits, 5);
  }

  score = Math.min(100, score);

  const feedback = [
    `Your ATS resume score is ${score}/100.`,
    score >= 70
      ? "Your resume is in good shape for placements."
      : "Your resume needs more improvement before placements.",
    missingSections.length
      ? `Missing or weak sections: ${missingSections.join(", ")}.`
      : "Your resume covers the main sections well."
  ].join(" ");

  return {
    ats_score: Number(score.toFixed(2)),
    score_label: scoreLabel(score),
    missing_sections: [...new Set(missingSections)].join(", "),
    weak_areas: [...new Set(weakAreas)].join(", "),
    keyword_suggestions: [...new Set(keywordSuggestions)].join(", "),
    feedback
  };
}

module.exports = { analyzeResume };