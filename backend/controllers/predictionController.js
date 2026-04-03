const db = require("../config/db");
const { predictPlacementReadiness } = require("../services/mlService");

function safeJsonParse(value, fallback) {
  try {
    if (value === null || value === undefined || value === "") {
      return fallback;
    }
    return typeof value === "string" ? JSON.parse(value) : value;
  } catch (_error) {
    return fallback;
  }
}

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeProbabilityMap(probabilities = {}) {
  const normalized = {};

  for (const [key, value] of Object.entries(probabilities || {})) {
    normalized[key] = toNumber(value, 0);
  }

  return normalized;
}

function deriveWeakAreas(payload) {
  const weakAreas = [];

  if (payload.coding_score < 60) weakAreas.push("Coding");
  if (payload.aptitude_score < 60) weakAreas.push("Aptitude");
  if (payload.communication_score < 60) weakAreas.push("Communication");
  if (payload.resume_score < 60) weakAreas.push("Resume");
  if (payload.mock_interview_score < 60) weakAreas.push("Mock Interview");

  return weakAreas;
}

function deriveRecommendations(payload, weakAreas) {
  const recommendations = [];

  if (weakAreas.includes("Coding")) {
    recommendations.push(
      "Practice DSA and coding problems daily on platforms like LeetCode and HackerRank."
    );
  }

  if (weakAreas.includes("Aptitude")) {
    recommendations.push(
      "Improve quantitative aptitude, logical reasoning, and verbal ability with regular mock tests."
    );
  }

  if (weakAreas.includes("Communication")) {
    recommendations.push(
      "Work on spoken English, confidence, clarity, and group discussion practice."
    );
  }

  if (weakAreas.includes("Resume")) {
    recommendations.push(
      "Improve your resume by adding measurable achievements, stronger project descriptions, and ATS-friendly keywords."
    );
  }

  if (weakAreas.includes("Mock Interview")) {
    recommendations.push(
      "Attend more mock interviews and practice HR plus technical interview questions regularly."
    );
  }

  if (payload.internships === 0) {
    recommendations.push(
      "Try to gain internship experience or real-world exposure through internships, freelance work, or live projects."
    );
  }

  if (payload.projects_count < 2) {
    recommendations.push(
      "Build at least 2 strong portfolio projects to improve your placement profile."
    );
  }

  if (payload.certifications_count < 2) {
    recommendations.push(
      "Add relevant certifications in programming, aptitude, communication, or domain-specific areas."
    );
  }

  if (payload.backlogs > 0) {
    recommendations.push(
      "Clear academic backlogs as early as possible to improve placement eligibility."
    );
  }

  if (payload.cgpa < 7) {
    recommendations.push(
      "Maintain a stronger CGPA, as many companies use academic cutoffs during shortlisting."
    );
  }

  if (!recommendations.length) {
    recommendations.push(
      "You are performing well. Focus on consistency, advanced interview preparation, and company-specific practice."
    );
  }

  return recommendations;
}

function calculateAverageCoreScore(payload) {
  return Number(
    (
      (
        payload.coding_score +
        payload.aptitude_score +
        payload.communication_score +
        payload.resume_score +
        payload.mock_interview_score
      ) / 5
    ).toFixed(2)
  );
}

function calculateCoreAverage(payload) {
  return Number(
    (
      (
        payload.coding_score +
        payload.aptitude_score +
        payload.communication_score
      ) / 3
    ).toFixed(2)
  );
}

function calculateWeightedScore(payload) {
  const score =
    payload.coding_score * 0.3 +
    payload.aptitude_score * 0.2 +
    payload.communication_score * 0.2 +
    payload.resume_score * 0.1 +
    payload.mock_interview_score * 0.1 +
    Math.min(payload.projects_count * 5, 10) * 0.04 +
    Math.min(payload.internships * 10, 10) * 0.03 +
    Math.min(payload.certifications_count * 5, 10) * 0.02 +
    Math.min(payload.hackathons * 5, 10) * 0.01 -
    Math.min(payload.backlogs * 5, 20) * 0.05;

  return Number(Math.max(0, Math.min(100, score)).toFixed(2));
}

function getRuleBasedReadiness(payload) {
  const averageCoreScore = calculateAverageCoreScore(payload);
  const coreAverage = calculateCoreAverage(payload);
  const weightedScore = calculateWeightedScore(payload);
  const weakAreas = deriveWeakAreas(payload);
  const recommendations = deriveRecommendations(payload, weakAreas);

  let readinessLevel = "Placement Ready";

  if (
    coreAverage < 60 ||
    payload.coding_score < 50 ||
    payload.aptitude_score < 50
  ) {
    readinessLevel = "Not Ready";
  } else if (
    coreAverage < 70 ||
    averageCoreScore < 65 ||
    weakAreas.length >= 2
  ) {
    readinessLevel = "Moderately Ready";
  } else {
    readinessLevel = "Placement Ready";
  }

  const probabilities = {
    "Not Ready": 0,
    "Moderately Ready": 0,
    "Placement Ready": 0,
  };

  if (readinessLevel === "Not Ready") {
    probabilities["Not Ready"] = 78;
    probabilities["Moderately Ready"] = 17;
    probabilities["Placement Ready"] = 5;
  } else if (readinessLevel === "Moderately Ready") {
    probabilities["Not Ready"] = 18;
    probabilities["Moderately Ready"] = 64;
    probabilities["Placement Ready"] = 18;
  } else {
    probabilities["Not Ready"] = 4;
    probabilities["Moderately Ready"] = 16;
    probabilities["Placement Ready"] = 80;
  }

  return {
    readiness_level: readinessLevel,
    average_core_score: averageCoreScore,
    core_average: coreAverage,
    weighted_score: weightedScore,
    weak_areas: weakAreas,
    recommendations: recommendations,
    probabilities,
  };
}

function mergeMlWithRules(payload, mlPrediction = {}) {
  const ruleBased = getRuleBasedReadiness(payload);

  const mlReadiness = mlPrediction.readiness_level || null;
  const mlProbabilities = normalizeProbabilityMap(mlPrediction.probabilities);

  let finalReadiness = ruleBased.readiness_level;

  const coreAverage = ruleBased.core_average;

  if (coreAverage >= 70 && mlReadiness === "Placement Ready") {
    finalReadiness = "Placement Ready";
  } else if (
    coreAverage >= 60 &&
    coreAverage < 70 &&
    mlReadiness === "Placement Ready"
  ) {
    finalReadiness = "Moderately Ready";
  } else if (coreAverage < 60) {
    finalReadiness = "Not Ready";
  } else if (mlReadiness === "Not Ready") {
    finalReadiness = "Not Ready";
  } else if (mlReadiness === "Moderately Ready") {
    finalReadiness = "Moderately Ready";
  }

  let finalProbabilities = { ...ruleBased.probabilities };

  if (mlProbabilities && Object.keys(mlProbabilities).length > 0) {
    finalProbabilities = {
      "Not Ready": Number(
        (
          (toNumber(mlProbabilities["Not Ready"], ruleBased.probabilities["Not Ready"]) +
            ruleBased.probabilities["Not Ready"]) /
          2
        ).toFixed(2)
      ),
      "Moderately Ready": Number(
        (
          (toNumber(
            mlProbabilities["Moderately Ready"],
            ruleBased.probabilities["Moderately Ready"]
          ) +
            ruleBased.probabilities["Moderately Ready"]) /
          2
        ).toFixed(2)
      ),
      "Placement Ready": Number(
        (
          (toNumber(
            mlProbabilities["Placement Ready"],
            ruleBased.probabilities["Placement Ready"]
          ) +
            ruleBased.probabilities["Placement Ready"]) /
          2
        ).toFixed(2)
      ),
    };
  }

  return {
    readiness_level: finalReadiness,
    average_core_score: ruleBased.average_core_score,
    weak_areas: ruleBased.weak_areas,
    recommendations: ruleBased.recommendations,
    probabilities: finalProbabilities,
  };
}

function buildFallbackPrediction(payload) {
  const ruleBased = getRuleBasedReadiness(payload);

  return {
    coding_score: payload.coding_score,
    aptitude_score: payload.aptitude_score,
    communication_score: payload.communication_score,
    resume_score: payload.resume_score,
    mock_interview_score: payload.mock_interview_score,
    internships: payload.internships,
    projects_count: payload.projects_count,
    certifications_count: payload.certifications_count,
    cgpa: payload.cgpa,
    backlogs: payload.backlogs,
    hackathons: payload.hackathons,
    readiness_level: ruleBased.readiness_level,
    average_core_score: ruleBased.average_core_score,
    weak_areas: ruleBased.weak_areas,
    recommendations: ruleBased.recommendations,
    probabilities: ruleBased.probabilities,
  };
}

exports.predictReadiness = async (req, res) => {
  try {
    const {
      user_id,
      coding_score,
      aptitude_score,
      communication_score,
      resume_score,
      mock_interview_score,
      internships,
      projects_count,
      certifications_count,
      cgpa,
      backlogs,
      hackathons,
    } = req.body;

    const payload = {
      coding_score: toNumber(coding_score),
      aptitude_score: toNumber(aptitude_score),
      communication_score: toNumber(communication_score),
      resume_score: toNumber(resume_score),
      mock_interview_score: toNumber(mock_interview_score),
      internships: toNumber(internships),
      projects_count: toNumber(projects_count),
      certifications_count: toNumber(certifications_count),
      cgpa: toNumber(cgpa),
      backlogs: toNumber(backlogs),
      hackathons: toNumber(hackathons),
    };

    let finalPrediction = buildFallbackPrediction(payload);

    try {
      const mlResult = await predictPlacementReadiness(payload);
      const mlPrediction =
        mlResult?.prediction || mlResult?.data?.prediction || {};

      const mergedPrediction = mergeMlWithRules(payload, mlPrediction);

      finalPrediction = {
        coding_score: payload.coding_score,
        aptitude_score: payload.aptitude_score,
        communication_score: payload.communication_score,
        resume_score: payload.resume_score,
        mock_interview_score: payload.mock_interview_score,
        internships: payload.internships,
        projects_count: payload.projects_count,
        certifications_count: payload.certifications_count,
        cgpa: payload.cgpa,
        backlogs: payload.backlogs,
        hackathons: payload.hackathons,
        readiness_level: mergedPrediction.readiness_level,
        average_core_score: mergedPrediction.average_core_score,
        weak_areas: mergedPrediction.weak_areas,
        recommendations: mergedPrediction.recommendations,
        probabilities: mergedPrediction.probabilities,
      };
    } catch (mlError) {
      console.error("ML prediction failed, using fallback:", mlError.message);
    }

    const finalUserId = user_id || req.user?.id || null;

    if (!finalUserId) {
      return res.status(200).json({
        success: true,
        message: "Prediction generated successfully",
        data: finalPrediction,
      });
    }

    const insertQuery = `
      INSERT INTO readiness_predictions
      (
        user_id,
        coding_score,
        aptitude_score,
        communication_score,
        resume_score,
        mock_interview_score,
        internships,
        projects_count,
        certifications_count,
        cgpa,
        backlogs,
        hackathons,
        readiness_level,
        average_core_score,
        weak_areas,
        recommendations,
        probabilities
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    await db.query(insertQuery, [
      finalUserId,
      finalPrediction.coding_score,
      finalPrediction.aptitude_score,
      finalPrediction.communication_score,
      finalPrediction.resume_score,
      finalPrediction.mock_interview_score,
      finalPrediction.internships,
      finalPrediction.projects_count,
      finalPrediction.certifications_count,
      finalPrediction.cgpa,
      finalPrediction.backlogs,
      finalPrediction.hackathons,
      finalPrediction.readiness_level,
      finalPrediction.average_core_score,
      JSON.stringify(finalPrediction.weak_areas),
      JSON.stringify(finalPrediction.recommendations),
      JSON.stringify(finalPrediction.probabilities),
    ]);

    return res.status(200).json({
      success: true,
      message: "Prediction generated successfully",
      data: finalPrediction,
    });
  } catch (error) {
    console.error("Prediction Controller Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Prediction failed",
    });
  }
};

exports.getMyLatestPrediction = async (req, res) => {
  try {
    const userId = req.params.userId;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required",
        data: null,
      });
    }

    const query = `
      SELECT *
      FROM readiness_predictions
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC
      LIMIT 1
    `;

    const [rows] = await db.query(query, [userId]);

    if (!rows || rows.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No prediction found",
        data: null,
      });
    }

    const row = rows[0];

    const formattedPrediction = {
      id: row.id,
      user_id: row.user_id,
      coding_score: toNumber(row.coding_score),
      aptitude_score: toNumber(row.aptitude_score),
      communication_score: toNumber(row.communication_score),
      resume_score: toNumber(row.resume_score),
      mock_interview_score: toNumber(row.mock_interview_score),
      internships: toNumber(row.internships),
      projects_count: toNumber(row.projects_count),
      certifications_count: toNumber(row.certifications_count),
      cgpa: toNumber(row.cgpa),
      backlogs: toNumber(row.backlogs),
      hackathons: toNumber(row.hackathons),
      readiness_level: row.readiness_level || "Not Available",
      average_core_score: toNumber(row.average_core_score),
      weak_areas: safeJsonParse(row.weak_areas, []),
      recommendations: safeJsonParse(row.recommendations, []),
      probabilities: safeJsonParse(row.probabilities, {}),
      created_at: row.created_at,
    };

    return res.status(200).json({
      success: true,
      message: "Latest prediction fetched successfully",
      data: formattedPrediction,
    });
  } catch (error) {
    console.error("Get latest prediction error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch latest prediction",
      data: null,
    });
  }
};