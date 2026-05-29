import React, { useEffect, useMemo, useState } from "react";
import {
  getMyResume,
  getMyResumeScore,
  analyzeMyResume,
} from "../../services/resumeService";
import "../../styles/student/resume-builder.css";

function hasText(value = "") {
  return String(value || "").trim().length > 0;
}

function normalizeUrl(url = "") {
  const value = String(url || "").trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${value}`;
}

function getDisplayValue(item, field) {
  if (item?.[field] === "Other") {
    return item?.[`${field}_custom`] || "Other";
  }

  return item?.[field] || "";
}

function SafeLink({ href, label, className = "resumeLiveLink" }) {
  if (!href) return null;

  return (
    <a href={normalizeUrl(href)} target="_blank" rel="noreferrer" className={className}>
      {label}
    </a>
  );
}

function splitTextList(value = "") {
  return String(value || "")
    .split(/\n|,|;/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeSuggestionText(item = "") {
  const text = String(item || "").trim();
  const lower = text.toLowerCase();

  if (!text) return "";

  if (
    lower.includes("measurable") ||
    lower.includes("accuracy") ||
    lower.includes("percentage") ||
    lower.includes("time saved") ||
    lower.includes("users") ||
    lower === "count" ||
    lower.includes("records")
  ) {
    return "Add numbers in your projects, like 90% accuracy, 5 modules, 100 users, or 50% time saved.";
  }

  if (lower.includes("github")) {
    return "Add GitHub links for your main projects, so recruiters can check your work.";
  }

  if (
    lower.includes("keywords") ||
    lower.includes("ats") ||
    lower.includes("node") ||
    lower.includes("rest api") ||
    lower.includes("api")
  ) {
    return "Add job keywords like Node.js, REST API, Git, OOP, Problem Solving, and Debugging.";
  }

  if (lower.includes("summary") || lower.includes("objective")) {
    return "Write a clear summary with your target role, main skills, projects, and career goal.";
  }

  if (lower.includes("technical skills") || lower.includes("skills")) {
    return "Add more technical skills, such as programming languages, frameworks, databases, and tools.";
  }

  if (lower.includes("project")) {
    return "Improve project details by adding title, technologies used, important features, and results.";
  }

  if (lower.includes("certification") || lower.includes("course")) {
    return "Add certificates or online courses related to your job role.";
  }

  if (
    lower.includes("achievement") ||
    lower.includes("activities") ||
    lower.includes("hackathon")
  ) {
    return "Add achievements, hackathons, activities, or leadership points.";
  }

  if (lower.includes("action verbs")) {
    return "Start project points with action words like Built, Developed, Integrated, Improved, and Deployed.";
  }

  return text;
}

function cleanKeywordText(value = "") {
  return String(value || "")
    .replaceAll("Add important keywords:", "")
    .replaceAll("add important keywords:", "")
    .replaceAll("Add role-specific ATS keywords:", "")
    .replaceAll("add role-specific ats keywords:", "")
    .replaceAll("Important keywords:", "")
    .replaceAll("important keywords:", "")
    .trim();
}

function splitKeywordList(value = "") {
  return cleanKeywordText(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function getWeakAreaItems(value = "") {
  const text = String(value || "").trim();

  if (!text) return [];

  const lower = text.toLowerCase();

  if (
    lower.includes("measurable") ||
    lower.includes("accuracy") ||
    lower.includes("percentage") ||
    lower.includes("time saved") ||
    lower.includes("users") ||
    lower.includes("records")
  ) {
    return [normalizeSuggestionText(text)];
  }

  return splitTextList(text).map(normalizeSuggestionText);
}

function getScoreLabel(score) {
  const value = Number(score || 0);

  if (value >= 85) return "Excellent";
  if (value >= 70) return "Strong";
  if (value >= 55) return "Good";
  if (value >= 40) return "Basic";
  return "Needs Improvement";
}

function getScoreMessage(score) {
  const value = Number(score || 0);

  if (value >= 85) {
    return "Your resume is strong and recruiter-ready. Only small improvements may be needed.";
  }

  if (value >= 70) {
    return "Your resume is good. Add a few missing details to make it more ATS-friendly.";
  }

  if (value >= 55) {
    return "Your resume has a good base. Improve skills, projects, and keywords for better results.";
  }

  if (value >= 40) {
    return "Your resume needs more complete details. Add strong sections, skills, and project impact.";
  }

  return "Your resume needs improvement. Fill all important sections and add role-based keywords.";
}

function hasStrongSummary(resume) {
  return String(resume?.objective || "").trim().length >= 50;
}

function buildPerfectItems(resume, score) {
  const items = [];

  const skills = resume?.skills || [];
  const projects = resume?.projects || [];
  const education = resume?.education || [];
  const experience = resume?.experience || [];
  const certifications = resume?.certifications || [];
  const achievements = resume?.achievements || [];

  if (hasText(resume?.full_name) && hasText(resume?.email)) {
    items.push("Basic contact details are added properly.");
  }

  if (hasText(resume?.phone)) {
    items.push("Phone number is added.");
  }

  if (hasText(resume?.linkedin_url)) {
    items.push("LinkedIn profile is added.");
  }

  if (hasText(resume?.github_url)) {
    items.push("GitHub profile is added.");
  }

  if (hasStrongSummary(resume)) {
    items.push("Professional summary is clear and useful.");
  }

  if (education.length > 0) {
    items.push("Education details are added.");
  }

  if (skills.length >= 8) {
    items.push("Good number of technical skills are added.");
  } else if (skills.length > 0) {
    items.push("Skills section is started.");
  }

  if (projects.length >= 2) {
    items.push("Multiple projects are added.");
  } else if (projects.length === 1) {
    items.push("Project section is added.");
  }

  if (experience.length > 0) {
    items.push("Experience or internship details are added.");
  }

  if (certifications.length > 0) {
    items.push("Certifications are added.");
  }

  if (achievements.length > 0) {
    items.push("Achievements or activities are added.");
  }

  if (Number(score?.ats_score || 0) >= 85) {
    items.push("Overall ATS score is strong.");
  }

  return [...new Set(items)].slice(0, 12);
}

function buildImprovementItems(resume, score) {
  const scoreValue = Number(score?.ats_score || 0);

  const missingSections = splitTextList(score?.missing_sections).map(
    (item) => `Add the ${item} section with clear details.`
  );

  const weakAreas = getWeakAreaItems(score?.weak_areas);
  const keywordSuggestions = splitKeywordList(score?.keyword_suggestions);

  const items = [...missingSections, ...weakAreas];

  const skills = resume?.skills || [];
  const projects = resume?.projects || [];
  const certifications = resume?.certifications || [];
  const achievements = resume?.achievements || [];

  if (keywordSuggestions.length > 0) {
    items.push(`Add job keywords like ${keywordSuggestions.join(", ")}.`);
  }

  if (!hasStrongSummary(resume)) {
    items.push(
      "Write a clear summary with your target role, main skills, projects, and career goal."
    );
  }

  if (skills.length < 8) {
    items.push(
      "Add more technical skills, such as programming languages, frameworks, databases, and tools."
    );
  }

  if (projects.length < 2) {
    items.push(
      "Add at least two strong projects with technologies used, important features, and results."
    );
  }

  if (!hasText(resume?.github_url)) {
    items.push("Add a GitHub profile link to show your coding work.");
  }

  if (!hasText(resume?.linkedin_url)) {
    items.push("Add a LinkedIn profile link to make your resume more professional.");
  }

  if (certifications.length === 0) {
    items.push("Add certificates or online courses related to your job role.");
  }

  if (achievements.length === 0) {
    items.push("Add achievements, hackathons, activities, or leadership points.");
  }

  if (scoreValue < 70) {
    items.push(
      "Start project points with action words like Built, Developed, Integrated, Improved, and Deployed."
    );

    items.push(
      "Add numbers in your projects, like 90% accuracy, 5 modules, 100 users, or 50% time saved."
    );
  }

  if (scoreValue >= 85 && items.length === 0) {
    items.push(
      "Only small changes are needed. Keep your resume short, clear, and job-specific."
    );
  }

  return [...new Set(items.filter(Boolean))].slice(0, 12);
}

function getPriorityFixes(resume, score) {
  const fixes = [];

  const skills = resume?.skills || [];
  const projects = resume?.projects || [];

  if (!hasText(resume?.full_name) || !hasText(resume?.email)) {
    fixes.push("Add your full name and professional email address.");
  }

  if (!hasStrongSummary(resume)) {
    fixes.push("Improve your professional summary.");
  }

  if (skills.length < 8) {
    fixes.push("Add more role-related technical skills.");
  }

  if (projects.length < 2) {
    fixes.push("Add at least two projects with clear descriptions.");
  }

  if (!hasText(resume?.github_url)) {
    fixes.push("Add GitHub link.");
  }

  if (!hasText(resume?.linkedin_url)) {
    fixes.push("Add LinkedIn link.");
  }

  const backendMissing = splitTextList(score?.missing_sections).map(
    (item) => `Add ${item} section.`
  );

  return [...new Set([...fixes, ...backendMissing])].slice(0, 6);
}

function getScoreBreakdown(resume) {
  const skills = resume?.skills || [];
  const projects = resume?.projects || [];
  const education = resume?.education || [];
  const experience = resume?.experience || [];
  const certifications = resume?.certifications || [];
  const achievements = resume?.achievements || [];

  return [
    {
      title: "Contact Details",
      score:
        hasText(resume?.full_name) &&
        hasText(resume?.email) &&
        hasText(resume?.phone)
          ? "Good"
          : "Improve",
      text: "Name, email, and phone number help recruiters contact you easily.",
    },
    {
      title: "Summary",
      score: hasStrongSummary(resume) ? "Good" : "Improve",
      text: "A clear summary should mention your role, skills, projects, and goal.",
    },
    {
      title: "Skills",
      score: skills.length >= 8 ? "Good" : "Improve",
      text: "Add 8–12 relevant skills including languages, frameworks, databases, and tools.",
    },
    {
      title: "Projects",
      score: projects.length >= 2 ? "Good" : "Improve",
      text: "Projects should include title, tech stack, features, GitHub links, and measurable results.",
    },
    {
      title: "Education",
      score: education.length > 0 ? "Good" : "Improve",
      text: "Education details should include college, degree, specialization, year, and CGPA/percentage.",
    },
    {
      title: "Extra Sections",
      score:
        experience.length || certifications.length || achievements.length
          ? "Good"
          : "Optional",
      text: "Certifications, internships, achievements, and activities can make your resume stronger.",
    },
  ];
}

function CardSuggestionList({ title, description, items, emptyText, variant = "improve" }) {
  return (
    <div className={`resumeImprovementsCard ${variant}`}>
      <div className="improvementHeader">
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </div>

      {items.length ? (
        <div className="suggestionList">
          {items.map((item, index) => (
            <div className="suggestionItem" key={index}>
              <span className="suggestionIcon">✓</span>
              <p>{item}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="scoreEmptyText">{emptyText}</p>
      )}
    </div>
  );
}

function PerfectResumeHighlights({ items }) {
  return (
    <CardSuggestionList
      title="Perfect / Correct in Resume"
      description="These parts of your resume are already good and help your ATS score."
      items={items}
      emptyText="No strong points detected yet. Add complete resume details and analyze again."
      variant="good"
    />
  );
}

function EnhancementSuggestions({ items }) {
  return (
    <CardSuggestionList
      title="Resume Enhancement Suggestions"
      description="Your resume is good. These simple changes can improve your ATS score and make it easier for recruiters to understand your skills."
      items={items}
      emptyText="No major improvements needed. Your resume looks strong."
      variant="improve"
    />
  );
}

function ScoreBreakdown({ items }) {
  return (
    <div className="glass panel">
      <h2>Resume Score Breakdown</h2>
      <p className="scoreSectionIntro">
        This shows which parts of your resume are strong and which parts need improvement.
      </p>

      <div className="scoreBreakdownGrid">
        {items.map((item, index) => (
          <div className="scoreBreakdownCard" key={index}>
            <div className="scoreBreakdownTop">
              <h3>{item.title}</h3>
              <span>{item.score}</span>
            </div>

            <p>{item.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResumeContentSections({
  variant = "modern",
  sectionVisibility,
  filledEducation,
  filledSkills,
  filledProjects,
  filledExperience,
  filledCertifications,
  filledAchievements,
}) {
  const groupedSkills = filledSkills.reduce((groups, item) => {
    const type = getDisplayValue(item, "skill_type") || "Technical Skills";

    if (!groups[type]) {
      groups[type] = [];
    }

    groups[type].push(item.skill_name);
    return groups;
  }, {});

  return (
    <>
      {sectionVisibility.skills && filledSkills.length ? (
        variant === "ats" ? (
          <section className="atsSection">
            <h2>Technical Skills</h2>

            <div className="atsSkillGroups">
              {Object.entries(groupedSkills).map(([type, skills]) => (
                <p key={type}>
                  <strong>{type}:</strong> {skills.join(", ")}
                </p>
              ))}
            </div>
          </section>
        ) : (
          <section className="resumeSection">
            <h2>Technical Skills</h2>

            <div className="skillGroupList">
              {Object.entries(groupedSkills).map(([type, skills]) => (
                <div className="skillGroupBlock" key={type}>
                  <h3>{type}</h3>

                  <div
                    className={`previewSkills ${
                      variant === "executive" ? "executiveSkills" : "modernSkills"
                    }`}
                  >
                    {skills.map((skill, index) => (
                      <span key={`${type}-${index}`}>{skill}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )
      ) : null}

      {sectionVisibility.projects && filledProjects.length ? (
        variant === "ats" ? (
          <section className="atsSection">
            <h2>Projects</h2>

            {filledProjects.map((project, index) => (
              <div className="atsItem" key={index}>
                <strong>{project.title}</strong>

                <p>
                  {[project.tech_stack, getDisplayValue(project, "project_type")]
                    .filter(Boolean)
                    .join(" | ")}
                </p>

                <p>{project.description}</p>
              </div>
            ))}
          </section>
        ) : (
          <section className="resumeSection">
            <h2>{variant === "executive" ? "Key Projects" : "Academic Projects"}</h2>

            {filledProjects.map((project, index) => (
              <div
                key={index}
                className={variant === "executive" ? "executiveBlock" : "modernProjectCard"}
              >
                <div className="resumeItemTop">
                  <strong>{project.title}</strong>
                  <span>{getDisplayValue(project, "project_type")}</span>
                </div>

                <p className="resumeRole">{project.tech_stack}</p>
                <p>{project.description}</p>

                <div className="resumeMiniLinks">
                  <SafeLink href={project.github_url} label="GitHub" />
                  <SafeLink href={project.live_url} label="Live Demo" />
                </div>
              </div>
            ))}
          </section>
        )
      ) : null}

      {sectionVisibility.experience && filledExperience.length ? (
        variant === "ats" ? (
          <section className="atsSection">
            <h2>Experience / Internship</h2>

            {filledExperience.map((exp, index) => (
              <div className="atsItem" key={index}>
                <strong>{exp.role}</strong>

                <p>
                  {[
                    exp.company_name,
                    getDisplayValue(exp, "experience_type"),
                    exp.start_date,
                    exp.end_date,
                  ]
                    .filter(Boolean)
                    .join(" | ")}
                </p>

                <p>{exp.description}</p>
              </div>
            ))}
          </section>
        ) : (
          <section className="resumeSection">
            <h2>Experience</h2>

            {filledExperience.map((exp, index) => (
              <div
                key={index}
                className={variant === "executive" ? "executiveBlock" : "resumeItem modernBlock"}
              >
                <div className="resumeItemTop">
                  <strong>{exp.company_name}</strong>
                  <span>{getDisplayValue(exp, "experience_type")}</span>
                </div>

                <p className="resumeRole">{exp.role}</p>
                <p>{[exp.start_date, exp.end_date].filter(Boolean).join(" - ")}</p>
                <p>{exp.description}</p>
              </div>
            ))}
          </section>
        )
      ) : null}

      {sectionVisibility.education && filledEducation.length ? (
        variant === "ats" ? (
          <section className="atsSection">
            <h2>Education</h2>

            {filledEducation.map((edu, index) => (
              <div className="atsItem" key={index}>
                <strong>{edu.institution_name}</strong>

                <p>
                  {[
                    getDisplayValue(edu, "degree"),
                    getDisplayValue(edu, "specialization"),
                    edu.start_year && edu.end_year
                      ? `${edu.start_year} - ${edu.end_year}`
                      : "",
                    edu.cgpa_percentage,
                  ]
                    .filter(Boolean)
                    .join(" | ")}
                </p>
              </div>
            ))}
          </section>
        ) : (
          <section className="resumeSection">
            <h2>Education</h2>

            {filledEducation.map((edu, index) => (
              <div
                key={index}
                className={variant === "executive" ? "executiveBlock" : "resumeItem modernBlock"}
              >
                <div className="resumeItemTop">
                  <strong>{edu.institution_name}</strong>
                  <span>{[edu.start_year, edu.end_year].filter(Boolean).join(" - ")}</span>
                </div>

                <p>
                  {[getDisplayValue(edu, "degree"), getDisplayValue(edu, "specialization")]
                    .filter(Boolean)
                    .join(" - ")}
                </p>

                {edu.cgpa_percentage ? <small>{edu.cgpa_percentage}</small> : null}
              </div>
            ))}
          </section>
        )
      ) : null}

      {sectionVisibility.certifications && filledCertifications.length ? (
        variant === "ats" ? (
          <section className="atsSection">
            <h2>Certifications</h2>

            <ul>
              {filledCertifications.map((item, index) => (
                <li key={index}>
                  {[item.title, getDisplayValue(item, "provider"), item.year]
                    .filter(Boolean)
                    .join(" - ")}
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <section className="resumeSection">
            <h2>Certifications & Courses</h2>

            <ul className="resumeList">
              {filledCertifications.map((item, index) => (
                <li key={index}>
                  {[item.title, getDisplayValue(item, "provider"), item.year]
                    .filter(Boolean)
                    .join(" - ")}
                </li>
              ))}
            </ul>
          </section>
        )
      ) : null}

      {sectionVisibility.achievements && filledAchievements.length ? (
        variant === "ats" ? (
          <section className="atsSection">
            <h2>Achievements</h2>

            <ul>
              {filledAchievements.map((item, index) => (
                <li key={index}>{item.achievement_text}</li>
              ))}
            </ul>
          </section>
        ) : (
          <section className="resumeSection">
            <h2>Achievements & Activities</h2>

            <ul className="resumeList">
              {filledAchievements.map((item, index) => (
                <li key={index}>{item.achievement_text}</li>
              ))}
            </ul>
          </section>
        )
      ) : null}
    </>
  );
}

function SavedResumePreview({ resume }) {
  const selectedTemplate = resume?.selected_template || "modern";

  const filledEducation = Array.isArray(resume?.education) ? resume.education : [];
  const filledSkills = Array.isArray(resume?.skills) ? resume.skills : [];
  const filledProjects = Array.isArray(resume?.projects) ? resume.projects : [];
  const filledExperience = Array.isArray(resume?.experience) ? resume.experience : [];
  const filledCertifications = Array.isArray(resume?.certifications)
    ? resume.certifications
    : [];
  const filledAchievements = Array.isArray(resume?.achievements)
    ? resume.achievements
    : [];

  const sectionVisibility = {
    education: filledEducation.length > 0,
    skills: filledSkills.length > 0,
    projects: filledProjects.length > 0,
    experience: filledExperience.length > 0,
    certifications: filledCertifications.length > 0,
    achievements: filledAchievements.length > 0,
  };

  const contactLine = [resume?.email, resume?.phone].filter(Boolean).join(" • ");

  const commonProps = {
    sectionVisibility,
    filledEducation,
    filledSkills,
    filledProjects,
    filledExperience,
    filledCertifications,
    filledAchievements,
  };

  return (
    <div className="glass panel">
      <div className="savedResumeHeader">
        <div>
          <h2>Saved Resume Preview</h2>
          <p className="savedResumeSubtext">
            This preview uses the same template selected in Resume Builder.
          </p>
        </div>

        <span className="resumeScoreTag">{selectedTemplate.toUpperCase()}</span>
      </div>

      <div className="savedResumeCard">
        {selectedTemplate === "ats" ? (
          <div className="resumeTemplate atsTemplate">
            <div className="atsHeader">
              <h1>{resume?.full_name || "Your Name"}</h1>

              <div className="atsContact">
                {[contactLine, resume?.linkedin_url, resume?.github_url, resume?.portfolio_url]
                  .filter(Boolean)
                  .join(" | ")}
              </div>
            </div>

            {hasText(resume?.objective) ? (
              <section className="atsSection">
                <h2>Professional Summary</h2>
                <p>{resume.objective}</p>
              </section>
            ) : null}

            <ResumeContentSections variant="ats" {...commonProps} />
          </div>
        ) : selectedTemplate === "minimal" ? (
          <div className="resumeTemplate minimalTemplate">
            <div className="minimalHeader">
              <h1>{resume?.full_name || "Your Name"}</h1>

              <p className="minimalContactLine">
                {contactLine || "your@email.com • +91 xxxxxxxxxx"}
              </p>

              <div className="minimalLinks">
                <SafeLink href={resume?.linkedin_url} label="LinkedIn" />
                <SafeLink href={resume?.github_url} label="GitHub" />
                <SafeLink href={resume?.portfolio_url} label="Portfolio" />
              </div>
            </div>

            <div className="minimalBody">
              {hasText(resume?.objective) ? (
                <section className="minimalSection">
                  <h2>Professional Summary</h2>
                  <p>{resume.objective}</p>
                </section>
              ) : null}

              <ResumeContentSections variant="modern" {...commonProps} />
            </div>
          </div>
        ) : selectedTemplate === "sidebar" ? (
          <div className="resumeTemplate sidebarTemplate">
            <aside className="sidebarResumeSide">
              <h1>{resume?.full_name || "Your Name"}</h1>
              <p>{resume?.email || "your@email.com"}</p>
              <p>{resume?.phone || "+91 xxxxxxxxxx"}</p>

              <SafeLink href={resume?.linkedin_url} label="LinkedIn" />
              <SafeLink href={resume?.github_url} label="GitHub" />
              <SafeLink href={resume?.portfolio_url} label="Portfolio" />

              {filledSkills.length ? (
                <>
                  <h2>Skills</h2>

                  <div className="sidebarSkills">
                    {filledSkills.map((item, index) => (
                      <span key={index}>{item.skill_name}</span>
                    ))}
                  </div>
                </>
              ) : null}

              {filledEducation.length ? (
                <>
                  <h2>Education</h2>

                  {filledEducation.map((edu, index) => (
                    <div key={index} className="sidebarMiniBlock">
                      <strong>{edu.institution_name}</strong>

                      <p>
                        {[getDisplayValue(edu, "degree"), getDisplayValue(edu, "specialization")]
                          .filter(Boolean)
                          .join(" - ")}
                      </p>
                    </div>
                  ))}
                </>
              ) : null}
            </aside>

            <main className="sidebarResumeMain">
              {hasText(resume?.objective) ? (
                <section className="resumeSection">
                  <h2>Profile</h2>
                  <p>{resume.objective}</p>
                </section>
              ) : null}

              <ResumeContentSections
                variant="modern"
                {...commonProps}
                sectionVisibility={{
                  ...sectionVisibility,
                  skills: false,
                  education: false,
                }}
              />
            </main>
          </div>
        ) : selectedTemplate === "executive" ? (
          <div className="resumeTemplate executiveTemplate">
            <div className="executiveHeader">
              <h1>{resume?.full_name || "Your Name"}</h1>

              {hasText(resume?.objective) ? <p>{resume.objective}</p> : null}

              <div className="executiveContact">
                <span>{resume?.email || "your@email.com"}</span>
                <span>{resume?.phone || "+91 xxxxxxxxxx"}</span>
                <SafeLink href={resume?.linkedin_url} label="LinkedIn" />
                <SafeLink href={resume?.github_url} label="GitHub" />
                <SafeLink href={resume?.portfolio_url} label="Portfolio" />
              </div>
            </div>

            <div className="executiveGrid">
              <div>
                <ResumeContentSections
                  variant="executive"
                  {...commonProps}
                  sectionVisibility={{
                    ...sectionVisibility,
                    skills: false,
                    education: false,
                    certifications: false,
                    achievements: false,
                  }}
                />
              </div>

              <div>
                <ResumeContentSections
                  variant="executive"
                  {...commonProps}
                  sectionVisibility={{
                    education: sectionVisibility.education,
                    skills: sectionVisibility.skills,
                    projects: false,
                    experience: false,
                    certifications: sectionVisibility.certifications,
                    achievements: sectionVisibility.achievements,
                  }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="resumeTemplate modernTemplate">
            <div className="modernHeroHeader">
              <div className="modernNameWrap">
                <span className="modernBadge">Portfolio Resume</span>

                <h1>{resume?.full_name || "Your Name"}</h1>

                <p className="modernSummary">
                  {resume?.objective ||
                    "A motivated candidate with strong technical skills, project experience, and problem-solving ability seeking growth opportunities."}
                </p>
              </div>

              <div className="modernSideCard">
                <h3>Contact</h3>
                <p>{resume?.email || "your@email.com"}</p>
                <p>{resume?.phone || "+91 xxxxxxxxxx"}</p>

                <SafeLink href={resume?.linkedin_url} label="LinkedIn Profile" />
                <SafeLink href={resume?.github_url} label="GitHub Profile" />
                <SafeLink href={resume?.portfolio_url} label="Portfolio" />
              </div>
            </div>

            <div className="modernMainGrid">
              <div className="modernPrimary">
                <ResumeContentSections
                  variant="modern"
                  {...commonProps}
                  sectionVisibility={{
                    ...sectionVisibility,
                    skills: false,
                    education: false,
                    certifications: false,
                    achievements: false,
                  }}
                />
              </div>

              <div className="modernSecondary">
                <ResumeContentSections
                  variant="modern"
                  {...commonProps}
                  sectionVisibility={{
                    education: sectionVisibility.education,
                    skills: sectionVisibility.skills,
                    projects: false,
                    experience: false,
                    certifications: sectionVisibility.certifications,
                    achievements: sectionVisibility.achievements,
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ResumeScore() {
  const [resume, setResume] = useState(null);
  const [score, setScore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [message, setMessage] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setMessage("");

      const [resumeRes, scoreRes] = await Promise.all([
        getMyResume(),
        getMyResumeScore().catch(() => null),
      ]);

      setResume(resumeRes?.data || null);
      setScore(scoreRes?.data || null);
    } catch (error) {
      console.error("Resume score load error:", error);
      setMessage(error?.response?.data?.message || "Failed to load resume score");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAnalyzeAgain = async () => {
    try {
      setAnalyzing(true);
      setMessage("");

      const res = await analyzeMyResume();

      if (res?.data?.score) {
        setScore(res.data.score);
      } else if (res?.data?.ats_score !== undefined) {
        setScore(res.data);
      } else {
        await loadData();
      }

      setMessage(res?.message || "Resume analyzed successfully");
    } catch (error) {
      console.error("Analyze again error:", error);
      setMessage(error?.response?.data?.message || "Failed to analyze resume");
    } finally {
      setAnalyzing(false);
    }
  };

  const finalScore = Number(score?.ats_score || 0);
  const scoreLabel = score?.score_label || getScoreLabel(finalScore);
  const scoreMessage = getScoreMessage(finalScore);

  const perfectItems = useMemo(
    () => buildPerfectItems(resume || {}, score || {}),
    [resume, score]
  );

  const improvementItems = useMemo(
    () => buildImprovementItems(resume || {}, score || {}),
    [resume, score]
  );

  const priorityFixes = useMemo(
    () => getPriorityFixes(resume || {}, score || {}),
    [resume, score]
  );

  const breakdownItems = useMemo(() => getScoreBreakdown(resume || {}), [resume]);

  if (loading) {
    return (
      <div className="resumeBuilderPage">
        <div className="glass panel">
          <h2>Loading Resume Score...</h2>
          <p>Please wait while we fetch your resume details.</p>
        </div>
      </div>
    );
  }

  if (!resume) {
    return (
      <div className="resumeBuilderPage">
        <div className="premiumHero">
          <div className="heroContent">
            <p className="heroEyebrow">Resume Score</p>
            <h1>No resume found</h1>
            <p className="heroText">
              Please build and save your resume first to view your ATS score.
            </p>
          </div>
        </div>

        <a href="/student/resume-builder" className="primaryBtn">
          Build Resume
        </a>
      </div>
    );
  }

  return (
    <div className="resumeBuilderPage">
      <div className="premiumHero">
        <div className="heroContent">
          <p className="heroEyebrow">Resume Score</p>

          <h1>Your ATS Resume Score Report</h1>

          <p className="heroText">
            Check what is good in your resume and what needs improvement before applying for jobs.
          </p>
        </div>
      </div>

      {message ? <div className="resumeMessage">{message}</div> : null}

      <div className="resumeScoreGrid">
        <div className="glass panel scoreHeroPanel">
          <span className="scoreLabelText">ATS Resume Score</span>

          <div className="resumeMainScore">{Math.round(finalScore)}/100</div>

          <span className="resumeScoreTag">{scoreLabel}</span>

          <div className="scoreProgressWrap">
            <div className="scoreProgressTrack">
              <div
                className="scoreProgressFill"
                style={{
                  width: `${Math.min(Math.max(finalScore, 0), 100)}%`,
                }}
              />
            </div>
          </div>

          <p className="scoreShortMessage">{scoreMessage}</p>

          <div className="finalizeActions">
            <button
              type="button"
              className="primaryBtn"
              onClick={handleAnalyzeAgain}
              disabled={analyzing}
            >
              {analyzing ? "Analyzing..." : "Analyze Again"}
            </button>

            <a href="/student/resume-builder" className="secondaryBtn">
              Edit Resume
            </a>
          </div>
        </div>

        <div className="glass panel scorePriorityPanel">
          <h2>Priority Fixes</h2>

          <p className="scoreSectionIntro">
            Fix these first to improve your resume score quickly.
          </p>

          {priorityFixes.length ? (
            <ul className="scoreInfoList priority">
              {priorityFixes.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="scoreEmptyText">
              No urgent fixes found. Your resume is already in good condition.
            </p>
          )}
        </div>
      </div>

      <div className="resumeCompactInfoGrid">
  <PerfectResumeHighlights items={perfectItems} />

  <EnhancementSuggestions items={improvementItems} />

  <ScoreBreakdown items={breakdownItems} />

  <div className="glass panel finalRecommendationPanel compactFinalRecommendation">
    <h2>Final Recommendation</h2>

    <p>
      Keep your resume simple, ATS-friendly, and job-specific. For every job role,
      add related keywords from the job description and keep your projects clear with
      technologies, features, GitHub links, and measurable results.
    </p>
  </div>
</div>

      <SavedResumePreview resume={resume} />
    </div>
  );
}