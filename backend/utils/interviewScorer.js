function clamp(value, min = 0, max = 100) {
  const num = Number(value || 0);
  if (Number.isNaN(num)) return min;
  return Math.max(min, Math.min(max, num));
}

function wordCount(text = "") {
  return String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function uniqueWords(text = "") {
  return new Set(String(text || "").toLowerCase().match(/[a-zA-Z']+/g) || [])
    .size;
}

function sentenceCount(text = "") {
  const parts = String(text || "")
    .split(/[.!?]+/)
    .map((item) => item.trim())
    .filter(Boolean);

  return parts.length || 1;
}

function keywordScore(referenceText = "", answerText = "") {
  const keywords = String(referenceText || "")
    .toLowerCase()
    .split(/[^a-zA-Z]+/)
    .map((item) => item.trim())
    .filter((word) => word.length > 4);

  if (!keywords.length) return 0;

  const answerLower = String(answerText || "").toLowerCase();
  const uniqueKeywords = [...new Set(keywords)];
  const matched = uniqueKeywords.filter((keyword) =>
    answerLower.includes(keyword)
  ).length;

  return Math.min(25, (matched / uniqueKeywords.length) * 25);
}

function expectedPointScore(expectedPoints = "", answerText = "") {
  const points = String(expectedPoints || "")
    .toLowerCase()
    .split(/[,\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (!points.length) return 0;

  const answerLower = String(answerText || "").toLowerCase();

  const matched = points.filter((point) => {
    const importantWords = point
      .split(/[^a-zA-Z]+/)
      .map((word) => word.trim())
      .filter((word) => word.length > 3);

    if (!importantWords.length) return false;

    return importantWords.some((word) => answerLower.includes(word));
  }).length;

  return Math.min(25, (matched / points.length) * 25);
}

function calculateResponseScore(question, answerText = "") {
  const answer = String(answerText || "").trim();
  const words = wordCount(answer);
  const unique = uniqueWords(answer);
  const sentences = sentenceCount(answer);
  const avgSentenceLength = words / Math.max(sentences, 1);
  const lexicalVariety = words > 0 ? unique / words : 0;

  let score = 25;

  if (words >= 20) score += 10;
  if (words >= 40) score += 10;
  if (words >= 70) score += 10;
  if (words >= 120) score += 5;

  if (sentences >= 3) score += 8;
  if (avgSentenceLength >= 8 && avgSentenceLength <= 22) score += 8;

  if (/[.!?]/.test(answer)) score += 5;
  if (/[A-Z]/.test(answer)) score += 3;

  if (lexicalVariety >= 0.55) score += 8;
  else if (lexicalVariety >= 0.4) score += 5;

  if (question?.sample_answer) {
    score += keywordScore(question.sample_answer, answer);
  }

  if (question?.expected_points) {
    score += expectedPointScore(question.expected_points, answer);
  }

  if (!answer) score = 0;

  return Number(clamp(score).toFixed(2));
}

function summarizeAttempt(mode = "MIXED", responseScores = []) {
  const finalMode = String(mode || "MIXED").toUpperCase();

  const validScores = responseScores.map((score) => Number(score || 0));
  const total = validScores.length;

  const avg = total
    ? validScores.reduce((sum, score) => sum + score, 0) / total
    : 0;

  let communication = avg;
  let technical = avg;
  let problemSolving = avg;
  let confidence = avg;

  if (finalMode === "HR") {
    communication += 7;
    confidence += 6;
  }

  if (finalMode === "TECHNICAL") {
    technical += 7;
    problemSolving += 8;
  }

  if (finalMode === "MIXED") {
    communication += 3;
    technical += 3;
    problemSolving += 3;
    confidence += 3;
  }

  communication = clamp(communication);
  technical = clamp(technical);
  problemSolving = clamp(problemSolving);
  confidence = clamp((communication + problemSolving + avg) / 3);

  const overall = clamp(
    communication * 0.25 +
      technical * 0.25 +
      problemSolving * 0.25 +
      confidence * 0.25
  );

  const strengths = [];
  const improvements = [];

  if (communication >= 75) {
    strengths.push("Strong verbal expression");
  } else {
    improvements.push("Improve answer structure and speaking confidence");
  }

  if (technical >= 75) {
    strengths.push("Good technical depth");
  } else {
    improvements.push("Strengthen technical concepts with examples");
  }

  if (problemSolving >= 75) {
    strengths.push("Good logical thinking");
  } else {
    improvements.push("Explain your approach step-by-step");
  }

  if (confidence >= 75) {
    strengths.push("Confident response style");
  } else {
    improvements.push("Practice answering with more confidence");
  }

  let recommendation = "Needs more guided practice";
  let readiness_label = "Needs Focus";

  if (overall >= 85) {
    recommendation = "Excellent performance. You are interview ready";
    readiness_label = "Excellent";
  } else if (overall >= 75) {
    recommendation = "Interview ready with minor improvements";
    readiness_label = "Interview Ready";
  } else if (overall >= 60) {
    recommendation = "Almost ready. Improve weak areas with regular practice";
    readiness_label = "Improving";
  }

  const feedback = `Your mock interview score is ${overall.toFixed(
    2
  )}/100. Focus on structured answers, relevant examples, technical clarity, and confidence.`;

  return {
    confidence_score: Number(confidence.toFixed(2)),
    technical_score: Number(technical.toFixed(2)),
    communication_score: Number(communication.toFixed(2)),
    problem_solving_score: Number(problemSolving.toFixed(2)),
    overall_score: Number(overall.toFixed(2)),
    readiness_label,
    feedback,
    strengths: strengths.length
      ? [...new Set(strengths)].join(", ")
      : "Good effort",
    improvements: improvements.length
      ? [...new Set(improvements)].join(", ")
      : "Maintain consistency and practice more questions",
    recommendation,
  };
}

module.exports = { calculateResponseScore, summarizeAttempt };