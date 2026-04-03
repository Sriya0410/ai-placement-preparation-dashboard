import React, { useEffect, useMemo, useState } from "react";
import API from "../../services/api";
import "../../styles/student/resume-builder.css";

const emptyEducation = {
  institution_name: "",
  degree: "",
  specialization: "",
  start_year: "",
  end_year: "",
  cgpa_percentage: "",
};

const emptySkill = {
  skill_name: "",
  skill_type: "TECHNICAL",
};

const emptyProject = {
  title: "",
  description: "",
  tech_stack: "",
  github_url: "",
  live_url: "",
};

const emptyExperience = {
  company_name: "",
  role: "",
  start_date: "",
  end_date: "",
  description: "",
};

const emptyCertification = {
  title: "",
  provider: "",
  year: "",
};

const emptyAchievement = {
  achievement_text: "",
};

function ResumeBuilder() {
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

  const [template, setTemplate] = useState("modern");
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [message, setMessage] = useState("");

  const loadResume = async () => {
    try {
      const res = await API.get("/resume/my");
      const data = res.data?.data;

      if (!data) return;

      setForm({
        full_name: data.full_name || "",
        email: data.email || "",
        phone: data.phone || "",
        linkedin_url: data.linkedin_url || "",
        github_url: data.github_url || "",
        portfolio_url: data.portfolio_url || "",
        objective: data.objective || "",
        education: data.education?.length ? data.education : [{ ...emptyEducation }],
        skills: data.skills?.length ? data.skills : [{ ...emptySkill }],
        projects: data.projects?.length ? data.projects : [{ ...emptyProject }],
        experience: data.experience?.length ? data.experience : [],
        certifications: data.certifications?.length ? data.certifications : [],
        achievements: data.achievements?.length ? data.achievements : [],
      });
    } catch (error) {
      console.error("Failed to load resume:", error);
    }
  };

  useEffect(() => {
    loadResume();
  }, []);

  const handleTopChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleArrayChange = (section, index, field, value) => {
    setForm((prev) => {
      const updated = [...prev[section]];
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

  const addItem = (section, templateObj) => {
    setForm((prev) => ({
      ...prev,
      [section]: [...prev[section], { ...templateObj }],
    }));
  };

  const getDefaultBySection = (section) => {
    if (section === "education") return { ...emptyEducation };
    if (section === "skills") return { ...emptySkill };
    if (section === "projects") return { ...emptyProject };
    if (section === "experience") return { ...emptyExperience };
    if (section === "certifications") return { ...emptyCertification };
    if (section === "achievements") return { ...emptyAchievement };
    return {};
  };

  const removeItem = (section, index) => {
    setForm((prev) => {
      const updated = [...prev[section]];
      updated.splice(index, 1);

      const mustKeepOne = ["education", "skills", "projects"].includes(section);

      return {
        ...prev,
        [section]:
          mustKeepOne && updated.length === 0
            ? [getDefaultBySection(section)]
            : updated,
      };
    });
  };

  const filledEducation = form.education.filter((item) => item.institution_name?.trim());
  const filledSkills = form.skills.filter((item) => item.skill_name?.trim());
  const filledProjects = form.projects.filter((item) => item.title?.trim());
  const filledExperience = form.experience.filter((item) => item.company_name?.trim());
  const filledCertifications = form.certifications.filter((item) => item.title?.trim());
  const filledAchievements = form.achievements.filter((item) => item.achievement_text?.trim());

  const previewScore = useMemo(() => {
    let score = 0;

    if (form.full_name.trim()) score += 10;
    if (form.email.trim()) score += 10;
    if (form.phone.trim()) score += 5;
    if (form.objective.trim().length >= 40) score += 15;
    if (filledEducation.length > 0) score += 15;
    if (filledSkills.length >= 5) score += 15;
    else score += Math.min(filledSkills.length * 2, 10);
    if (filledProjects.length >= 2) score += 20;
    else if (filledProjects.length === 1) score += 10;
    if (filledExperience.length > 0) score += 5;
    if (filledCertifications.length > 0) score += 3;
    if (filledAchievements.length > 0) score += 2;

    return Math.min(score, 100);
  }, [
    form.full_name,
    form.email,
    form.phone,
    form.objective,
    filledEducation.length,
    filledSkills.length,
    filledProjects.length,
    filledExperience.length,
    filledCertifications.length,
    filledAchievements.length,
  ]);

  const suggestions = useMemo(() => {
    const tips = [];

    if (!form.objective.trim() || form.objective.trim().length < 40) {
      tips.push("Add a stronger career objective with target role, strengths, and measurable value.");
    }
    if (filledSkills.length < 5) {
      tips.push("Add at least 5 skills to improve ATS matching.");
    }
    if (filledProjects.length < 2) {
      tips.push("Add at least 2 strong projects with problem, solution, features, and tech stack.");
    }
    if (filledExperience.length === 0) {
      tips.push("Add internship, training, freelance, or practical experience if available.");
    }
    if (!form.github_url.trim()) {
      tips.push("Add GitHub link to show coding proof to recruiters.");
    }
    if (!form.linkedin_url.trim()) {
      tips.push("Add LinkedIn profile for professional visibility.");
    }
    if (filledCertifications.length === 0) {
      tips.push("Add certifications to make your profile stronger.");
    }

    return tips;
  }, [
    form.objective,
    filledSkills.length,
    filledProjects.length,
    filledExperience.length,
    filledCertifications.length,
    form.github_url,
    form.linkedin_url,
  ]);

  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage("");
      const res = await API.post("/resume/save", form);
      setMessage(res.data?.message || "Resume saved successfully");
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
      await API.post("/resume/save", form);
      const res = await API.post("/resume/analyze");
      setMessage(res.data?.message || "Resume analyzed successfully");
      window.location.href = "/student/resume-score";
    } catch (error) {
      console.error(error);
      setMessage(error?.response?.data?.message || "Failed to analyze resume");
    } finally {
      setAnalyzing(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="resumeBuilderPage">
      <div className="premiumHero">
        <div className="heroContent">
          <p className="heroEyebrow">Resume Studio</p>
          <h1>Create a recruiter-ready resume with premium unique templates</h1>
          <p className="heroText">
            Build, preview, save, and analyze your resume using layouts that feel
            professional and truly different from one another.
          </p>
        </div>
      </div>

      {message ? <div className="resumeMessage">{message}</div> : null}

      <div className="resumeTopStats">
        <div className="glass panel smallPanel">
          <span className="miniLabel">Live Resume Score</span>
          <strong className="miniValue">{previewScore}/100</strong>
        </div>

        <div className="glass panel smallPanel">
          <span className="miniLabel">Template</span>
          <select
            className="darkSelect"
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
          >
            <option value="modern">Modern Luxe</option>
            <option value="minimal">Minimal ATS</option>
            <option value="executive">Executive Elite</option>
          </select>
        </div>

        <div className="glass panel smallPanel">
          <span className="miniLabel">Quick Actions</span>
          <div className="topActionButtons">
            <button type="button" className="secondaryBtn" onClick={handlePrint}>
              Print / Save PDF
            </button>
          </div>
        </div>
      </div>

      <div className="resumeBuilderGrid">
        <div className="glass panel">
          <h2>Personal Details</h2>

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
              Email
              <input
                name="email"
                value={form.email}
                onChange={handleTopChange}
                placeholder="Enter your email"
              />
            </label>

            <label>
              Phone
              <input
                name="phone"
                value={form.phone}
                onChange={handleTopChange}
                placeholder="Enter your phone number"
              />
            </label>

            <label>
              LinkedIn URL
              <input
                name="linkedin_url"
                value={form.linkedin_url}
                onChange={handleTopChange}
                placeholder="Enter LinkedIn URL"
              />
            </label>

            <label>
              GitHub URL
              <input
                name="github_url"
                value={form.github_url}
                onChange={handleTopChange}
                placeholder="Enter GitHub URL"
              />
            </label>

            <label>
              Portfolio URL
              <input
                name="portfolio_url"
                value={form.portfolio_url}
                onChange={handleTopChange}
                placeholder="Enter portfolio URL"
              />
            </label>
          </div>

          <label>
            Career Objective
            <textarea
              name="objective"
              rows="5"
              value={form.objective}
              onChange={handleTopChange}
              placeholder="Write a strong summary with your strengths, target role, and career goals..."
            />
          </label>
        </div>

        <div className="glass panel resumePreviewPanel">
          <h2>Professional Resume Preview</h2>

          <div className={`resumePreviewCard template-${template}`} id="resume-preview">
            {template === "modern" && (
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
                    {form.linkedin_url ? <p>LinkedIn</p> : null}
                    {form.github_url ? <p>GitHub</p> : null}
                    {form.portfolio_url ? <p>Portfolio</p> : null}
                  </div>
                </div>

                <div className="modernMainGrid">
                  <div className="modernPrimary">
                    <section className="resumeSection">
                      <h2>Projects</h2>
                      {filledProjects.length ? (
                        filledProjects.map((project, index) => (
                          <div key={index} className="modernProjectCard">
                            <div className="resumeItemTop">
                              <strong>{project.title}</strong>
                              <span>{project.tech_stack}</span>
                            </div>
                            <p>{project.description}</p>
                            <div className="resumeMiniLinks">
                              {project.github_url ? <span>GitHub</span> : null}
                              {project.live_url ? <span>Live</span> : null}
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="previewPlaceholder">Add project details.</p>
                      )}
                    </section>

                    <section className="resumeSection">
                      <h2>Experience</h2>
                      {filledExperience.length ? (
                        filledExperience.map((exp, index) => (
                          <div key={index} className="resumeItem modernBlock">
                            <div className="resumeItemTop">
                              <strong>{exp.company_name}</strong>
                              <span>{[exp.start_date, exp.end_date].filter(Boolean).join(" - ")}</span>
                            </div>
                            <p className="resumeRole">{exp.role}</p>
                            <p>{exp.description}</p>
                          </div>
                        ))
                      ) : (
                        <p className="previewPlaceholder">Add experience details.</p>
                      )}
                    </section>
                  </div>

                  <div className="modernSecondary">
                    <section className="resumeSection">
                      <h2>Skills</h2>
                      <div className="previewSkills modernSkills">
                        {filledSkills.length ? (
                          filledSkills.map((item, index) => (
                            <span key={index}>{item.skill_name}</span>
                          ))
                        ) : (
                          <p className="previewPlaceholder">Add your skills here.</p>
                        )}
                      </div>
                    </section>

                    <section className="resumeSection">
                      <h2>Education</h2>
                      {filledEducation.length ? (
                        filledEducation.map((edu, index) => (
                          <div key={index} className="resumeItem modernBlock">
                            <div className="resumeItemTop">
                              <strong>{edu.institution_name}</strong>
                              <span>{[edu.start_year, edu.end_year].filter(Boolean).join(" - ")}</span>
                            </div>
                            <p>{[edu.degree, edu.specialization].filter(Boolean).join(" - ")}</p>
                            {edu.cgpa_percentage ? <small>{edu.cgpa_percentage}</small> : null}
                          </div>
                        ))
                      ) : (
                        <p className="previewPlaceholder">Add education details.</p>
                      )}
                    </section>

                    <section className="resumeSection">
                      <h2>Certifications</h2>
                      {filledCertifications.length ? (
                        <ul className="resumeList">
                          {filledCertifications.map((item, index) => (
                            <li key={index}>
                              {[item.title, item.provider, item.year].filter(Boolean).join(" - ")}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="previewPlaceholder">Add certifications.</p>
                      )}
                    </section>

                    <section className="resumeSection">
                      <h2>Achievements</h2>
                      {filledAchievements.length ? (
                        <ul className="resumeList">
                          {filledAchievements.map((item, index) => (
                            <li key={index}>{item.achievement_text}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="previewPlaceholder">Add achievements.</p>
                      )}
                    </section>
                  </div>
                </div>
              </div>
            )}

            {template === "minimal" && (
              <div className="resumeTemplate minimalTemplate">
                <div className="minimalHeader">
                  <h1>{form.full_name || "Your Name"}</h1>
                  <p className="minimalContactLine">
                    {[form.email, form.phone].filter(Boolean).join(" • ") ||
                      "your@email.com • +91 xxxxxxxxxx"}
                  </p>
                  <div className="minimalLinks">
                    {form.linkedin_url ? <span>LinkedIn</span> : null}
                    {form.github_url ? <span>GitHub</span> : null}
                    {form.portfolio_url ? <span>Portfolio</span> : null}
                  </div>
                </div>

                <div className="minimalBody">
                  <section className="minimalSection">
                    <h2>Profile</h2>
                    <p>
                      {form.objective ||
                        "A focused and detail-oriented candidate seeking an opportunity to contribute skills and grow in a professional environment."}
                    </p>
                  </section>

                  <section className="minimalSection">
                    <h2>Skills</h2>
                    <p className="minimalInlineText">
                      {filledSkills.length
                        ? filledSkills.map((item) => item.skill_name).join(" • ")
                        : "Add your skills here"}
                    </p>
                  </section>

                  <section className="minimalSection">
                    <h2>Education</h2>
                    {filledEducation.length ? (
                      filledEducation.map((edu, index) => (
                        <div key={index} className="minimalItem">
                          <div className="minimalItemTop">
                            <strong>{edu.institution_name}</strong>
                            <span>{[edu.start_year, edu.end_year].filter(Boolean).join(" - ")}</span>
                          </div>
                          <p>{[edu.degree, edu.specialization].filter(Boolean).join(" - ")}</p>
                          {edu.cgpa_percentage ? <small>{edu.cgpa_percentage}</small> : null}
                        </div>
                      ))
                    ) : (
                      <p className="previewPlaceholder">Add education details.</p>
                    )}
                  </section>

                  <section className="minimalSection">
                    <h2>Projects</h2>
                    {filledProjects.length ? (
                      filledProjects.map((project, index) => (
                        <div key={index} className="minimalProject">
                          <div className="minimalItemTop">
                            <strong>{project.title}</strong>
                            <span>{project.tech_stack}</span>
                          </div>
                          <p>{project.description}</p>
                        </div>
                      ))
                    ) : (
                      <p className="previewPlaceholder">Add project details.</p>
                    )}
                  </section>

                  <section className="minimalSection minimalTwoCols">
                    <div>
                      <h2>Experience</h2>
                      {filledExperience.length ? (
                        filledExperience.map((exp, index) => (
                          <div key={index} className="minimalProject">
                            <div className="minimalItemTop">
                              <strong>{exp.company_name}</strong>
                              <span>{[exp.start_date, exp.end_date].filter(Boolean).join(" - ")}</span>
                            </div>
                            <p className="resumeRole">{exp.role}</p>
                            <p>{exp.description}</p>
                          </div>
                        ))
                      ) : (
                        <p className="previewPlaceholder">Add experience details.</p>
                      )}
                    </div>

                    <div>
                      <h2>Certifications</h2>
                      {filledCertifications.length ? (
                        <ul className="resumeList">
                          {filledCertifications.map((item, index) => (
                            <li key={index}>
                              {[item.title, item.provider, item.year].filter(Boolean).join(" - ")}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="previewPlaceholder">Add certifications.</p>
                      )}

                      <h2 className="miniTopGap">Achievements</h2>
                      {filledAchievements.length ? (
                        <ul className="resumeList">
                          {filledAchievements.map((item, index) => (
                            <li key={index}>{item.achievement_text}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="previewPlaceholder">Add achievements.</p>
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
                    <h1>{form.full_name || "Your Name"}</h1>
                    <p>{form.objective || "Professional summary goes here..."}</p>
                  </div>

                  <div className="executiveContact">
                    <div>{form.email || "your@email.com"}</div>
                    <div>{form.phone || "+91 xxxxxxxxxx"}</div>
                    {form.linkedin_url ? <div>LinkedIn</div> : null}
                    {form.github_url ? <div>GitHub</div> : null}
                    {form.portfolio_url ? <div>Portfolio</div> : null}
                  </div>
                </div>

                <section className="executiveSection">
                  <h2>Core Competencies</h2>
                  <div className="executiveSkillGrid">
                    {filledSkills.length ? (
                      filledSkills.map((item, index) => (
                        <div key={index} className="executiveSkillItem">
                          {item.skill_name}
                        </div>
                      ))
                    ) : (
                      <p className="previewPlaceholder">Add your skills here.</p>
                    )}
                  </div>
                </section>

                <section className="executiveSection">
                  <h2>Professional Projects</h2>
                  {filledProjects.length ? (
                    filledProjects.map((project, index) => (
                      <div key={index} className="executiveItem">
                        <div className="resumeItemTop">
                          <strong>{project.title}</strong>
                          <span>{project.tech_stack}</span>
                        </div>
                        <p>{project.description}</p>
                      </div>
                    ))
                  ) : (
                    <p className="previewPlaceholder">Add project details.</p>
                  )}
                </section>

                <section className="executiveSection">
                  <h2>Professional Experience</h2>
                  {filledExperience.length ? (
                    filledExperience.map((exp, index) => (
                      <div key={index} className="executiveItem">
                        <div className="resumeItemTop">
                          <strong>{exp.company_name}</strong>
                          <span>{[exp.start_date, exp.end_date].filter(Boolean).join(" - ")}</span>
                        </div>
                        <p className="resumeRole">{exp.role}</p>
                        <p>{exp.description}</p>
                      </div>
                    ))
                  ) : (
                    <p className="previewPlaceholder">Add experience details.</p>
                  )}
                </section>

                <div className="executiveBottomGrid">
                  <section className="executiveSection">
                    <h2>Education</h2>
                    {filledEducation.length ? (
                      filledEducation.map((edu, index) => (
                        <div key={index} className="executiveItem">
                          <div className="resumeItemTop">
                            <strong>{edu.institution_name}</strong>
                            <span>{[edu.start_year, edu.end_year].filter(Boolean).join(" - ")}</span>
                          </div>
                          <p>{[edu.degree, edu.specialization].filter(Boolean).join(" - ")}</p>
                          {edu.cgpa_percentage ? <small>{edu.cgpa_percentage}</small> : null}
                        </div>
                      ))
                    ) : (
                      <p className="previewPlaceholder">Add education details.</p>
                    )}
                  </section>

                  <section className="executiveSection">
                    <h2>Certifications & Achievements</h2>
                    {filledCertifications.length ? (
                      <ul className="resumeList">
                        {filledCertifications.map((item, index) => (
                          <li key={index}>
                            {[item.title, item.provider, item.year].filter(Boolean).join(" - ")}
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {filledAchievements.length ? (
                      <ul className="resumeList executiveAchievementList">
                        {filledAchievements.map((item, index) => (
                          <li key={index}>{item.achievement_text}</li>
                        ))}
                      </ul>
                    ) : !filledCertifications.length ? (
                      <p className="previewPlaceholder">Add certifications or achievements.</p>
                    ) : null}
                  </section>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="glass panel">
        <h2>Smart Resume Suggestions</h2>
        <div className="suggestionGrid">
          {suggestions.length ? (
            suggestions.map((tip, index) => (
              <div key={index} className="suggestionCard">
                {tip}
              </div>
            ))
          ) : (
            <div className="suggestionCard goodCard">
              Your resume already looks strong. Add impact metrics and one more certification for even better ATS performance.
            </div>
          )}
        </div>
      </div>

      <div className="resumeSectionsGrid">
        <div className="glass panel sectionHalf">
          <div className="sectionHeader">
            <h2>Education</h2>
            <button
              type="button"
              className="secondaryBtn"
              onClick={() => addItem("education", emptyEducation)}
            >
              Add Education
            </button>
          </div>

          {form.education.map((item, index) => (
            <div key={index} className="repeatCard">
              <div className="resumeFormGrid two">
                <label>
                  Institution Name
                  <input
                    value={item.institution_name}
                    onChange={(e) =>
                      handleArrayChange("education", index, "institution_name", e.target.value)
                    }
                  />
                </label>

                <label>
                  Degree
                  <input
                    value={item.degree}
                    onChange={(e) =>
                      handleArrayChange("education", index, "degree", e.target.value)
                    }
                  />
                </label>

                <label>
                  Specialization
                  <input
                    value={item.specialization}
                    onChange={(e) =>
                      handleArrayChange("education", index, "specialization", e.target.value)
                    }
                  />
                </label>

                <label>
                  Start Year
                  <input
                    value={item.start_year}
                    onChange={(e) =>
                      handleArrayChange("education", index, "start_year", e.target.value)
                    }
                  />
                </label>

                <label>
                  End Year
                  <input
                    value={item.end_year}
                    onChange={(e) =>
                      handleArrayChange("education", index, "end_year", e.target.value)
                    }
                  />
                </label>

                <label>
                  CGPA / Percentage
                  <input
                    value={item.cgpa_percentage}
                    onChange={(e) =>
                      handleArrayChange("education", index, "cgpa_percentage", e.target.value)
                    }
                  />
                </label>
              </div>

              <button
                type="button"
                className="dangerBtn"
                onClick={() => removeItem("education", index)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="glass panel sectionHalf">
          <div className="sectionHeader">
            <h2>Skills</h2>
            <button
              type="button"
              className="secondaryBtn"
              onClick={() => addItem("skills", emptySkill)}
            >
              Add Skill
            </button>
          </div>

          {form.skills.map((item, index) => (
            <div key={index} className="repeatCard">
              <div className="resumeFormGrid two">
                <label>
                  Skill Name
                  <input
                    value={item.skill_name}
                    onChange={(e) =>
                      handleArrayChange("skills", index, "skill_name", e.target.value)
                    }
                  />
                </label>

                <label>
                  Skill Type
                  <select
                    className="darkSelect"
                    value={item.skill_type}
                    onChange={(e) =>
                      handleArrayChange("skills", index, "skill_type", e.target.value)
                    }
                  >
                    <option value="TECHNICAL">TECHNICAL</option>
                    <option value="SOFT">SOFT</option>
                    <option value="TOOL">TOOL</option>
                  </select>
                </label>
              </div>

              <button
                type="button"
                className="dangerBtn"
                onClick={() => removeItem("skills", index)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="glass panel sectionHalf">
          <div className="sectionHeader">
            <h2>Projects</h2>
            <button
              type="button"
              className="secondaryBtn"
              onClick={() => addItem("projects", emptyProject)}
            >
              Add Project
            </button>
          </div>

          {form.projects.map((item, index) => (
            <div key={index} className="repeatCard">
              <div className="resumeFormGrid two">
                <label>
                  Project Title
                  <input
                    value={item.title}
                    onChange={(e) =>
                      handleArrayChange("projects", index, "title", e.target.value)
                    }
                  />
                </label>

                <label>
                  Tech Stack
                  <input
                    value={item.tech_stack}
                    onChange={(e) =>
                      handleArrayChange("projects", index, "tech_stack", e.target.value)
                    }
                  />
                </label>

                <label>
                  GitHub URL
                  <input
                    value={item.github_url}
                    onChange={(e) =>
                      handleArrayChange("projects", index, "github_url", e.target.value)
                    }
                  />
                </label>

                <label>
                  Live URL
                  <input
                    value={item.live_url}
                    onChange={(e) =>
                      handleArrayChange("projects", index, "live_url", e.target.value)
                    }
                  />
                </label>
              </div>

              <label className="fullWidthLabel">
                Description
                <textarea
                  rows="4"
                  value={item.description}
                  onChange={(e) =>
                    handleArrayChange("projects", index, "description", e.target.value)
                  }
                />
              </label>

              <button
                type="button"
                className="dangerBtn"
                onClick={() => removeItem("projects", index)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="glass panel sectionHalf">
          <div className="sectionHeader">
            <h2>Experience</h2>
            <button
              type="button"
              className="secondaryBtn"
              onClick={() => addItem("experience", emptyExperience)}
            >
              Add Experience
            </button>
          </div>

          {form.experience.length === 0 ? (
            <div className="emptyInlineText">No experience added yet.</div>
          ) : null}

          {form.experience.map((item, index) => (
            <div key={index} className="repeatCard">
              <div className="resumeFormGrid two">
                <label>
                  Company Name
                  <input
                    value={item.company_name}
                    onChange={(e) =>
                      handleArrayChange("experience", index, "company_name", e.target.value)
                    }
                  />
                </label>

                <label>
                  Role
                  <input
                    value={item.role}
                    onChange={(e) =>
                      handleArrayChange("experience", index, "role", e.target.value)
                    }
                  />
                </label>

                <label>
                  Start Date
                  <input
                    value={item.start_date}
                    onChange={(e) =>
                      handleArrayChange("experience", index, "start_date", e.target.value)
                    }
                  />
                </label>

                <label>
                  End Date
                  <input
                    value={item.end_date}
                    onChange={(e) =>
                      handleArrayChange("experience", index, "end_date", e.target.value)
                    }
                  />
                </label>
              </div>

              <label className="fullWidthLabel">
                Description
                <textarea
                  rows="4"
                  value={item.description}
                  onChange={(e) =>
                    handleArrayChange("experience", index, "description", e.target.value)
                  }
                />
              </label>

              <button
                type="button"
                className="dangerBtn"
                onClick={() => removeItem("experience", index)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="glass panel sectionHalf">
          <div className="sectionHeader">
            <h2>Certifications</h2>
            <button
              type="button"
              className="secondaryBtn"
              onClick={() => addItem("certifications", emptyCertification)}
            >
              Add Certification
            </button>
          </div>

          {form.certifications.length === 0 ? (
            <div className="emptyInlineText">No certifications added yet.</div>
          ) : null}

          {form.certifications.map((item, index) => (
            <div key={index} className="repeatCard">
              <div className="resumeFormGrid two">
                <label>
                  Title
                  <input
                    value={item.title}
                    onChange={(e) =>
                      handleArrayChange("certifications", index, "title", e.target.value)
                    }
                  />
                </label>

                <label>
                  Provider
                  <input
                    value={item.provider}
                    onChange={(e) =>
                      handleArrayChange("certifications", index, "provider", e.target.value)
                    }
                  />
                </label>

                <label>
                  Year
                  <input
                    value={item.year}
                    onChange={(e) =>
                      handleArrayChange("certifications", index, "year", e.target.value)
                    }
                  />
                </label>
              </div>

              <button
                type="button"
                className="dangerBtn"
                onClick={() => removeItem("certifications", index)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="glass panel sectionHalf">
          <div className="sectionHeader">
            <h2>Achievements</h2>
            <button
              type="button"
              className="secondaryBtn"
              onClick={() => addItem("achievements", emptyAchievement)}
            >
              Add Achievement
            </button>
          </div>

          {form.achievements.length === 0 ? (
            <div className="emptyInlineText">No achievements added yet.</div>
          ) : null}

          {form.achievements.map((item, index) => (
            <div key={index} className="repeatCard">
              <label className="fullWidthLabel">
                Achievement
                <textarea
                  rows="3"
                  value={item.achievement_text}
                  onChange={(e) =>
                    handleArrayChange("achievements", index, "achievement_text", e.target.value)
                  }
                />
              </label>

              <button
                type="button"
                className="dangerBtn"
                onClick={() => removeItem("achievements", index)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="glass panel">
        <div className="resumeActionRow">
          <button type="button" className="secondaryBtn" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Resume"}
          </button>

          <button
            type="button"
            className="primaryBtn"
            onClick={handleAnalyze}
            disabled={analyzing}
          >
            {analyzing ? "Analyzing..." : "Analyze Resume"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ResumeBuilder;