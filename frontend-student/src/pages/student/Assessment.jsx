import { useEffect, useMemo, useState } from "react";
import {
  predictPlacement,
  getLatestPrediction,
} from "../../services/predictionService";
import { getAssessmentAutofill } from "../../services/assessmentService";
import "../../styles/pages/assessment.css";

const initialManualForm = {
  mock_interview_score: "",
  internships: "",
  projects_count: "",
  certifications_count: "",
  cgpa: "",
  backlogs: "",
  hackathons: "",
};

const initialAutoScores = {
  coding_score: null,
  aptitude_score: null,
  resume_score: null,
  communication_score: null,
};

const initialAvailability = {
  coding_score: false,
  aptitude_score: false,
  resume_score: false,
  communication_score: false,
};

export default function Assessment() {
  const [manualForm, setManualForm] = useState(initialManualForm);
  const [autoScores, setAutoScores] = useState(initialAutoScores);
  const [availability, setAvailability] = useState(initialAvailability);

  const [loading, setLoading] = useState(false);
  const [latestLoading, setLatestLoading] = useState(true);
  const [autofillLoading, setAutofillLoading] = useState(true);

  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [autofillError, setAutofillError] = useState("");

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  }, []);

  useEffect(() => {
    const loadLatestPrediction = async () => {
      try {
        if (!user?.id) {
          setLatestLoading(false);
          return;
        }

        const res = await getLatestPrediction(user.id);

        if (res?.success && res?.data) {
          setResult(res.data);
        }
      } catch (err) {
        console.error("Latest prediction fetch error:", err);
      } finally {
        setLatestLoading(false);
      }
    };

    loadLatestPrediction();
  }, [user?.id]);

  useEffect(() => {
    const loadAutofill = async () => {
      try {
        if (!user?.id) {
          setAutoScores(initialAutoScores);
          setAvailability(initialAvailability);
          setAutofillLoading(false);
          return;
        }

        setAutofillError("");

        const res = await getAssessmentAutofill();

        if (res?.success && res?.data) {
          const data = res.data;

          setAutoScores({
            coding_score: normalizeNullableNumber(data.coding_score),
            aptitude_score: normalizeNullableNumber(data.aptitude_score),
            resume_score: normalizeNullableNumber(data.resume_score),
            communication_score: normalizeNullableNumber(data.communication_score),
          });

          setAvailability({
            coding_score: Boolean(data.availability?.coding_score),
            aptitude_score: Boolean(data.availability?.aptitude_score),
            resume_score: Boolean(data.availability?.resume_score),
            communication_score: Boolean(data.availability?.communication_score),
          });
        } else {
          setAutoScores(initialAutoScores);
          setAvailability(initialAvailability);
          setAutofillError(res?.message || "Autofill data not available");
        }
      } catch (err) {
        console.error("Assessment autofill fetch error:", err);
        setAutoScores(initialAutoScores);
        setAvailability(initialAvailability);
        setAutofillError(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to load autofill data"
        );
      } finally {
        setAutofillLoading(false);
      }
    };

    loadAutofill();
  }, [user?.id]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setManualForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleReset = () => {
    setManualForm(initialManualForm);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const payload = {
        user_id: user?.id,
        coding_score: toNumberOrZero(autoScores.coding_score),
        aptitude_score: toNumberOrZero(autoScores.aptitude_score),
        communication_score: toNumberOrZero(autoScores.communication_score),
        resume_score: toNumberOrZero(autoScores.resume_score),
        mock_interview_score: toNumberOrZero(manualForm.mock_interview_score),
        internships: toNumberOrZero(manualForm.internships),
        projects_count: toNumberOrZero(manualForm.projects_count),
        certifications_count: toNumberOrZero(manualForm.certifications_count),
        cgpa: toNumberOrZero(manualForm.cgpa),
        backlogs: toNumberOrZero(manualForm.backlogs),
        hackathons: toNumberOrZero(manualForm.hackathons),
      };

      const res = await predictPlacement(payload);

      if (res?.success) {
        setResult(res.data);
      } else {
        setError(res?.message || "Prediction failed");
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Prediction failed");
    } finally {
      setLoading(false);
    }
  };

  const probabilityEntries = result?.probabilities
    ? Object.entries(result.probabilities)
    : [];

  return (
    <div className="assessmentPage">
      <div className="assessmentHero">
        <div>
          <p className="eyebrow">AI Placement Readiness</p>
          <h1>Student Assessment</h1>
          <p className="heroText">
            Your available preparation scores are auto-filled from platform data.
            Only the remaining inputs need to be entered manually for a better
            AI prediction.
          </p>
        </div>

        <div className="heroBadgeCard">
          <span className="badgeLabel">Student</span>
          <strong>{user?.name || "Student"}</strong>
          <small>{user?.email || "Placement Readiness Check"}</small>
        </div>
      </div>

      <div className="assessmentGrid">
        <section className="assessmentCard formCard">
          <div className="cardHeader">
            <div>
              <h2>Assessment Inputs</h2>
              <p>
                Auto-filled scores are locked. Fill the remaining fields honestly
                for an accurate result.
              </p>
            </div>
          </div>

          <form className="assessmentForm" onSubmit={handleSubmit}>
            <div className="formGrid">
              <label className="autoScoreField readonlyField">
                <span>Coding Score</span>
                <input
                  type="text"
                  value={autofillLoading ? "" : formatScore(autoScores.coding_score)}
                  disabled
                  placeholder={autofillLoading ? "Loading..." : "Not available"}
                />
                <small className="fieldHint">
                  Auto-filled from Coding Practice overall score.
                </small>
              </label>

              <label className="autoScoreField readonlyField">
                <span>Aptitude Score</span>
                <input
                  type="text"
                  value={autofillLoading ? "" : formatScore(autoScores.aptitude_score)}
                  disabled
                  placeholder={autofillLoading ? "Loading..." : "Not available"}
                />
                <small className="fieldHint">
                  Auto-filled from your latest submitted aptitude test percentage.
                </small>
              </label>

              <label className="autoScoreField readonlyField">
                <span>Resume Score</span>
                <input
                  type="text"
                  value={autofillLoading ? "" : formatScore(autoScores.resume_score)}
                  disabled
                  placeholder={autofillLoading ? "Loading..." : "Not available"}
                />
                <small className="fieldHint">
                  Auto-filled from your latest ATS resume analysis.
                </small>
              </label>

              <label className="autoScoreField readonlyField">
                <span>Communication Score</span>
                <input
                  type="text"
                  value={autofillLoading ? "" : formatScore(autoScores.communication_score)}
                  disabled
                  placeholder={autofillLoading ? "Loading..." : "Not available"}
                />
                <small className="fieldHint">
                  Auto-filled if a communication module score exists.
                </small>
              </label>

              <label>
                <span>Mock Interview Score</span>
                <input
                  type="number"
                  name="mock_interview_score"
                  min="0"
                  max="100"
                  value={manualForm.mock_interview_score}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                <span>Internships</span>
                <input
                  type="number"
                  name="internships"
                  min="0"
                  value={manualForm.internships}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                <span>Projects Count</span>
                <input
                  type="number"
                  name="projects_count"
                  min="0"
                  value={manualForm.projects_count}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                <span>Certifications Count</span>
                <input
                  type="number"
                  name="certifications_count"
                  min="0"
                  value={manualForm.certifications_count}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                <span>CGPA</span>
                <input
                  type="number"
                  name="cgpa"
                  min="0"
                  max="10"
                  step="0.01"
                  value={manualForm.cgpa}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                <span>Backlogs</span>
                <input
                  type="number"
                  name="backlogs"
                  min="0"
                  value={manualForm.backlogs}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                <span>Hackathons</span>
                <input
                  type="number"
                  name="hackathons"
                  min="0"
                  value={manualForm.hackathons}
                  onChange={handleChange}
                  required
                />
              </label>
            </div>

            {autofillError ? (
              <div className="warningBox">
                Autofill issue: {autofillError}
              </div>
            ) : null}

            <div className="autofillInfoBox">
              <div className="autofillInfoRow">
                <span className={`statusDot ${availability.coding_score ? "ok" : "off"}`} />
                <span>
                  Coding: {availability.coding_score ? "Auto-filled" : "Not available"}
                </span>
              </div>

              <div className="autofillInfoRow">
                <span className={`statusDot ${availability.aptitude_score ? "ok" : "off"}`} />
                <span>
                  Aptitude: {availability.aptitude_score ? "Auto-filled" : "Not available"}
                </span>
              </div>

              <div className="autofillInfoRow">
                <span className={`statusDot ${availability.resume_score ? "ok" : "off"}`} />
                <span>
                  Resume: {availability.resume_score ? "Auto-filled" : "Not available"}
                </span>
              </div>

              <div className="autofillInfoRow">
                <span className={`statusDot ${availability.communication_score ? "ok" : "off"}`} />
                <span>
                  Communication: {availability.communication_score ? "Auto-filled" : "Not available"}
                </span>
              </div>
            </div>

            {error ? <div className="errorBox">{error}</div> : null}

            <div className="actionRow">
              <button className="primaryBtn" type="submit" disabled={loading}>
                {loading ? "Predicting..." : "Get AI Prediction"}
              </button>

              <button
                className="secondaryBtn"
                type="button"
                onClick={handleReset}
                disabled={loading}
              >
                Reset Manual Fields
              </button>
            </div>
          </form>
        </section>

        <section className="assessmentCard resultCard">
          <div className="cardHeader">
            <div>
              <h2>Prediction Result</h2>
              <p>Your latest readiness analysis appears here.</p>
            </div>
          </div>

          {latestLoading ? (
            <div className="emptyState">Loading latest result...</div>
          ) : result ? (
            <div className="resultContent">
              <div className="resultTop">
                <div className={`readinessPill ${slugClass(result.readiness_level)}`}>
                  {result.readiness_level}
                </div>

                <div className="scoreBox">
                  <span>Average Core Score</span>
                  <strong>{result.average_core_score ?? "--"}</strong>
                </div>
              </div>

              <div className="resultSection">
                <h3>Weak Areas</h3>
                {Array.isArray(result.weak_areas) && result.weak_areas.length ? (
                  <div className="chipWrap">
                    {result.weak_areas.map((item, idx) => (
                      <span className="chip danger" key={idx}>
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mutedText">No major weak areas detected.</p>
                )}
              </div>

              <div className="resultSection">
                <h3>Recommendations</h3>
                {Array.isArray(result.recommendations) &&
                result.recommendations.length ? (
                  <ul className="recommendationList">
                    {result.recommendations.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mutedText">No recommendations available.</p>
                )}
              </div>

              <div className="resultSection">
                <h3>Prediction Probabilities</h3>
                {probabilityEntries.length ? (
                  <div className="probabilityList">
                    {probabilityEntries.map(([label, value]) => (
                      <div className="probRow" key={label}>
                        <div className="probLabelRow">
                          <span>{label}</span>
                          <strong>{value}%</strong>
                        </div>
                        <div className="probBar">
                          <div
                            className="probFill"
                            style={{
                              width: `${Math.max(
                                0,
                                Math.min(100, Number(value) || 0)
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mutedText">
                    Probability breakdown not available.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="emptyState">
              No prediction yet. Fill the manual fields and click{" "}
              <strong>Get AI Prediction</strong>.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function normalizeNullableNumber(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function toNumberOrZero(value) {
  if (value === null || value === undefined || value === "") {
    return 0;
  }

  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function formatScore(value) {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  const num = Number(value);
  if (!Number.isFinite(num)) {
    return "";
  }

  return Number.isInteger(num) ? String(num) : num.toFixed(2);
}

function slugClass(value = "") {
  return String(value).toLowerCase().replace(/\s+/g, "-");
}