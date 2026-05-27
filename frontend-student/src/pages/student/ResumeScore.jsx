import React, { useEffect, useMemo, useState } from "react";
import {
  getMyResume,
  getMyResumeScore,
  getResumeTemplates,
} from "../../services/resumeService";
import "../../styles/student/resume-builder.css";

function SafeLink({ href, label, className = "resumeLiveLink" }) {
  if (!href) return null;

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {label}
    </a>
  );
}

function splitTextList(value = "") {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function hasText(value = "") {
  return String(value || "").trim().length > 0;
}

function hasStrongSummary(resume) {
  return hasText(resume?.objective) && resume.objective.trim().length >= 50;
}

function getScoreLevel(scoreValue) {
  if (scoreValue >= 85) return "Excellent";
  if (scoreValue >= 70) return "Strong";
  if (scoreValue >= 55) return "Average";
  if (scoreValue >= 40) return "Basic";
  return "Weak";
}

function getScoreMessage(scoreValue) {
  if (scoreValue >= 85) {
    return "Excellent resume. Most important ATS requirements are satisfied.";
  }

  if (scoreValue >= 70) {
    return "Good resume. It is placement-ready, but a few improvements can increase the score.";
  }

  if (scoreValue >= 55) {
    return "Average resume. Improve missing sections, keywords, and project quality.";
  }

  return "Resume needs improvement before applying. Focus on sections, skills, projects, and keywords.";
}

function buildPerfectItems(resume, score) {
  const items = [];

  const missing = splitTextList(score?.missing_sections).map((item) =>
    item.toLowerCase()
  );

  const weak = splitTextList(score?.weak_areas).map((item) =>
    item.toLowerCase()
  );

  const keywordSuggestions = splitTextList(score?.keyword_suggestions);

  const education = resume?.education || [];
  const skills = resume?.skills || [];
  const projects = resume?.projects || [];
  const experience = resume?.experience || [];
  const certifications = resume?.certifications || [];
  const achievements = resume?.achievements || [];

  if (hasText(resume?.full_name) && hasText(resume?.email)) {
    items.push("Basic contact details are added correctly.");
  }

  if (hasText(resume?.phone)) {
    items.push("Phone number is available for recruiter contact.");
  }

  if (hasText(resume?.linkedin_url)) {
    items.push("LinkedIn profile is added.");
  }

  if (hasText(resume?.github_url)) {
    items.push("GitHub profile is added.");
  }

  if (hasStrongSummary(resume)) {
    items.push("Professional summary is clear and strong.");
  }

  if (education.length > 0 && !missing.includes("education")) {
    items.push("Education section is properly available.");
  }

  if (skills.length >= 8) {
    items.push("Technical skills section is strong.");
  } else if (skills.length >= 5) {
    items.push("Technical skills section is acceptable.");
  }

  if (projects.length >= 2) {
    items.push("Projects section is strong with multiple projects.");
  } else if (projects.length === 1) {
    items.push("At least one project is added.");
  }

  if (experience.length > 0) {
    items.push("Experience or internship details are added.");
  }

  if (certifications.length > 0) {
    items.push("Certifications or courses are added.");
  }

  if (achievements.length > 0) {
    items.push("Achievements or activities are added.");
  }

  if (!keywordSuggestions.length) {
    items.push("Keyword usage looks good for ATS screening.");
  }

  if (!weak.length && !missing.length) {
    items.push("No major missing sections or weak areas detected.");
  }

  return [...new Set(items)];
}

function buildImprovementItems(resume, score) {
  const scoreValue = Number(score?.ats_score || 0);

  const missingSections = splitTextList(score?.missing_sections).map(
    (item) => `Add missing section: ${item}`
  );

  const weakAreas = splitTextList(score?.weak_areas);
  const keywordSuggestions = splitTextList(score?.keyword_suggestions);

  const items = [...missingSections, ...weakAreas, ...keywordSuggestions];

  const skills = resume?.skills || [];
  const projects = resume?.projects || [];
  const certifications = resume?.certifications || [];
  const achievements = resume?.achievements || [];

  if (!hasStrongSummary(resume)) {
    items.push(
      "Write a stronger professional summary with target role, skills, project experience, and career goal."
    );
  }

  if (skills.length < 8) {
    items.push("Add at least 8 relevant technical skills.");
  }

  if (projects.length < 2) {
    items.push(
      "Add at least 2 strong projects with title, tech stack, features, and impact."
    );
  }

  if (!hasText(resume?.github_url)) {
    items.push("Add GitHub profile link.");
  }

  if (!hasText(resume?.linkedin_url)) {
    items.push("Add LinkedIn profile link.");
  }

  if (certifications.length === 0) {
    items.push("Add certifications or online courses.");
  }

  if (achievements.length === 0) {
    items.push("Add achievements, activities, hackathons, or leadership points.");
  }

  if (scoreValue < 70) {
    items.push(
      "Use more action verbs like developed, implemented, optimized, integrated, and deployed."
    );
    items.push(
      "Add measurable impact like accuracy, percentage, users, time saved, or number of records handled."
    );
  }

  if (scoreValue >= 85 && items.length === 0) {
    items.push(
      "Only minor polishing is needed. Keep the resume concise and role-specific."
    );
  }

  return [...new Set(items)].slice(0, 12);
}

function getPriorityFixes(resume, score) {
  const fixes = [];
  const scoreValue = Number(score?.ats_score || 0);

  const skills = resume?.skills || [];
  const projects = resume?.projects || [];
  const education = resume?.education || [];
  const certifications = resume?.certifications || [];
  const achievements = resume?.achievements || [];

  if (!hasText(resume?.email)) {
    fixes.push("Add a valid email address because recruiters and ATS systems require contact details.");
  }

  if (!hasText(resume?.phone)) {
    fixes.push("Add a phone number to make the resume recruiter-contact friendly.");
  }

  if (education.length === 0) {
    fixes.push("Add education details such as college name, degree, specialization, year, and CGPA/percentage.");
  }

  if (skills.length < 8) {
    fixes.push("Increase technical skills to at least 8–12 role-based skills.");
  }

  if (projects.length < 2) {
    fixes.push("Add at least two strong projects with technologies, features, and measurable results.");
  }

  if (!hasStrongSummary(resume)) {
    fixes.push("Improve the professional summary with your target role, core skills, and project experience.");
  }

  if (!hasText(resume?.github_url)) {
    fixes.push("Add GitHub link to prove your coding and project work.");
  }

  if (!hasText(resume?.linkedin_url)) {
    fixes.push("Add LinkedIn profile to improve professional credibility.");
  }

  if (certifications.length === 0) {
    fixes.push("Add certifications related to your target role.");
  }

  if (achievements.length === 0) {
    fixes.push("Add achievements, activities, hackathons, or leadership points.");
  }

  if (scoreValue < 70) {
    fixes.push("Use more ATS keywords related to your target job role.");
    fixes.push("Rewrite project descriptions using action verbs and measurable impact.");
  }

  return [...new Set(fixes)].slice(0, 8);
}

function getDetailedScoreBreakdown(resume, score) {
  const scoreValue = Number(score?.ats_score || 0);

  const skills = resume?.skills || [];
  const projects = resume?.projects || [];
  const education = resume?.education || [];
  const experience = resume?.experience || [];
  const certifications = resume?.certifications || [];
  const achievements = resume?.achievements || [];

  return [
    {
      title: "Contact Details",
      value:
        hasText(resume?.email) && hasText(resume?.phone)
          ? "Good"
          : "Needs Improvement",
      description:
        hasText(resume?.email) && hasText(resume?.phone)
          ? "Email and phone number are available, so recruiters can contact the candidate easily."
          : "Email and phone number should be clearly added at the top of the resume.",
    },
    {
      title: "Professional Summary",
      value: hasStrongSummary(resume) ? "Good" : "Needs Improvement",
      description: hasStrongSummary(resume)
        ? "The summary is long enough and suitable for ATS readability."
        : "The summary should include target role, technical skills, project experience, and career goal.",
    },
    {
      title: "Education",
      value: education.length > 0 ? "Good" : "Missing",
      description:
        education.length > 0
          ? "Education details are available."
          : "Add college name, degree, specialization, year, and CGPA/percentage.",
    },
    {
      title: "Technical Skills",
      value:
        skills.length >= 8
          ? "Strong"
          : skills.length >= 5
          ? "Average"
          : "Needs Improvement",
      description:
        skills.length >= 8
          ? "The resume contains a good number of technical skills."
          : "Add more job-related technical skills such as programming languages, databases, frameworks, tools, and core CS concepts.",
    },
    {
      title: "Projects",
      value:
        projects.length >= 2
          ? "Strong"
          : projects.length === 1
          ? "Average"
          : "Missing",
      description:
        projects.length >= 2
          ? "Multiple projects are available, which improves fresher resume strength."
          : "Add at least two strong projects with title, tech stack, features, and impact.",
    },
    {
      title: "Experience / Internship",
      value: experience.length > 0 ? "Good" : "Optional for Fresher",
      description:
        experience.length > 0
          ? "Experience or internship details are available."
          : "If there is no internship, strengthen project descriptions to show practical experience.",
    },
    {
      title: "Certifications",
      value: certifications.length > 0 ? "Good" : "Can Improve",
      description:
        certifications.length > 0
          ? "Certifications are available and add credibility."
          : "Add relevant certifications or online courses.",
    },
    {
      title: "Achievements",
      value: achievements.length > 0 ? "Good" : "Can Improve",
      description:
        achievements.length > 0
          ? "Achievements or activities are added."
          : "Add achievements, hackathons, leadership roles, or college activities.",
    },
    {
      title: "Overall ATS Readiness",
      value: getScoreLevel(scoreValue),
      description:
        scoreValue >= 85
          ? "The resume is highly ATS-friendly and ready for applications."
          : scoreValue >= 70
          ? "The resume is good, but a few improvements can increase the ATS score."
          : scoreValue >= 55
          ? "The resume is average and needs improvements before applying."
          : "The resume needs major improvements in sections, skills, projects, and keywords.",
    },
  ];
}

function getFinalRecommendation(scoreValue) {
  if (scoreValue >= 85) {
    return "This resume is strong and ready for job applications. Minor polishing and job-specific keyword customization can make it even better.";
  }

  if (scoreValue >= 70) {
    return "This resume is good for placements, but improving project descriptions, adding measurable impact, and increasing role-specific keywords can improve the score.";
  }

  if (scoreValue >= 55) {
    return "This resume is average. Add missing sections, improve the professional summary, add more technical skills, and strengthen projects before applying.";
  }

  return "This resume needs major improvement. Focus first on contact details, education, skills, projects, GitHub, LinkedIn, and ATS keywords.";
}

function InfoList({ items, emptyText, type = "normal" }) {
  if (!items.length) {
    return <p className="scoreEmptyText">{emptyText}</p>;
  }

  return (
    <ul className={`scoreInfoList ${type}`}>
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

function SavedResumePreview({ resume, template }) {
  const education = resume?.education || [];
  const skills = resume?.skills || [];
  const projects = resume?.projects || [];
  const experience = resume?.experience || [];
  const certifications = resume?.certifications || [];
  const achievements = resume?.achievements || [];

  if (template === "minimal" || template === "ats") {
    return (
      <div className="resumeTemplate minimalTemplate">
        <div className="minimalHeader">
          <h1>{resume.full_name || "Your Name"}</h1>

          <p className="minimalContactLine">
            {[resume.email, resume.phone].filter(Boolean).join(" • ")}
          </p>

          <div className="minimalLinks">
            <SafeLink href={resume.linkedin_url} label="LinkedIn" />
            <SafeLink href={resume.github_url} label="GitHub" />
            <SafeLink href={resume.portfolio_url} label="Portfolio" />
          </div>
        </div>

        <section className="minimalSection">
          <h2>Profile</h2>
          <p>{resume.objective || "No objective saved."}</p>
        </section>

        <section className="minimalSection">
          <h2>Skills</h2>
          <p className="minimalInlineText">
            {skills.length
              ? skills.map((item) => item.skill_name).join(" • ")
              : "No skills saved."}
          </p>
        </section>

        <section className="minimalSection">
          <h2>Projects</h2>
          {projects.length ? (
            projects.map((project, index) => (
              <div key={index} className="resumeItem">
                <div className="resumeItemTop">
                  <strong>{project.title}</strong>
                  <span>{project.tech_stack}</span>
                </div>
                <p>{project.description}</p>
              </div>
            ))
          ) : (
            <p className="previewPlaceholder">No projects saved.</p>
          )}
        </section>

        <section className="minimalSection">
          <h2>Education</h2>
          {education.length ? (
            education.map((edu, index) => (
              <div key={index} className="resumeItem">
                <div className="resumeItemTop">
                  <strong>{edu.institution_name}</strong>
                  <span>
                    {[edu.start_year, edu.end_year].filter(Boolean).join(" - ")}
                  </span>
                </div>
                <p>{[edu.degree, edu.specialization].filter(Boolean).join(" - ")}</p>
                {edu.cgpa_percentage ? <small>{edu.cgpa_percentage}</small> : null}
              </div>
            ))
          ) : (
            <p className="previewPlaceholder">No education saved.</p>
          )}
        </section>

        {experience.length ? (
          <section className="minimalSection">
            <h2>Experience</h2>
            {experience.map((exp, index) => (
              <div key={index} className="resumeItem">
                <div className="resumeItemTop">
                  <strong>{exp.company_name}</strong>
                  <span>
                    {[exp.start_date, exp.end_date].filter(Boolean).join(" - ")}
                  </span>
                </div>
                <p className="resumeRole">{exp.role}</p>
                <p>{exp.description}</p>
              </div>
            ))}
          </section>
        ) : null}

        {certifications.length ? (
          <section className="minimalSection">
            <h2>Certifications</h2>
            <ul className="resumeList">
              {certifications.map((item, index) => (
                <li key={index}>
                  {[item.title, item.provider, item.year].filter(Boolean).join(" - ")}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {achievements.length ? (
          <section className="minimalSection">
            <h2>Achievements</h2>
            <ul className="resumeList">
              {achievements.map((item, index) => (
                <li key={index}>{item.achievement_text}</li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    );
  }

  if (template === "sidebar") {
    return (
      <div className="resumeTemplate sidebarTemplate">
        <aside className="sidebarResumeSide">
          <h1>{resume.full_name || "Your Name"}</h1>
          <p>{resume.email || "your@email.com"}</p>
          <p>{resume.phone || "+91 xxxxxxxxxx"}</p>

          <SafeLink href={resume.linkedin_url} label="LinkedIn" />
          <SafeLink href={resume.github_url} label="GitHub" />
          <SafeLink href={resume.portfolio_url} label="Portfolio" />

          <h2>Skills</h2>
          <div className="previewSkills modernSkills">
            {skills.length ? (
              skills.map((item, index) => <span key={index}>{item.skill_name}</span>)
            ) : (
              <p className="previewPlaceholder">No skills saved.</p>
            )}
          </div>
        </aside>

        <main className="sidebarResumeMain">
          <section className="resumeSection">
            <h2>Profile</h2>
            <p>{resume.objective || "No objective saved."}</p>
          </section>

          <section className="resumeSection">
            <h2>Projects</h2>
            {projects.length ? (
              projects.map((project, index) => (
                <div key={index} className="modernProjectCard">
                  <strong>{project.title}</strong>
                  <p className="resumeRole">{project.tech_stack}</p>
                  <p>{project.description}</p>
                </div>
              ))
            ) : (
              <p className="previewPlaceholder">No projects saved.</p>
            )}
          </section>

          <section className="resumeSection">
            <h2>Education</h2>
            {education.length ? (
              education.map((edu, index) => (
                <div key={index} className="resumeItem modernBlock">
                  <strong>{edu.institution_name}</strong>
                  <p>{[edu.degree, edu.specialization].filter(Boolean).join(" - ")}</p>
                </div>
              ))
            ) : (
              <p className="previewPlaceholder">No education saved.</p>
            )}
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="resumeTemplate modernTemplate">
      <div className="modernHeroHeader">
        <div className="modernNameWrap">
          <span className="modernBadge">Saved Resume</span>
          <h1>{resume.full_name || "Your Name"}</h1>
          <p className="modernSummary">
            {resume.objective ||
              "A motivated candidate with strong technical skills, project experience, and problem-solving ability seeking growth opportunities."}
          </p>
        </div>

        <div className="modernSideCard">
          <h3>Contact</h3>
          <p>{resume.email || "your@email.com"}</p>
          <p>{resume.phone || "+91 xxxxxxxxxx"}</p>
          <SafeLink href={resume.linkedin_url} label="LinkedIn Profile" />
          <SafeLink href={resume.github_url} label="GitHub Profile" />
          <SafeLink href={resume.portfolio_url} label="Portfolio" />
        </div>
      </div>

      <div className="modernMainGrid">
        <div className="modernPrimary">
          <section className="resumeSection">
            <h2>Projects</h2>
            {projects.length ? (
              projects.map((project, index) => (
                <div key={index} className="modernProjectCard">
                  <div className="resumeItemTop">
                    <strong>{project.title}</strong>
                    <span>{project.tech_stack}</span>
                  </div>
                  <p>{project.description}</p>

                  <div className="resumeMiniLinks">
                    <SafeLink href={project.github_url} label="GitHub" />
                    <SafeLink href={project.live_url} label="Live Demo" />
                  </div>
                </div>
              ))
            ) : (
              <p className="previewPlaceholder">No projects saved.</p>
            )}
          </section>

          <section className="resumeSection">
            <h2>Experience</h2>
            {experience.length ? (
              experience.map((exp, index) => (
                <div key={index} className="resumeItem modernBlock">
                  <div className="resumeItemTop">
                    <strong>{exp.company_name}</strong>
                    <span>
                      {[exp.start_date, exp.end_date].filter(Boolean).join(" - ")}
                    </span>
                  </div>
                  <p className="resumeRole">{exp.role}</p>
                  <p>{exp.description}</p>
                </div>
              ))
            ) : (
              <p className="previewPlaceholder">
                Fresher profile — your projects act as practical experience.
              </p>
            )}
          </section>
        </div>

        <div className="modernSecondary">
          <section className="resumeSection">
            <h2>Skills</h2>
            <div className="previewSkills modernSkills">
              {skills.length ? (
                skills.map((item, index) => <span key={index}>{item.skill_name}</span>)
              ) : (
                <p className="previewPlaceholder">No skills saved.</p>
              )}
            </div>
          </section>

          <section className="resumeSection">
            <h2>Education</h2>
            {education.length ? (
              education.map((edu, index) => (
                <div key={index} className="resumeItem modernBlock">
                  <div className="resumeItemTop">
                    <strong>{edu.institution_name}</strong>
                    <span>
                      {[edu.start_year, edu.end_year].filter(Boolean).join(" - ")}
                    </span>
                  </div>
                  <p>{[edu.degree, edu.specialization].filter(Boolean).join(" - ")}</p>
                  {edu.cgpa_percentage ? <small>{edu.cgpa_percentage}</small> : null}
                </div>
              ))
            ) : (
              <p className="previewPlaceholder">No education saved.</p>
            )}
          </section>

          {certifications.length ? (
            <section className="resumeSection">
              <h2>Certifications</h2>
              <ul className="resumeList">
                {certifications.map((item, index) => (
                  <li key={index}>
                    {[item.title, item.provider, item.year].filter(Boolean).join(" - ")}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {achievements.length ? (
            <section className="resumeSection">
              <h2>Achievements</h2>
              <ul className="resumeList">
                {achievements.map((item, index) => (
                  <li key={index}>{item.achievement_text}</li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function ResumeScore() {
  const [score, setScore] = useState(null);
  const [resume, setResume] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [template, setTemplate] = useState("modern");

  const loadData = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const [scoreRes, resumeRes, templateRes] = await Promise.all([
        getMyResumeScore(),
        getMyResume(),
        getResumeTemplates(),
      ]);

      setScore(scoreRes?.data || null);
      setResume(resumeRes?.data || null);
      setTemplates(templateRes?.data || []);

      if (resumeRes?.data?.selected_template) {
        setTemplate(resumeRes.data.selected_template);
      }
    } catch (error) {
      console.error("Failed to load resume score page data:", error);
      setScore(null);
      setResume(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const scoreValue = Number(score?.ats_score || 0);
  const scoreWidth = Math.max(0, Math.min(scoreValue, 100));

  const perfectItems = useMemo(() => {
    if (!score || !resume) return [];
    return buildPerfectItems(resume, score);
  }, [resume, score]);

  const improvementItems = useMemo(() => {
    if (!score || !resume) return [];
    return buildImprovementItems(resume, score);
  }, [resume, score]);

  const priorityFixes = useMemo(() => {
    if (!score || !resume) return [];
    return getPriorityFixes(resume, score);
  }, [resume, score]);

  const detailedBreakdown = useMemo(() => {
    if (!score || !resume) return [];
    return getDetailedScoreBreakdown(resume, score);
  }, [resume, score]);

  const scoreMessage = useMemo(() => {
    return getScoreMessage(scoreValue);
  }, [scoreValue]);

  const finalRecommendation = useMemo(() => {
    return getFinalRecommendation(scoreValue);
  }, [scoreValue]);

  const renderTemplateOptions = () => {
    if (templates.length) {
      return templates.map((item) => (
        <option key={item.template_key} value={item.template_key}>
          {item.template_name}
          {item.is_ats_friendly ? " • ATS" : ""}
        </option>
      ));
    }

    return (
      <>
        <option value="modern">Modern Luxe</option>
        <option value="minimal">Minimal ATS</option>
        <option value="executive">Executive Elite</option>
        <option value="sidebar">Sidebar Pro</option>
        <option value="ats">ATS Simple</option>
      </>
    );
  };

  return (
    <div className="resumeBuilderPage">
      <div className="premiumHero">
        <div className="heroContent">
          <p className="heroEyebrow">ATS Resume Score</p>
          <h1>See how placement-ready your resume is</h1>
          <p className="heroText">
            Review your latest ATS score, perfect resume points, improvement areas,
            detailed score breakdown, priority fixes, and saved resume preview.
          </p>
        </div>
      </div>

      <div className="resumeTopStats">
        <div className="glass panel smallPanel">
          <span className="miniLabel">Portal Status</span>
          <strong className="miniValue">
            {loading ? "Loading..." : score ? "Available" : "No Score"}
          </strong>
        </div>

        <div className="glass panel smallPanel">
          <span className="miniLabel">Latest ATS Score</span>
          <strong className="miniValue">
            {score?.ats_score !== undefined && score?.ats_score !== null
              ? `${score.ats_score}/100`
              : "--"}
          </strong>
        </div>

        <div className="glass panel smallPanel">
          <span className="miniLabel">Template</span>
          <select
            className="darkSelect"
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
          >
            {renderTemplateOptions()}
          </select>
        </div>

        <div className="glass panel smallPanel">
          <span className="miniLabel">Quick Actions</span>
          <div className="topActionButtons">
            <button
              type="button"
              className="secondaryBtn"
              onClick={() => loadData(true)}
              disabled={refreshing}
            >
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="glass panel">
          <h2>Loading Resume Score...</h2>
          <p>Please wait while we fetch your latest ATS result and saved resume.</p>
        </div>
      ) : (
        <>
          {score ? (
            <>
              <div className="resumeScoreGrid">
                <div className="glass panel scoreHeroPanel">
                  <span className="scoreLabelText">ATS Score</span>

                  <div className="resumeMainScore">{score.ats_score}</div>

                  <div className="resumeScoreTag">
                    {score.score_label || "Scored"}
                  </div>

                  <div className="scoreProgressWrap">
                    <div className="scoreProgressTrack">
                      <div
                        className="scoreProgressFill"
                        style={{ width: `${scoreWidth}%` }}
                      />
                    </div>
                  </div>

                  <p className="scoreShortMessage">{scoreMessage}</p>
                </div>

                <div className="glass panel">
                  <h2>Feedback</h2>
                  <p>{score.feedback || "No feedback available."}</p>
                </div>
              </div>

              <div className="resumeScoreGrid">
                <div className="glass panel scoreGoodPanel">
                  <h2>Perfect / Correct in Resume</h2>
                  <InfoList
                    items={perfectItems}
                    emptyText="No strong points detected yet. Add complete resume details and analyze again."
                    type="good"
                  />
                </div>

                <div className="glass panel scoreImprovePanel">
                  <h2>Resume Improvements Needed</h2>
                  <InfoList
                    items={improvementItems}
                    emptyText="No major improvements needed. Your resume looks strong."
                    type="improve"
                  />
                </div>
              </div>

              <div className="glass panel scorePriorityPanel">
                <h2>Priority Fixes</h2>
                <p className="scoreSectionIntro">
                  These are the most important changes to improve your resume score quickly.
                </p>

                <InfoList
                  items={priorityFixes}
                  emptyText="No urgent fixes required. Your resume is already in good condition."
                  type="priority"
                />
              </div>

              <div className="glass panel">
                <h2>Detailed Score Breakdown</h2>
                <p className="scoreSectionIntro">
                  This section explains how different parts of your resume are performing.
                </p>

                <div className="scoreBreakdownGrid">
                  {detailedBreakdown.map((item, index) => (
                    <div className="scoreBreakdownCard" key={index}>
                      <div className="scoreBreakdownTop">
                        <h3>{item.title}</h3>
                        <span>{item.value}</span>
                      </div>
                      <p>{item.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="resumeScoreGrid">
                <div className="glass panel">
                  <h2>Missing Sections</h2>
                  <p>{score.missing_sections || "No major missing sections."}</p>
                </div>

                <div className="glass panel">
                  <h2>Weak Areas</h2>
                  <p>{score.weak_areas || "No major weak areas detected."}</p>
                </div>
              </div>

              <div className="glass panel">
                <h2>Keyword Suggestions</h2>
                <p>{score.keyword_suggestions || "Your keyword usage looks fine."}</p>
              </div>

              <div className="glass panel finalRecommendationPanel">
                <h2>Final Recommendation</h2>
                <p>{finalRecommendation}</p>
              </div>

              <div className="glass panel">
                <h2>Last Updated</h2>
                <p>
                  {score.analyzed_at
                    ? new Date(score.analyzed_at).toLocaleString()
                    : "Latest saved score available"}
                </p>
              </div>
            </>
          ) : (
            <div className="glass panel">
              <h2>No Resume Score Yet</h2>
              <p>
                Save your resume, analyze it, or upload an existing PDF or DOCX resume
                from the Resume Builder page to make the score visible here.
              </p>
            </div>
          )}

          {resume ? (
            <div className="glass panel">
              <div className="savedResumeHeader">
                <div>
                  <h2>Saved Resume</h2>
                  <p className="savedResumeSubtext">
                    This is the latest resume stored in your portal.
                  </p>
                </div>
              </div>

              <div className={`savedResumeCard template-${template}`}>
                <SavedResumePreview resume={resume} template={template} />
              </div>
            </div>
          ) : (
            <div className="glass panel">
              <h2>No Saved Resume</h2>
              <p>Create and save your resume from the Resume Builder page.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}