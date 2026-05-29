import React, { useEffect, useMemo, useState } from "react";
import html2pdf from "html2pdf.js";
import {
  analyzeMyResume,
  getMyResume,
  getMyResumeScore,
  getResumeTemplates,
  saveMyResume,
  uploadAndAnalyzeResume,
} from "../../services/resumeService";
import "../../styles/student/resume-builder.css";

const emptyEducation = {
  institution_name: "",
  degree: "",
  degree_custom: "",
  specialization: "",
  specialization_custom: "",
  start_year: "",
  end_year: "",
  cgpa_percentage: "",
};

const emptySkill = {
  skill_name: "",
  skill_type: "Programming Languages",
  skill_type_custom: "",
};

const emptyProject = {
  project_type: "Academic Major Project",
  project_type_custom: "",
  title: "",
  description: "",
  tech_stack: "",
  github_url: "",
  live_url: "",
};

const emptyExperience = {
  experience_type: "Internship",
  experience_type_custom: "",
  company_name: "",
  role: "",
  start_date: "",
  end_date: "",
  description: "",
};

const emptyCertification = {
  title: "",
  provider: "",
  provider_custom: "",
  year: "",
};

const emptyAchievement = {
  achievement_text: "",
};

const defaultSectionVisibility = {
  education: true,
  skills: true,
  projects: true,
  experience: false,
  certifications: false,
  achievements: false,
};

const blankMap = {
  education: emptyEducation,
  skills: emptySkill,
  projects: emptyProject,
  experience: emptyExperience,
  certifications: emptyCertification,
  achievements: emptyAchievement,
};

const fallbackTemplates = [
  {
    template_key: "modern",
    template_name: "Modern Luxe",
    template_category: "STANDARD",
    is_ats_friendly: 0,
    description: "Premium modern two-column resume.",
  },
  {
    template_key: "minimal",
    template_name: "Minimal ATS",
    template_category: "ATS",
    is_ats_friendly: 1,
    description: "Clean minimal ATS-friendly layout.",
  },
  {
    template_key: "ats",
    template_name: "ATS Simple",
    template_category: "ATS",
    is_ats_friendly: 1,
    description: "Plain text ATS optimized layout.",
  },
  {
    template_key: "executive",
    template_name: "Executive Elite",
    template_category: "PREMIUM",
    is_ats_friendly: 0,
    description: "Professional executive style layout.",
  },
  {
    template_key: "sidebar",
    template_name: "Sidebar Pro",
    template_category: "PREMIUM",
    is_ats_friendly: 0,
    description: "Sidebar based professional layout.",
  },
];

const DROPDOWN_OPTIONS = {
  degree: [
    "MCA",
    "MBA",
    "M.Tech",
    "B.Tech",
    "BCA",
    "B.Sc",
    "B.Com",
    "BA",
    "Diploma",
    "Intermediate",
    "SSC",
    "Other",
  ],
  specialization: [
    "Computer Applications",
    "Computer Science",
    "Information Technology",
    "Artificial Intelligence",
    "Data Science",
    "Cyber Security",
    "Electronics and Communication",
    "Mechanical Engineering",
    "Civil Engineering",
    "Business Administration",
    "Other",
  ],
  skill_type: [
    "Programming Languages",
    "Frontend Technologies",
    "Backend Technologies",
    "Database Skills",
    "Tools & Platforms",
    "AI / ML Skills",
    "Cloud Basics",
    "Core CS Concepts",
    "Soft Skills",
    "Other",
  ],
  project_type: [
    "Full Stack Project",
    "MERN Stack Project",
    "Frontend Project",
    "Backend Project",
    "Machine Learning Project",
    "AI Project",
    "Android App Project",
    "Data Analytics Project",
    "Cyber Security Project",
    "Academic Mini Project",
    "Academic Major Project",
    "Other",
  ],
  experience_type: [
    "Internship",
    "Training",
    "Workshop",
    "Freelance",
    "Part-time",
    "Academic Project Experience",
    "Other",
  ],
  provider: [
    "Coursera",
    "Google",
    "Microsoft",
    "IBM",
    "Infosys Springboard",
    "NPTEL",
    "Udemy",
    "Great Learning",
    "Cisco Networking Academy",
    "AICTE",
    "College / University",
    "Other",
  ],
};

function SafeLink({ href, label, className = "resumeLiveLink" }) {
  if (!href) return null;

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {label}
    </a>
  );
}

function getDisplayValue(item, field) {
  if (item?.[field] === "Other") {
    return item?.[`${field}_custom`] || "Other";
  }

  return item?.[field] || "";
}

function normalizeUrl(url = "") {
  const value = String(url || "").trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${value}`;
}

function hasText(value = "") {
  return String(value || "").trim().length > 0;
}

function SectionEditor({
  title,
  subtitle,
  section,
  enabled,
  items,
  fields,
  onChange,
  onDropdownChange,
  onAdd,
  onRemove,
  onClear,
  onToggleSection,
  isOpen,
  onOpen,
  stepNumber,
}) {
  const itemCount = Array.isArray(items)
    ? items.filter((item) =>
        Object.values(item || {}).some((value) => String(value || "").trim())
      ).length
    : 0;

  const isExperience = section === "experience";

  return (
    <div
      className={`glass panel accordionSection ${isOpen ? "open" : ""} ${
        enabled ? "" : "disabledSectionCard"
      }`}
    >
      <button
        type="button"
        className="accordionHeader"
        onClick={() => onOpen(section)}
      >
        <span className="accordionStep">{stepNumber}</span>

        <span className="accordionTitleBlock">
          <strong>{title}</strong>
          {subtitle ? <small>{subtitle}</small> : null}
        </span>

        <span className="accordionMeta">
          {enabled ? `${itemCount} item${itemCount === 1 ? "" : "s"}` : "Hidden"}
        </span>

        <span className={`accordionArrow ${isOpen ? "rotate" : ""}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
      </button>

      {!isOpen ? null : !enabled ? (
        <div className="accordionBody">
          <div className="emptySectionNotice">
            <h3>
              {isExperience
                ? "No experience added"
                : `${title} section is hidden`}
            </h3>

            <p>
              {isExperience
                ? "Freshers can keep this section hidden. Your projects will show your practical work."
                : "This section is hidden from preview and will not be saved until you add it back."}
            </p>
          </div>

          <button
            type="button"
            className="addBtn"
            onClick={() => onToggleSection(section, true)}
          >
            + Add {title} Section
          </button>
        </div>
      ) : (
        <div className="accordionBody">
          <div className="sectionHeader compact">
            <div>
              <h2>{title}</h2>
              {subtitle ? <p className="sectionSubText">{subtitle}</p> : null}
            </div>

            <div className="sectionHeaderActions">
              <button type="button" className="addBtn" onClick={() => onAdd(section)}>
                + Add
              </button>

              <button type="button" className="clearSectionBtn" onClick={() => onClear(section)}>
                Clear
              </button>

              <button
                type="button"
                className="removeSectionBtn"
                onClick={() => onToggleSection(section, false)}
              >
                {isExperience ? "No Experience / Hide" : "Hide"}
              </button>
            </div>
          </div>

          {items.length ? (
            items.map((item, index) => (
              <div
                className={`repeatCard ${isExperience ? "experienceRepeatCard" : ""}`}
                key={`${section}-${index}`}
              >
                <div className="repeatCardTop">
                  <div>
                    <span className="repeatCardTitle">
                      {title} {index + 1}
                    </span>

                    {isExperience ? (
                      <small className="repeatCardHint">
                        Internship, training, workshop, freelance, or academic project experience.
                      </small>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    className="deleteItemBtn"
                    onClick={() => onRemove(section, index)}
                    title={`Delete ${title} ${index + 1}`}
                  >
                    Delete
                  </button>
                </div>

                <div className="resumeFormGrid two">
                  {fields.map((fieldObj) => {
                    const {
                      name,
                      label,
                      type = "text",
                      placeholder = "",
                      options = [],
                    } = fieldObj;

                    const isOtherSelected = item[name] === "Other";

                    return (
                      <label key={name}>
                        {label}

                        {type === "textarea" ? (
                          <textarea
                            rows="4"
                            value={item[name] || ""}
                            onChange={(e) =>
                              onChange(section, index, name, e.target.value)
                            }
                            placeholder={placeholder || label}
                          />
                        ) : type === "select" ? (
                          <>
                            <select
                              className="darkSelect"
                              value={item[name] || ""}
                              onChange={(e) =>
                                onDropdownChange(section, index, name, e.target.value)
                              }
                            >
                              <option value="">Select {label}</option>

                              {options.map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>

                            {isOtherSelected ? (
                              <input
                                className="otherInput"
                                value={item[`${name}_custom`] || ""}
                                onChange={(e) =>
                                  onChange(
                                    section,
                                    index,
                                    `${name}_custom`,
                                    e.target.value
                                  )
                                }
                                placeholder={`Enter custom ${label.toLowerCase()}`}
                              />
                            ) : null}
                          </>
                        ) : (
                          <input
                            value={item[name] || ""}
                            onChange={(e) =>
                              onChange(section, index, name, e.target.value)
                            }
                            placeholder={placeholder || label}
                          />
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            <div className="repeatCard emptyRepeatCard">
              <p className="previewPlaceholder">
                No {title.toLowerCase()} added yet.
              </p>

              <button type="button" className="addBtn" onClick={() => onAdd(section)}>
                + Add {title}
              </button>
            </div>
          )}
        </div>
      )}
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
    if (!groups[type]) groups[type] = [];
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
                  <SafeLink href={normalizeUrl(project.github_url)} label="GitHub" />
                  <SafeLink href={normalizeUrl(project.live_url)} label="Live Demo" />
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

function ResumePreview({
  template,
  form,
  sectionVisibility,
  filledEducation,
  filledSkills,
  filledProjects,
  filledExperience,
  filledCertifications,
  filledAchievements,
}) {
  const contactLine = [form.email, form.phone].filter(Boolean).join(" • ");

  if (template === "ats") {
    return (
      <div className="resumeTemplate atsTemplate">
        <div className="atsHeader">
          <h1>{form.full_name || "Your Name"}</h1>
          <div className="atsContact">
            {[contactLine, form.linkedin_url, form.github_url, form.portfolio_url]
              .filter(Boolean)
              .join(" | ")}
          </div>
        </div>

        {hasText(form.objective) ? (
          <section className="atsSection">
            <h2>Professional Summary</h2>
            <p>{form.objective}</p>
          </section>
        ) : null}

        <ResumeContentSections
          variant="ats"
          sectionVisibility={sectionVisibility}
          filledEducation={filledEducation}
          filledSkills={filledSkills}
          filledProjects={filledProjects}
          filledExperience={filledExperience}
          filledCertifications={filledCertifications}
          filledAchievements={filledAchievements}
        />
      </div>
    );
  }

  if (template === "minimal") {
    return (
      <div className="resumeTemplate minimalTemplate">
        <div className="minimalHeader">
          <h1>{form.full_name || "Your Name"}</h1>
          <p className="minimalContactLine">
            {contactLine || "your@email.com • +91 xxxxxxxxxx"}
          </p>

          <div className="minimalLinks">
            <SafeLink href={normalizeUrl(form.linkedin_url)} label="LinkedIn" />
            <SafeLink href={normalizeUrl(form.github_url)} label="GitHub" />
            <SafeLink href={normalizeUrl(form.portfolio_url)} label="Portfolio" />
          </div>
        </div>

        <div className="minimalBody">
          {hasText(form.objective) ? (
            <section className="minimalSection">
              <h2>Professional Summary</h2>
              <p>{form.objective}</p>
            </section>
          ) : null}

          <ResumeContentSections
            variant="modern"
            sectionVisibility={sectionVisibility}
            filledEducation={filledEducation}
            filledSkills={filledSkills}
            filledProjects={filledProjects}
            filledExperience={filledExperience}
            filledCertifications={filledCertifications}
            filledAchievements={filledAchievements}
          />
        </div>
      </div>
    );
  }

  if (template === "sidebar") {
    return (
      <div className="resumeTemplate sidebarTemplate">
        <aside className="sidebarResumeSide">
          <h1>{form.full_name || "Your Name"}</h1>
          <p>{form.email || "your@email.com"}</p>
          <p>{form.phone || "+91 xxxxxxxxxx"}</p>

          <SafeLink href={normalizeUrl(form.linkedin_url)} label="LinkedIn" />
          <SafeLink href={normalizeUrl(form.github_url)} label="GitHub" />
          <SafeLink href={normalizeUrl(form.portfolio_url)} label="Portfolio" />

          {sectionVisibility.skills && filledSkills.length ? (
            <>
              <h2>Skills</h2>
              <div className="sidebarSkills">
                {filledSkills.map((item, index) => (
                  <span key={index}>{item.skill_name}</span>
                ))}
              </div>
            </>
          ) : null}

          {sectionVisibility.education && filledEducation.length ? (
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
          {hasText(form.objective) ? (
            <section className="resumeSection">
              <h2>Profile</h2>
              <p>{form.objective}</p>
            </section>
          ) : null}

          <ResumeContentSections
            variant="modern"
            sectionVisibility={{
              ...sectionVisibility,
              skills: false,
              education: false,
            }}
            filledEducation={filledEducation}
            filledSkills={filledSkills}
            filledProjects={filledProjects}
            filledExperience={filledExperience}
            filledCertifications={filledCertifications}
            filledAchievements={filledAchievements}
          />
        </main>
      </div>
    );
  }

  if (template === "executive") {
    return (
      <div className="resumeTemplate executiveTemplate">
        <div className="executiveHeader">
          <h1>{form.full_name || "Your Name"}</h1>
          {hasText(form.objective) ? <p>{form.objective}</p> : null}

          <div className="executiveContact">
            <span>{form.email || "your@email.com"}</span>
            <span>{form.phone || "+91 xxxxxxxxxx"}</span>
            <SafeLink href={normalizeUrl(form.linkedin_url)} label="LinkedIn" />
            <SafeLink href={normalizeUrl(form.github_url)} label="GitHub" />
            <SafeLink href={normalizeUrl(form.portfolio_url)} label="Portfolio" />
          </div>
        </div>

        <div className="executiveGrid">
          <div>
            <ResumeContentSections
              variant="executive"
              sectionVisibility={{
                ...sectionVisibility,
                skills: false,
                education: false,
                certifications: false,
                achievements: false,
              }}
              filledEducation={filledEducation}
              filledSkills={filledSkills}
              filledProjects={filledProjects}
              filledExperience={filledExperience}
              filledCertifications={filledCertifications}
              filledAchievements={filledAchievements}
            />
          </div>

          <div>
            <ResumeContentSections
              variant="executive"
              sectionVisibility={{
                education: sectionVisibility.education,
                skills: sectionVisibility.skills,
                projects: false,
                experience: false,
                certifications: sectionVisibility.certifications,
                achievements: sectionVisibility.achievements,
              }}
              filledEducation={filledEducation}
              filledSkills={filledSkills}
              filledProjects={filledProjects}
              filledExperience={filledExperience}
              filledCertifications={filledCertifications}
              filledAchievements={filledAchievements}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="resumeTemplate modernTemplate">
      <div className="modernHeroHeader">
        <div className="modernNameWrap">
          <span className="modernBadge">Portfolio Resume</span>
          <h1>{form.full_name || "Your Name"}</h1>
          <p className="modernSummary">
            {form.objective ||
              "A motivated candidate with strong technical skills, project experience, and problem-solving ability seeking growth opportunities."}
          </p>
        </div>

        <div className="modernSideCard">
          <h3>Contact</h3>
          <p>{form.email || "your@email.com"}</p>
          <p>{form.phone || "+91 xxxxxxxxxx"}</p>
          <SafeLink href={normalizeUrl(form.linkedin_url)} label="LinkedIn Profile" />
          <SafeLink href={normalizeUrl(form.github_url)} label="GitHub Profile" />
          <SafeLink href={normalizeUrl(form.portfolio_url)} label="Portfolio" />
        </div>
      </div>

      <div className="modernMainGrid">
        <div className="modernPrimary">
          <ResumeContentSections
            variant="modern"
            sectionVisibility={{
              ...sectionVisibility,
              skills: false,
              education: false,
              certifications: false,
              achievements: false,
            }}
            filledEducation={filledEducation}
            filledSkills={filledSkills}
            filledProjects={filledProjects}
            filledExperience={filledExperience}
            filledCertifications={filledCertifications}
            filledAchievements={filledAchievements}
          />
        </div>

        <div className="modernSecondary">
          <ResumeContentSections
            variant="modern"
            sectionVisibility={{
              education: sectionVisibility.education,
              skills: sectionVisibility.skills,
              projects: false,
              experience: false,
              certifications: sectionVisibility.certifications,
              achievements: sectionVisibility.achievements,
            }}
            filledEducation={filledEducation}
            filledSkills={filledSkills}
            filledProjects={filledProjects}
            filledExperience={filledExperience}
            filledCertifications={filledCertifications}
            filledAchievements={filledAchievements}
          />
        </div>
      </div>
    </div>
  );
}

export default function ResumeBuilder() {
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    linkedin_url: "",
    github_url: "",
    portfolio_url: "",
    objective: "",
    education: [{ ...emptyEducation }],
    skills: [{ ...emptySkill }],
    projects: [{ ...emptyProject }],
    experience: [],
    certifications: [],
    achievements: [],
  });

  const [sectionVisibility, setSectionVisibility] = useState(defaultSectionVisibility);
  const [template, setTemplate] = useState("modern");
  const [templates, setTemplates] = useState([]);
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [message, setMessage] = useState("");
  const [latestScore, setLatestScore] = useState(null);
  const [activeBuilderSection, setActiveBuilderSection] = useState("finalize");

  const availableTemplates = useMemo(() => {
    const normalized = (templates?.length ? templates : fallbackTemplates).filter(
      (item) => item?.template_key
    );

    const keys = new Set();
    const merged = [];

    [...normalized, ...fallbackTemplates].forEach((item) => {
      if (!keys.has(item.template_key)) {
        keys.add(item.template_key);
        merged.push(item);
      }
    });

    return merged;
  }, [templates]);

  const activeTemplateName =
    availableTemplates.find((item) => item.template_key === template)?.template_name ||
    "Modern Luxe";

  const handleOpenBuilderSection = (section) => {
    setActiveBuilderSection((prev) => (prev === section ? "" : section));
  };

  const loadResume = async () => {
    try {
      const [resumeRes, templateRes, scoreRes] = await Promise.all([
        getMyResume(),
        getResumeTemplates().catch(() => null),
        getMyResumeScore().catch(() => null),
      ]);

      const data = resumeRes?.data;

      setTemplates(templateRes?.data || []);
      setLatestScore(scoreRes?.data || null);

      if (!data) return;

      const loadedEducation = data.education?.length ? data.education : [{ ...emptyEducation }];
      const loadedSkills = data.skills?.length ? data.skills : [{ ...emptySkill }];
      const loadedProjects = data.projects?.length ? data.projects : [{ ...emptyProject }];
      const loadedExperience = data.experience?.length ? data.experience : [];
      const loadedCertifications = data.certifications?.length ? data.certifications : [];
      const loadedAchievements = data.achievements?.length ? data.achievements : [];

      setTemplate(data.selected_template || "modern");

      setSectionVisibility({
        education: true,
        skills: true,
        projects: true,
        experience: loadedExperience.length > 0,
        certifications: loadedCertifications.length > 0,
        achievements: loadedAchievements.length > 0,
      });

      setForm({
        full_name: data.full_name || "",
        email: data.email || "",
        phone: data.phone || "",
        linkedin_url: data.linkedin_url || "",
        github_url: data.github_url || "",
        portfolio_url: data.portfolio_url || "",
        objective: data.objective || "",
        education: loadedEducation,
        skills: loadedSkills,
        projects: loadedProjects,
        experience: loadedExperience,
        certifications: loadedCertifications,
        achievements: loadedAchievements,
      });
    } catch (error) {
      console.error("Failed to load resume:", error);
      setMessage("Failed to load resume data");
    }
  };

  useEffect(() => {
    loadResume();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTopChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleArrayChange = (section, index, field, value) => {
    setForm((prev) => {
      const updated = [...(prev[section] || [])];
      updated[index] = {
        ...updated[index],
        [field]: value,
      };

      return {
        ...prev,
        [section]: updated,
      };
    });
  };

  const handleDropdownChange = (section, index, field, value) => {
    setForm((prev) => {
      const updated = [...(prev[section] || [])];

      updated[index] = {
        ...updated[index],
        [field]: value,
        [`${field}_custom`]:
          value === "Other" ? updated[index]?.[`${field}_custom`] || "" : "",
      };

      return {
        ...prev,
        [section]: updated,
      };
    });
  };

  const handleToggleSection = (section, enabled) => {
    setSectionVisibility((prev) => ({
      ...prev,
      [section]: enabled,
    }));

    if (enabled) {
      setActiveBuilderSection(section);

      setForm((prev) => ({
        ...prev,
        [section]: prev[section]?.length
          ? prev[section]
          : [{ ...blankMap[section] }],
      }));
    } else {
      setActiveBuilderSection((prev) => (prev === section ? "" : prev));

      setForm((prev) => ({
        ...prev,
        [section]: [],
      }));
    }
  };

  const handleAdd = (section) => {
    setSectionVisibility((prev) => ({
      ...prev,
      [section]: true,
    }));

    setForm((prev) => ({
      ...prev,
      [section]: [...(prev[section] || []), { ...blankMap[section] }],
    }));

    setActiveBuilderSection(section);
  };

  const handleRemove = (section, index) => {
    setForm((prev) => {
      const updated = (prev[section] || []).filter((_, itemIndex) => itemIndex !== index);

      return {
        ...prev,
        [section]: updated,
      };
    });
  };

  const handleClear = (section) => {
    setForm((prev) => ({
      ...prev,
      [section]: sectionVisibility[section] ? [{ ...blankMap[section] }] : [],
    }));
  };

  const filledEducation = useMemo(
    () =>
      sectionVisibility.education
        ? form.education.filter((item) => String(item.institution_name || "").trim())
        : [],
    [form.education, sectionVisibility.education]
  );

  const filledSkills = useMemo(
    () =>
      sectionVisibility.skills
        ? form.skills.filter((item) => String(item.skill_name || "").trim())
        : [],
    [form.skills, sectionVisibility.skills]
  );

  const filledProjects = useMemo(
    () =>
      sectionVisibility.projects
        ? form.projects.filter((item) => String(item.title || "").trim())
        : [],
    [form.projects, sectionVisibility.projects]
  );

  const filledExperience = useMemo(
    () =>
      sectionVisibility.experience
        ? form.experience.filter((item) =>
            Object.values(item || {}).some((value) => String(value || "").trim())
          )
        : [],
    [form.experience, sectionVisibility.experience]
  );

  const filledCertifications = useMemo(
    () =>
      sectionVisibility.certifications
        ? form.certifications.filter((item) => String(item.title || "").trim())
        : [],
    [form.certifications, sectionVisibility.certifications]
  );

  const filledAchievements = useMemo(
    () =>
      sectionVisibility.achievements
        ? form.achievements.filter((item) =>
            String(item.achievement_text || "").trim()
          )
        : [],
    [form.achievements, sectionVisibility.achievements]
  );

  const previewScore = useMemo(() => {
    let score = 0;

    if (form.full_name.trim()) score += 5;
    if (form.email.trim()) score += 5;
    if (form.phone.trim()) score += 5;
    if (form.linkedin_url.trim()) score += 5;
    if (form.github_url.trim()) score += 5;
    if (form.objective.trim().length >= 50) score += 10;

    if (filledEducation.length > 0) score += 10;
    if (filledSkills.length >= 8) score += 15;
    else if (filledSkills.length >= 5) score += 10;
    else if (filledSkills.length > 0) score += 5;

    if (filledProjects.length >= 2) score += 15;
    else if (filledProjects.length === 1) score += 10;

    if (filledExperience.length > 0) score += 8;
    else if (filledProjects.length > 0) score += 4;

    if (filledCertifications.length > 0) score += 6;
    if (filledAchievements.length > 0) score += 6;

    return Math.min(score, 100);
  }, [
    form.full_name,
    form.email,
    form.phone,
    form.linkedin_url,
    form.github_url,
    form.objective,
    filledEducation.length,
    filledSkills.length,
    filledProjects.length,
    filledExperience.length,
    filledCertifications.length,
    filledAchievements.length,
  ]);

  const finalAtsScore = useMemo(() => {
    if (latestScore?.ats_score !== undefined && latestScore?.ats_score !== null) {
      return Math.round(Number(latestScore.ats_score));
    }

    return previewScore;
  }, [latestScore, previewScore]);

  const finalAtsStatus = useMemo(() => {
    if (finalAtsScore >= 85) return "Excellent";
    if (finalAtsScore >= 70) return "Strong";
    if (finalAtsScore >= 55) return "Good";
    if (finalAtsScore >= 40) return "Basic";
    return "Improve";
  }, [finalAtsScore]);

  const atsTips = useMemo(() => {
    const tips = [];

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      tips.push("Use a valid professional email address.");
    }

    if (form.phone.trim() && !/^(?:\+91[\s-]?)?[6-9]\d{9}$/.test(form.phone.trim())) {
      tips.push("Use a valid Indian phone number format.");
    }

    if (form.objective.trim().length < 50) {
      tips.push("Add a stronger professional summary with target role, skills, and career goal.");
    }

    if (sectionVisibility.skills && filledSkills.length < 8) {
      tips.push("Add at least 8 relevant technical skills for better ATS matching.");
    }

    if (sectionVisibility.projects && filledProjects.length < 2) {
      tips.push("Add at least 2 strong projects with features, impact, and tech stack.");
    }

    if (!form.github_url.trim()) {
      tips.push("Add GitHub link to show coding proof.");
    }

    if (!form.linkedin_url.trim()) {
      tips.push("Add LinkedIn profile for professional visibility.");
    }

    if (sectionVisibility.certifications && filledCertifications.length === 0) {
      tips.push("Add certifications or courses to strengthen your profile.");
    }

    return tips;
  }, [
    form.email,
    form.phone,
    form.objective,
    form.github_url,
    form.linkedin_url,
    sectionVisibility.skills,
    sectionVisibility.projects,
    sectionVisibility.certifications,
    filledSkills.length,
    filledProjects.length,
    filledCertifications.length,
  ]);

  const normalizeDropdownValue = (item, field) => {
    if (item?.[field] === "Other") {
      return item?.[`${field}_custom`] || "Other";
    }

    return item?.[field] || "";
  };

  const buildPayload = () => ({
    selected_template: template,
    full_name: form.full_name.trim(),
    email: form.email.trim(),
    phone: form.phone.trim(),
    linkedin_url: normalizeUrl(form.linkedin_url),
    github_url: normalizeUrl(form.github_url),
    portfolio_url: normalizeUrl(form.portfolio_url),
    objective: form.objective.trim(),

    education: sectionVisibility.education
      ? filledEducation.map((item) => ({
          ...item,
          degree: normalizeDropdownValue(item, "degree"),
          specialization: normalizeDropdownValue(item, "specialization"),
        }))
      : [],

    skills: sectionVisibility.skills
      ? filledSkills.map((item) => ({
          ...item,
          skill_type: normalizeDropdownValue(item, "skill_type"),
        }))
      : [],

    projects: sectionVisibility.projects
      ? filledProjects.map((item) => ({
          ...item,
          project_type: normalizeDropdownValue(item, "project_type"),
          github_url: normalizeUrl(item.github_url),
          live_url: normalizeUrl(item.live_url),
        }))
      : [],

    experience: sectionVisibility.experience
      ? filledExperience.map((item) => ({
          ...item,
          experience_type: normalizeDropdownValue(item, "experience_type"),
        }))
      : [],

    certifications: sectionVisibility.certifications
      ? filledCertifications.map((item) => ({
          ...item,
          provider: normalizeDropdownValue(item, "provider"),
        }))
      : [],

    achievements: sectionVisibility.achievements ? filledAchievements : [],
  });

  const refreshLatestScore = async () => {
    try {
      const scoreRes = await getMyResumeScore();
      setLatestScore(scoreRes?.data || null);
    } catch (error) {
      console.error("Failed to refresh score:", error);
    }
  };

  const validateBeforeSave = (payload) => {
    if (!payload.full_name || !payload.email) {
      return "Full name and email are required.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      return "Please enter a valid email address.";
    }

    if (payload.phone && !/^(?:\+91[\s-]?)?[6-9]\d{9}$/.test(payload.phone)) {
      return "Please enter a valid Indian phone number.";
    }

    return "";
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage("");

      const payload = buildPayload();
      const validationError = validateBeforeSave(payload);

      if (validationError) {
        setMessage(validationError);
        return;
      }

      const res = await saveMyResume(payload);

      if (res?.data?.score) {
        setLatestScore(res.data.score);
      } else if (res?.data?.ats_score !== undefined) {
        setLatestScore(res.data);
      } else {
        await refreshLatestScore();
      }

      setMessage(res?.message || "Resume saved successfully");
      window.location.href = "/student/resume-score";
    } catch (error) {
      console.error(error);
      setMessage(error?.response?.data?.message || "Failed to save resume");
    } finally {
      setSaving(false);
    }
  };

  const handleAnalyze = async () => {
    try {
      setAnalyzing(true);
      setMessage("");

      const payload = buildPayload();
      const validationError = validateBeforeSave(payload);

      if (validationError) {
        setMessage(validationError);
        return;
      }

      const saveRes = await saveMyResume(payload);

      if (saveRes?.data?.score) {
        setLatestScore(saveRes.data.score);
      }

      const analyzeRes = await analyzeMyResume();

      if (analyzeRes?.data?.score) {
        setLatestScore(analyzeRes.data.score);
      } else if (analyzeRes?.data?.ats_score !== undefined) {
        setLatestScore(analyzeRes.data);
      }

      setMessage(analyzeRes?.message || "Resume analyzed and score updated successfully");
      window.location.href = "/student/resume-score";
    } catch (error) {
      console.error(error);
      setMessage(error?.response?.data?.message || "Failed to analyze resume");
    } finally {
      setAnalyzing(false);
    }
  };

  const applyUploadedResumeToForm = (resumeData) => {
    if (!resumeData) return;

    const nextTemplate =
      resumeData.selected_template || form.selected_template || template || "modern";

    const nextEducation = Array.isArray(resumeData.education)
      ? resumeData.education
      : [];

    const nextSkills = Array.isArray(resumeData.skills)
      ? resumeData.skills
      : [];

    const nextProjects = Array.isArray(resumeData.projects)
      ? resumeData.projects
      : [];

    const nextExperience = Array.isArray(resumeData.experience)
      ? resumeData.experience
      : [];

    const nextCertifications = Array.isArray(resumeData.certifications)
      ? resumeData.certifications
      : [];

    const nextAchievements = Array.isArray(resumeData.achievements)
      ? resumeData.achievements
      : [];

    setTemplate(nextTemplate);

    setForm((prev) => ({
      ...prev,
      full_name: resumeData.full_name || "",
      email: resumeData.email || "",
      phone: resumeData.phone || "",
      linkedin_url: resumeData.linkedin_url || "",
      github_url: resumeData.github_url || "",
      portfolio_url: resumeData.portfolio_url || "",
      objective: resumeData.objective || "",
      education: nextEducation.length ? nextEducation : [{ ...emptyEducation }],
      skills: nextSkills.length ? nextSkills : [{ ...emptySkill }],
      projects: nextProjects.length ? nextProjects : [{ ...emptyProject }],
      experience: nextExperience,
      certifications: nextCertifications,
      achievements: nextAchievements,
    }));

    setSectionVisibility({
      education: nextEducation.length > 0,
      skills: nextSkills.length > 0,
      projects: nextProjects.length > 0,
      experience: nextExperience.length > 0,
      certifications: nextCertifications.length > 0,
      achievements: nextAchievements.length > 0,
    });
  };

  const handleUploadResume = async (e) => {
    try {
      const file = e.target.files?.[0];
      if (!file) return;

      const allowed = [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/msword",
      ];

      if (!allowed.includes(file.type)) {
        setMessage("Please upload only PDF, DOC, or DOCX resume");
        return;
      }

      setUploading(true);
      setMessage("");

      const formData = new FormData();
      formData.append("resume", file);

      const res = await uploadAndAnalyzeResume(formData);

      const uploadedResume = res?.data?.parsed_resume || res?.data?.resume;

      if (uploadedResume) {
        applyUploadedResumeToForm(uploadedResume);
      }

      if (res?.data?.score) {
        setLatestScore(res.data.score);
      } else if (res?.data?.ats_score !== undefined) {
        setLatestScore(res.data);
      } else {
        await refreshLatestScore();
      }

      setMessage(
        res?.message ||
          "Resume uploaded successfully. Template auto-filled. Click Save Resume to open resume score."
      );
    } catch (error) {
      console.error(error);
      setMessage(error?.response?.data?.message || "Failed to upload and analyze resume");
    } finally {
      setUploading(false);
      if (e.target) e.target.value = "";
    }
  };

  const handleDownloadPDF = async () => {
    try {
      setDownloading(true);
      setMessage("");

      const element = document.getElementById("resume-preview");

      if (!element) {
        setMessage("Resume preview not found");
        return;
      }

      const filename = `${(form.full_name || "resume")
        .trim()
        .replace(/\s+/g, "_")
        .toLowerCase()}_${template}.pdf`;

      await html2pdf()
        .set({
          margin: 6,
          filename,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            scrollY: 0,
          },
          jsPDF: {
            unit: "mm",
            format: "a4",
            orientation: "portrait",
          },
          pagebreak: { mode: ["css", "legacy"] },
        })
        .from(element)
        .save();

      setMessage("Resume PDF downloaded successfully");
    } catch (error) {
      console.error(error);
      setMessage("Failed to download PDF");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="resumeBuilderPage">
      <div className="premiumHero">
        <div className="heroContent">
          <p className="heroEyebrow">Resume Studio</p>
          <h1>Create a recruiter-ready resume with premium templates</h1>
          <p className="heroText">
            Build, preview, save, analyze, upload, and export your resume in a clean
            placement-ready format.
          </p>
        </div>
      </div>

      {message ? <div className="resumeMessage">{message}</div> : null}

      <div className="resumeTopStats">
        <div className="glass panel smallPanel">
          <span className="miniLabel">Live ATS Prediction</span>
          <strong className="miniValue">{finalAtsScore}/100</strong>
        </div>

        <div className="glass panel smallPanel">
          <span className="miniLabel">Selected Template</span>
          <strong className="miniValue">{activeTemplateName}</strong>
        </div>

        <div className="glass panel smallPanel quickActionPanel">
          <span className="miniLabel">Quick Actions</span>

          <div className="topActionButtons resumeActionButtons">
            <button
              type="button"
              className="primaryBtn"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Resume"}
            </button>

            <button
              type="button"
              className="secondaryBtn"
              onClick={handleAnalyze}
              disabled={analyzing}
            >
              {analyzing ? "Analyzing..." : "Analyze ATS Score"}
            </button>

            <button
              type="button"
              className="secondaryBtn"
              onClick={handleDownloadPDF}
              disabled={downloading}
            >
              {downloading ? "Preparing..." : "Print / Save PDF"}
            </button>

            <label className="secondaryBtn uploadBtn">
              {uploading ? "Uploading..." : "Upload Resume"}
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleUploadResume}
                hidden
              />
            </label>
          </div>
        </div>

        <div className="glass panel smallPanel">
          <span className="miniLabel">ATS Status</span>
          <strong className="miniValue">{finalAtsStatus}</strong>
        </div>
      </div>

      <div className="resumeBuilderWorkspace">
        <div className="resumeInputColumn">
          

          <div className="glass panel accordionSection">
            <button
              type="button"
              className="accordionHeader"
              onClick={() => handleOpenBuilderSection("finalize")}
            >
              <span className="accordionStep">1</span>

              <span className="accordionTitleBlock">
                <strong>Choose Resume Template</strong>
                <small>Select a template first, then save, analyze, upload, or download.</small>
              </span>

              <span className="accordionMeta">{activeTemplateName}</span>

              <span
                className={`accordionArrow ${
                  activeBuilderSection === "finalize" ? "rotate" : ""
                }`}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </span>
            </button>

            {activeBuilderSection === "finalize" ? (
              <div className="accordionBody">
                <div className="finalizeIntroCard">
                  <span>Step 1</span>
                  <h2>Choose Resume Template</h2>
                  <p>
                    Start by selecting a template. Your preview will update instantly on the right side.
                  </p>
                </div>

                <div className="templateCardGrid compact">
                  {availableTemplates.map((item) => (
                    <button
                      type="button"
                      key={item.template_key}
                      className={
                        template === item.template_key ? "templateCard active" : "templateCard"
                      }
                      onClick={() => setTemplate(item.template_key)}
                    >
                      <strong>
                        {item.template_name}
                        {item.is_ats_friendly ? " • ATS" : ""}
                      </strong>
                      <span>{item.description || item.template_category || "Resume template"}</span>
                    </button>
                  ))}
                </div>

                

                
              </div>
            ) : null}
          </div>

          <div className="glass panel accordionSection">
            <button
              type="button"
              className="accordionHeader"
              onClick={() => handleOpenBuilderSection("personal")}
            >
              <span className="accordionStep">2</span>

              <span className="accordionTitleBlock">
                <strong>Personal & Professional Details</strong>
                <small>Add contact details and career summary.</small>
              </span>

              <span className="accordionMeta">
                {form.full_name || form.email ? "Started" : "Required"}
              </span>

              <span
                className={`accordionArrow ${
                  activeBuilderSection === "personal" ? "rotate" : ""
                }`}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </span>
            </button>

            {activeBuilderSection === "personal" ? (
              <div className="accordionBody">
                <div className="resumeFormGrid two">
                  <label>
                    Full Name
                    <input
                      name="full_name"
                      value={form.full_name}
                      onChange={handleTopChange}
                      placeholder="Enter your full name"
                    />
                  </label>

                  <label>
                    Email Address
                    <input
                      name="email"
                      value={form.email}
                      onChange={handleTopChange}
                      placeholder="Enter your email"
                    />
                  </label>

                  <label>
                    Phone Number
                    <input
                      name="phone"
                      value={form.phone}
                      onChange={handleTopChange}
                      placeholder="Enter your phone number"
                    />
                  </label>

                  <label>
                    LinkedIn Profile URL
                    <input
                      name="linkedin_url"
                      value={form.linkedin_url}
                      onChange={handleTopChange}
                      placeholder="Enter LinkedIn URL"
                    />
                  </label>

                  <label>
                    GitHub Profile URL
                    <input
                      name="github_url"
                      value={form.github_url}
                      onChange={handleTopChange}
                      placeholder="Enter GitHub URL"
                    />
                  </label>

                  <label>
                    Portfolio / Personal Website URL
                    <input
                      name="portfolio_url"
                      value={form.portfolio_url}
                      onChange={handleTopChange}
                      placeholder="Enter portfolio URL"
                    />
                  </label>
                </div>

                <label className="fullWidthLabel">
                  Professional Summary / Career Objective
                  <textarea
                    name="objective"
                    rows="5"
                    value={form.objective}
                    onChange={handleTopChange}
                    placeholder="Write a strong summary with your target role, technical skills, project experience, and career goal."
                  />
                </label>
              </div>
            ) : null}
          </div>

          <SectionEditor
            title="Education"
            subtitle="Add your academic details."
            section="education"
            stepNumber={3}
            isOpen={activeBuilderSection === "education"}
            onOpen={handleOpenBuilderSection}
            enabled={sectionVisibility.education}
            items={form.education}
            fields={[
              {
                name: "institution_name",
                label: "Institution Name",
                placeholder: "College / University",
              },
              {
                name: "degree",
                label: "Degree",
                type: "select",
                options: DROPDOWN_OPTIONS.degree,
              },
              {
                name: "specialization",
                label: "Specialization",
                type: "select",
                options: DROPDOWN_OPTIONS.specialization,
              },
              {
                name: "start_year",
                label: "Start Year",
                placeholder: "2023",
              },
              {
                name: "end_year",
                label: "End Year",
                placeholder: "2026",
              },
              {
                name: "cgpa_percentage",
                label: "CGPA / Percentage",
                placeholder: "8.5 CGPA / 85%",
              },
            ]}
            onChange={handleArrayChange}
            onDropdownChange={handleDropdownChange}
            onAdd={handleAdd}
            onRemove={handleRemove}
            onClear={handleClear}
            onToggleSection={handleToggleSection}
          />

          <SectionEditor
            title="Experience"
            subtitle="Optional for freshers. Add internship, training, workshop, freelance, or work experience if available."
            section="experience"
            stepNumber={4}
            isOpen={activeBuilderSection === "experience"}
            onOpen={handleOpenBuilderSection}
            enabled={sectionVisibility.experience}
            items={form.experience}
            fields={[
              {
                name: "experience_type",
                label: "Experience Type",
                type: "select",
                options: DROPDOWN_OPTIONS.experience_type,
              },
              {
                name: "company_name",
                label: "Company / Organization",
                placeholder: "Company / Organization name",
              },
              {
                name: "role",
                label: "Role",
                placeholder: "Frontend Intern / Trainee / Workshop Participant",
              },
              {
                name: "start_date",
                label: "Start Date",
                placeholder: "Jan 2026",
              },
              {
                name: "end_date",
                label: "End Date",
                placeholder: "Mar 2026",
              },
              {
                name: "description",
                label: "Description",
                type: "textarea",
                placeholder:
                  "Example: Worked on React components, API integration, testing, documentation, or project implementation.",
              },
            ]}
            onChange={handleArrayChange}
            onDropdownChange={handleDropdownChange}
            onAdd={handleAdd}
            onRemove={handleRemove}
            onClear={handleClear}
            onToggleSection={handleToggleSection}
          />

          <SectionEditor
            title="Skills"
            subtitle="Add technical and soft skills."
            section="skills"
            stepNumber={5}
            isOpen={activeBuilderSection === "skills"}
            onOpen={handleOpenBuilderSection}
            enabled={sectionVisibility.skills}
            items={form.skills}
            fields={[
              {
                name: "skill_name",
                label: "Skill Name",
                placeholder: "React / Java / SQL",
              },
              {
                name: "skill_type",
                label: "Skill Type",
                type: "select",
                options: DROPDOWN_OPTIONS.skill_type,
              },
            ]}
            onChange={handleArrayChange}
            onDropdownChange={handleDropdownChange}
            onAdd={handleAdd}
            onRemove={handleRemove}
            onClear={handleClear}
            onToggleSection={handleToggleSection}
          />

          <SectionEditor
            title="Projects"
            subtitle="Add project title, stack, and impact."
            section="projects"
            stepNumber={6}
            isOpen={activeBuilderSection === "projects"}
            onOpen={handleOpenBuilderSection}
            enabled={sectionVisibility.projects}
            items={form.projects}
            fields={[
              {
                name: "project_type",
                label: "Project Type",
                type: "select",
                options: DROPDOWN_OPTIONS.project_type,
              },
              {
                name: "title",
                label: "Project Title",
                placeholder: "AI-Based Phishing URL Detection",
              },
              {
                name: "tech_stack",
                label: "Tech Stack",
                placeholder: "Python, ML, Flask, MySQL",
              },
              {
                name: "github_url",
                label: "GitHub URL",
                placeholder: "https://github.com/...",
              },
              {
                name: "live_url",
                label: "Live URL",
                placeholder: "https://...",
              },
              {
                name: "description",
                label: "Description",
                type: "textarea",
                placeholder:
                  "Developed..., implemented..., improved..., achieved...",
              },
            ]}
            onChange={handleArrayChange}
            onDropdownChange={handleDropdownChange}
            onAdd={handleAdd}
            onRemove={handleRemove}
            onClear={handleClear}
            onToggleSection={handleToggleSection}
          />

          <SectionEditor
            title="Certifications"
            subtitle="Add courses and certifications."
            section="certifications"
            stepNumber={7}
            isOpen={activeBuilderSection === "certifications"}
            onOpen={handleOpenBuilderSection}
            enabled={sectionVisibility.certifications}
            items={form.certifications}
            fields={[
              {
                name: "title",
                label: "Certification Title",
                placeholder: "Java Full Stack Certification",
              },
              {
                name: "provider",
                label: "Provider",
                type: "select",
                options: DROPDOWN_OPTIONS.provider,
              },
              {
                name: "year",
                label: "Year",
                placeholder: "2026",
              },
            ]}
            onChange={handleArrayChange}
            onDropdownChange={handleDropdownChange}
            onAdd={handleAdd}
            onRemove={handleRemove}
            onClear={handleClear}
            onToggleSection={handleToggleSection}
          />

          <SectionEditor
            title="Achievements"
            subtitle="Add achievements, leadership, or activities."
            section="achievements"
            stepNumber={8}
            isOpen={activeBuilderSection === "achievements"}
            onOpen={handleOpenBuilderSection}
            enabled={sectionVisibility.achievements}
            items={form.achievements}
            fields={[
              {
                name: "achievement_text",
                label: "Achievement",
                type: "textarea",
                placeholder:
                  "Won first prize in coding contest / led college event / completed hackathon",
              },
            ]}
            onChange={handleArrayChange}
            onDropdownChange={handleDropdownChange}
            onAdd={handleAdd}
            onRemove={handleRemove}
            onClear={handleClear}
            onToggleSection={handleToggleSection}
          />
        </div>

        <aside className="resumePreviewSticky">
          <div className="glass panel resumePreviewPanel">
            <div className="previewTopBar">
              <div>
                <h2>Professional Resume Preview</h2>
                <p className="sectionSubText">This preview stays fixed while you edit.</p>
              </div>
              <span className="previewTemplateName">{activeTemplateName}</span>
            </div>

            <div className={`resumePreviewCard template-${template}`} id="resume-preview">
              <ResumePreview
                template={template}
                form={form}
                sectionVisibility={sectionVisibility}
                filledEducation={filledEducation}
                filledSkills={filledSkills}
                filledProjects={filledProjects}
                filledExperience={filledExperience}
                filledCertifications={filledCertifications}
                filledAchievements={filledAchievements}
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}