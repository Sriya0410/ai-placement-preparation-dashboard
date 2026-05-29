import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getAdminResumeById } from "../services/adminResumeService";
import "../styles/admin-resume.css";
import "../styles/student/resume-builder.css";

function SafeLink({ href, label }) {
  if (!href) return null;

  return (
    <a
      href={normalizeUrl(href)}
      target="_blank"
      rel="noopener noreferrer"
      className="resumeLiveLink"
    >
      {label}
    </a>
  );
}

export default function AdminResumeView() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [resume, setResume] = useState(null);
  const [score, setScore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [template, setTemplate] = useState("modern");
  const [error, setError] = useState("");

  const loadResumeDetails = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await getAdminResumeById(id);

      const nextResume = res?.data?.resume || null;
      const nextScore = res?.data?.score || null;

      setResume(nextResume);
      setScore(nextScore);

      if (nextResume?.selected_template) {
        setTemplate(nextResume.selected_template);
      }
    } catch (err) {
      console.error("Failed to load admin resume details:", err);

      setError(
        err?.response?.data?.message || "Failed to load student resume details."
      );

      setResume(null);
      setScore(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResumeDetails();
  }, [id]);

  const education = useMemo(() => resume?.education || [], [resume]);
  const skills = useMemo(() => resume?.skills || [], [resume]);
  const projects = useMemo(() => resume?.projects || [], [resume]);
  const experience = useMemo(() => resume?.experience || [], [resume]);
  const certifications = useMemo(() => resume?.certifications || [], [resume]);
  const achievements = useMemo(() => resume?.achievements || [], [resume]);

  if (loading) {
    return (
      <div className="adminResumesPage">
        <div className="glass panel">
          <h2>Loading Resume...</h2>
          <p>Please wait while we fetch the student resume details.</p>
        </div>
      </div>
    );
  }

  if (!resume) {
    return (
      <div className="adminResumesPage">
        <div className="glass panel">
          <h2>Resume Not Found</h2>
          <p>
            {error || "The requested student resume could not be found."}
          </p>

          <button
            type="button"
            className="secondaryBtn"
            onClick={() => navigate("/admin/resumes")}
          >
            Back to Admin Resumes
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="adminResumesPage">
      <div className="adminHero glass">
        <div>
          <p className="heroEyebrow">Admin • Resume Detail View</p>
          <h1>Review full student resume and ATS insights</h1>
          <p className="heroSubtext">
            Check resume quality, project strength, missing sections, active
            portfolio links, selected template, and placement readiness.
          </p>
        </div>

        <div className="topActionButtons">
          <select
            className="darkSelect"
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
          >
            <option value="modern">Modern Luxe</option>
            <option value="minimal">Minimal ATS</option>
            <option value="executive">Executive Elite</option>
          </select>

          <button
            type="button"
            className="secondaryBtn"
            onClick={loadResumeDetails}
          >
            Refresh
          </button>

          <button
            type="button"
            className="secondaryBtn"
            onClick={() => navigate("/admin/resumes")}
          >
            Back
          </button>
        </div>
      </div>

      <div className="resumeTopStats">
        <div className="glass panel smallPanel">
          <span className="miniLabel">Student</span>
          <strong className="miniValue">{resume.full_name || "—"}</strong>
        </div>

        <div className="glass panel smallPanel">
          <span className="miniLabel">Selected Template</span>
          <strong className="miniValue">{formatTemplateName(template)}</strong>
        </div>

        <div className="glass panel smallPanel">
          <span className="miniLabel">ATS Score</span>
          <strong className="miniValue">
            {score?.ats_score !== undefined && score?.ats_score !== null
              ? `${score.ats_score}/100`
              : "--"}
          </strong>
        </div>

        <div className="glass panel smallPanel">
          <span className="miniLabel">Score Label</span>
          <strong className="miniValue">
            {score?.score_label || "Not Analyzed"}
          </strong>
        </div>
      </div>

      {score ? (
        <>
          <div className="resumeScoreGrid">
            <div className="glass panel scoreHeroPanel">
              <span className="scoreLabelText">ATS Score</span>
              <div className="resumeMainScore">{score.ats_score}</div>
              <div className="resumeScoreTag">
                {score.score_label || "Scored"}
              </div>
            </div>

            <div className="glass panel">
              <h2>Feedback</h2>
              <p>{score.feedback || "No feedback available."}</p>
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
            <p>{score.keyword_suggestions || "Keyword usage looks fine."}</p>
          </div>
        </>
      ) : (
        <div className="glass panel">
          <h2>No ATS Analysis Yet</h2>
          <p>
            This student has saved a resume, but ATS score is not available yet.
          </p>
        </div>
      )}

      <div className="glass panel">
        <div className="savedResumeHeader">
          <div>
            <h2>Student Resume Preview</h2>
            <p className="savedResumeSubtext">
              Admin can review full resume details, active links, and placement
              readiness.
            </p>
          </div>
        </div>

        <div className={`savedResumeCard template-${template}`}>
          <ResumePreview
            template={template}
            resume={resume}
            education={education}
            skills={skills}
            projects={projects}
            experience={experience}
            certifications={certifications}
            achievements={achievements}
          />
        </div>
      </div>
    </div>
  );
}

function ResumePreview({
  template,
  resume,
  education,
  skills,
  projects,
  experience,
  certifications,
  achievements,
}) {
  if (template === "minimal") {
    return (
      <div className="resumeTemplate minimalTemplate">
        <div className="minimalHeader">
          <h1>{resume.full_name || "Student Name"}</h1>

          <p className="minimalContactLine">
            {[resume.email, resume.phone].filter(Boolean).join(" • ") ||
              "email@example.com • +91 xxxxxxxxxx"}
          </p>

          <div className="minimalLinks">
            <SafeLink href={resume.linkedin_url} label="LinkedIn" />
            <SafeLink href={resume.github_url} label="GitHub" />
            <SafeLink href={resume.portfolio_url} label="Portfolio" />
          </div>
        </div>

        <div className="minimalBody">
          <ResumeSection title="Profile">
            <p>
              {resume.objective ||
                "A motivated candidate with technical skills and project experience."}
            </p>
          </ResumeSection>

          <ResumeSection title="Technical Skills">
            <p className="minimalInlineText">
              {skills.length
                ? skills.map((item) => item.skill_name).join(" • ")
                : "No skills added."}
            </p>
          </ResumeSection>

          <ResumeSection title="Education">
            <EducationList education={education} />
          </ResumeSection>

          <ResumeSection title="Projects">
            <ProjectList projects={projects} />
          </ResumeSection>

          <ResumeSection title="Experience">
            <ExperienceList experience={experience} />
          </ResumeSection>

          <ResumeSection title="Certifications">
            <CertificationList certifications={certifications} />
          </ResumeSection>

          <ResumeSection title="Achievements">
            <AchievementList achievements={achievements} />
          </ResumeSection>
        </div>
      </div>
    );
  }

  if (template === "executive") {
    return (
      <div className="resumeTemplate executiveTemplate">
        <div className="executiveHeader">
          <h1>{resume.full_name || "Student Name"}</h1>
          <p>
            {resume.objective ||
              "Professional summary with role, technical skills, and career objective."}
          </p>

          <div className="executiveContact">
            <span>{resume.email || "email@example.com"}</span>
            <span>{resume.phone || "+91 xxxxxxxxxx"}</span>
            <SafeLink href={resume.linkedin_url} label="LinkedIn" />
            <SafeLink href={resume.github_url} label="GitHub" />
            <SafeLink href={resume.portfolio_url} label="Portfolio" />
          </div>
        </div>

        <div className="executiveGrid">
          <div>
            <ResumeSection title="Key Projects">
              <ProjectList projects={projects} />
            </ResumeSection>

            <ResumeSection title="Experience">
              <ExperienceList experience={experience} />
            </ResumeSection>
          </div>

          <div>
            <ResumeSection title="Technical Skills">
              <SkillTags skills={skills} />
            </ResumeSection>

            <ResumeSection title="Education">
              <EducationList education={education} />
            </ResumeSection>

            <ResumeSection title="Certifications">
              <CertificationList certifications={certifications} />
            </ResumeSection>

            <ResumeSection title="Achievements">
              <AchievementList achievements={achievements} />
            </ResumeSection>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="resumeTemplate modernTemplate">
      <div className="modernHeroHeader">
        <div className="modernNameWrap">
          <span className="modernBadge">Student Resume</span>
          <h1>{resume.full_name || "Student Name"}</h1>

          <p className="modernSummary">
            {resume.objective ||
              "A motivated candidate with strong technical skills, project experience, and problem-solving ability seeking growth opportunities."}
          </p>
        </div>

        <div className="modernSideCard">
          <h3>Contact</h3>
          <p>{resume.email || "email@example.com"}</p>
          <p>{resume.phone || "+91 xxxxxxxxxx"}</p>

          <SafeLink href={resume.linkedin_url} label="LinkedIn Profile" />
          <SafeLink href={resume.github_url} label="GitHub Profile" />
          <SafeLink href={resume.portfolio_url} label="Portfolio" />
        </div>
      </div>

      <div className="modernMainGrid">
        <div className="modernPrimary">
          <ResumeSection title="Projects">
            <ProjectList projects={projects} />
          </ResumeSection>

          <ResumeSection title="Experience">
            <ExperienceList experience={experience} />
          </ResumeSection>
        </div>

        <div className="modernSecondary">
          <ResumeSection title="Technical Skills">
            <SkillTags skills={skills} />
          </ResumeSection>

          <ResumeSection title="Education">
            <EducationList education={education} />
          </ResumeSection>

          <ResumeSection title="Certifications">
            <CertificationList certifications={certifications} />
          </ResumeSection>

          <ResumeSection title="Achievements">
            <AchievementList achievements={achievements} />
          </ResumeSection>
        </div>
      </div>
    </div>
  );
}

function ResumeSection({ title, children }) {
  return (
    <section className="resumeSection">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function SkillTags({ skills }) {
  if (!skills.length) {
    return <p className="previewPlaceholder">No skills added.</p>;
  }

  return (
    <div className="previewSkills modernSkills">
      {skills.map((item, index) => (
        <span key={`${item.skill_name}-${index}`}>
          {item.skill_name || "Skill"}
        </span>
      ))}
    </div>
  );
}

function EducationList({ education }) {
  if (!education.length) {
    return <p className="previewPlaceholder">No education details added.</p>;
  }

  return (
    <>
      {education.map((edu, index) => (
        <div key={index} className="resumeItem modernBlock">
          <div className="resumeItemTop">
            <strong>{edu.institution_name || "Institution"}</strong>
            <span>
              {[edu.start_year, edu.end_year].filter(Boolean).join(" - ")}
            </span>
          </div>

          <p>
            {[edu.degree, edu.specialization].filter(Boolean).join(" - ") ||
              "Degree"}
          </p>

          {edu.cgpa_percentage ? <small>{edu.cgpa_percentage}</small> : null}
        </div>
      ))}
    </>
  );
}

function ProjectList({ projects }) {
  if (!projects.length) {
    return <p className="previewPlaceholder">No projects added.</p>;
  }

  return (
    <>
      {projects.map((project, index) => (
        <div key={index} className="modernProjectCard">
          <div className="resumeItemTop">
            <strong>{project.title || "Project Title"}</strong>
            <span>{project.tech_stack || project.project_type || ""}</span>
          </div>

          <p>{project.description || "No project description added."}</p>

          <div className="resumeMiniLinks">
            <SafeLink href={project.github_url} label="GitHub" />
            <SafeLink href={project.live_url} label="Live Demo" />
          </div>
        </div>
      ))}
    </>
  );
}

function ExperienceList({ experience }) {
  if (!experience.length) {
    return (
      <p className="previewPlaceholder">
        Fresher profile — projects can be considered as practical experience.
      </p>
    );
  }

  return (
    <>
      {experience.map((exp, index) => (
        <div key={index} className="resumeItem modernBlock">
          <div className="resumeItemTop">
            <strong>{exp.company_name || "Organization"}</strong>
            <span>
              {[exp.start_date, exp.end_date].filter(Boolean).join(" - ")}
            </span>
          </div>

          <p className="resumeRole">{exp.role || exp.experience_type}</p>
          <p>{exp.description || "No experience description added."}</p>
        </div>
      ))}
    </>
  );
}

function CertificationList({ certifications }) {
  if (!certifications.length) {
    return <p className="previewPlaceholder">No certifications added.</p>;
  }

  return (
    <ul className="resumeList">
      {certifications.map((item, index) => (
        <li key={index}>
          {[item.title, item.provider, item.year].filter(Boolean).join(" - ")}
        </li>
      ))}
    </ul>
  );
}

function AchievementList({ achievements }) {
  if (!achievements.length) {
    return <p className="previewPlaceholder">No achievements added.</p>;
  }

  return (
    <ul className="resumeList">
      {achievements.map((item, index) => (
        <li key={index}>{item.achievement_text || "Achievement"}</li>
      ))}
    </ul>
  );
}

function normalizeUrl(url = "") {
  const value = String(url || "").trim();

  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;

  return `https://${value}`;
}

function formatTemplateName(value = "") {
  const key = String(value || "modern").toLowerCase();

  if (key === "minimal") return "Minimal ATS";
  if (key === "executive") return "Executive Elite";
  if (key === "ats") return "ATS Simple";
  if (key === "sidebar") return "Sidebar Pro";

  return "Modern Luxe";
}