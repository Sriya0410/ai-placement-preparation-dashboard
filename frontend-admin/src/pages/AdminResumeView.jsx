import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../services/api";
import "../styles/admin-resume.css";
import "../styles/student/resume-builder.css";

function SafeLink({ href, label }) {
  if (!href) return null;

  return (
    <a
      href={href}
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

  const loadResumeDetails = async () => {
    try {
      setLoading(true);
      const res = await API.get(`/resume/admin/${id}`);
      setResume(res.data?.data?.resume || null);
      setScore(res.data?.data?.score || null);
    } catch (error) {
      console.error("Failed to load admin resume details:", error);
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
          <p>The requested student resume could not be found.</p>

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
            portfolio links, and placement readiness.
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
          <span className="miniLabel">ATS Score</span>
          <strong className="miniValue">
            {score?.ats_score !== undefined && score?.ats_score !== null
              ? `${score.ats_score}/100`
              : "--"}
          </strong>
        </div>

        <div className="glass panel smallPanel">
          <span className="miniLabel">Score Label</span>
          <strong className="miniValue">{score?.score_label || "Not Analyzed"}</strong>
        </div>
      </div>

      {score ? (
        <>
          <div className="resumeScoreGrid">
            <div className="glass panel scoreHeroPanel">
              <span className="scoreLabelText">ATS Score</span>
              <div className="resumeMainScore">{score.ats_score}</div>
              <div className="resumeScoreTag">{score.score_label || "Scored"}</div>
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
          <p>This student has saved a resume, but ATS score is not available yet.</p>
        </div>
      )}

      <div className="glass panel">
        <div className="savedResumeHeader">
          <div>
            <h2>Student Resume Preview</h2>
            <p className="savedResumeSubtext">
              Admin can review full resume details, active links, and placement readiness.
            </p>
          </div>
        </div>

        <div className={`savedResumeCard template-${template}`}>
          <div className={`resumeTemplate ${template}Template`}>
            {template === "modern" && (
              <div className="resumeTemplate modernTemplate">
                <div className="modernHeroHeader">
                  <div className="modernNameWrap">
                    <span className="modernBadge">Student Resume</span>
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
                        <p className="previewPlaceholder">No projects added.</p>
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
                          Fresher profile — projects can be considered as practical experience.
                        </p>
                      )}
                    </section>
                  </div>

                  <div className="modernSecondary">
                    <section className="resumeSection">
                      <h2>Skills</h2>
                      <div className="previewSkills modernSkills">
                        {skills.length ? (
                          skills.map((item, index) => (
                            <span key={index}>{item.skill_name}</span>
                          ))
                        ) : (
                          <p className="previewPlaceholder">No skills added.</p>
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
                        <p className="previewPlaceholder">No education details added.</p>
                      )}
                    </section>

                    <section className="resumeSection">
                      <h2>Certifications</h2>
                      {certifications.length ? (
                        <ul className="resumeList">
                          {certifications.map((item, index) => (
                            <li key={index}>
                              {[item.title, item.provider, item.year].filter(Boolean).join(" - ")}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="previewPlaceholder">No certifications added.</p>
                      )}
                    </section>

                    <section className="resumeSection">
                      <h2>Achievements</h2>
                      {achievements.length ? (
                        <ul className="resumeList">
                          {achievements.map((item, index) => (
                            <li key={index}>{item.achievement_text}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="previewPlaceholder">No achievements added.</p>
                      )}
                    </section>
                  </div>
                </div>
              </div>
            )}

            {template === "minimal" && (
              <div className="resumeTemplate minimalTemplate">
                <div className="minimalHeader">
                  <h1>{resume.full_name || "Your Name"}</h1>
                  <p className="minimalContactLine">
                    {[resume.email, resume.phone].filter(Boolean).join(" • ") ||
                      "your@email.com • +91 xxxxxxxxxx"}
                  </p>

                  <div className="minimalLinks">
                    <SafeLink href={resume.linkedin_url} label="LinkedIn" />
                    <SafeLink href={resume.github_url} label="GitHub" />
                    <SafeLink href={resume.portfolio_url} label="Portfolio" />
                  </div>
                </div>

                <div className="minimalBody">
                  <section className="minimalSection">
                    <h2>Profile</h2>
                    <p>
                      {resume.objective ||
                        "A focused and detail-oriented candidate seeking an opportunity to contribute skills and grow in a professional environment."}
                    </p>
                  </section>

                  <section className="minimalSection">
                    <h2>Skills</h2>
                    <p className="minimalInlineText">
                      {skills.length
                        ? skills.map((item) => item.skill_name).join(" • ")
                        : "No skills added"}
                    </p>
                  </section>

                  <section className="minimalSection">
                    <h2>Education</h2>
                    {education.length ? (
                      education.map((edu, index) => (
                        <div key={index} className="minimalItem">
                          <div className="minimalItemTop">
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
                      <p className="previewPlaceholder">No education details added.</p>
                    )}
                  </section>

                  <section className="minimalSection">
                    <h2>Projects</h2>
                    {projects.length ? (
                      projects.map((project, index) => (
                        <div key={index} className="minimalProject">
                          <div className="minimalItemTop">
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
                      <p className="previewPlaceholder">No projects added.</p>
                    )}
                  </section>

                  <section className="minimalSection minimalTwoCols">
                    <div>
                      <h2>Experience</h2>
                      {experience.length ? (
                        experience.map((exp, index) => (
                          <div key={index} className="minimalProject">
                            <div className="minimalItemTop">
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
                          Fresher profile — projects represent practical exposure.
                        </p>
                      )}
                    </div>

                    <div>
                      <h2>Certifications</h2>
                      {certifications.length ? (
                        <ul className="resumeList">
                          {certifications.map((item, index) => (
                            <li key={index}>
                              {[item.title, item.provider, item.year].filter(Boolean).join(" - ")}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="previewPlaceholder">No certifications added.</p>
                      )}

                      <h2 className="miniTopGap">Achievements</h2>
                      {achievements.length ? (
                        <ul className="resumeList">
                          {achievements.map((item, index) => (
                            <li key={index}>{item.achievement_text}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="previewPlaceholder">No achievements added.</p>
                      )}
                    </div>
                  </section>
                </div>
              </div>
            )}

            {template === "executive" && (
              <div className="resumeTemplate executiveTemplate">
                <div className="executiveTop">
                  <div className="executiveNameBlock">
                    <h1>{resume.full_name || "Your Name"}</h1>
                    <p>{resume.objective || "Professional summary goes here..."}</p>
                  </div>

                  <div className="executiveContact">
                    <div>{resume.email || "your@email.com"}</div>
                    <div>{resume.phone || "+91 xxxxxxxxxx"}</div>
                    <SafeLink href={resume.linkedin_url} label="LinkedIn" />
                    <SafeLink href={resume.github_url} label="GitHub" />
                    <SafeLink href={resume.portfolio_url} label="Portfolio" />
                  </div>
                </div>

                <section className="executiveSection">
                  <h2>Core Competencies</h2>
                  <div className="executiveSkillGrid">
                    {skills.length ? (
                      skills.map((item, index) => (
                        <div key={index} className="executiveSkillItem">
                          {item.skill_name}
                        </div>
                      ))
                    ) : (
                      <p className="previewPlaceholder">No skills added.</p>
                    )}
                  </div>
                </section>

                <section className="executiveSection">
                  <h2>Professional Projects</h2>
                  {projects.length ? (
                    projects.map((project, index) => (
                      <div key={index} className="executiveItem">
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
                    <p className="previewPlaceholder">No projects added.</p>
                  )}
                </section>

                <section className="executiveSection">
                  <h2>Professional Experience</h2>
                  {experience.length ? (
                    experience.map((exp, index) => (
                      <div key={index} className="executiveItem">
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
                      Fresher profile — projects can be treated as practical experience.
                    </p>
                  )}
                </section>

                <div className="executiveBottomGrid">
                  <section className="executiveSection">
                    <h2>Education</h2>
                    {education.length ? (
                      education.map((edu, index) => (
                        <div key={index} className="executiveItem">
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
                      <p className="previewPlaceholder">No education details added.</p>
                    )}
                  </section>

                  <section className="executiveSection">
                    <h2>Certifications & Achievements</h2>
                    {certifications.length ? (
                      <ul className="resumeList">
                        {certifications.map((item, index) => (
                          <li key={index}>
                            {[item.title, item.provider, item.year].filter(Boolean).join(" - ")}
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {achievements.length ? (
                      <ul className="resumeList executiveAchievementList">
                        {achievements.map((item, index) => (
                          <li key={index}>{item.achievement_text}</li>
                        ))}
                      </ul>
                    ) : !certifications.length ? (
                      <p className="previewPlaceholder">
                        No certifications or achievements added.
                      </p>
                    ) : null}
                  </section>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}