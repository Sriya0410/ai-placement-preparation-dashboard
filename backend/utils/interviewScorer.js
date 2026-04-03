function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function calculateResponseScore(question, answerText = "") {
  const answer = answerText.trim();
  const words = answer.split(/\s+/).filter(Boolean).length;

  let score = 40;

  if (words >= 25) score += 15;
  if (words >= 60) score += 15;
  if (words >= 120) score += 10;

  if (question && question.sample_answer) {
    const keywords = question.sample_answer
      .toLowerCase()
      .split(/[^a-zA-Z]+/)
      .filter((w) => w.length > 4);

    const answerLower = answer.toLowerCase();
    const matched = keywords.filter((k) => answerLower.includes(k)).length;

    if (keywords.length) {
      score += Math.min(20, (matched / keywords.length) * 25);
    }
  }

  if (question && question.expected_points) {
    const points = question.expected_points
      .toLowerCase()
      .split(/[,\n]+/)
      .map((x) => x.trim())
      .filter(Boolean);

    const answerLower = answer.toLowerCase();
    const matchedPoints = points.filter((p) => answerLower.includes(p.toLowerCase())).length;

    if (points.length) {
      score += Math.min(20, (matchedPoints / points.length) * 20);
    }
  }

  return clamp(Number(score.toFixed(2)));
}

function summarizeAttempt(mode, responseScores = []) {
  const total = responseScores.length;
  const avg = total ? responseScores.reduce((a, b) => a + b, 0) / total : 0;

  const communication = clamp(avg + (mode === "HR" ? 5 : 0));
  const technical = clamp(avg + (mode === "TECHNICAL" ? 5 : 0));
  const problemSolving = clamp(mode === "TECHNICAL" ? avg + 8 : avg);
  const overall = clamp((communication + technical + problemSolving) / 3);

  const strengths = [];
  const improvements = [];

  if (communication >= 75) strengths.push("Strong verbal expression");
  else improvements.push("Improve answer structure and speaking confidence");

  if (technical >= 75) strengths.push("Good technical depth");
  else improvements.push("Strengthen technical concepts and examples");

  if (problemSolving >= 75) strengths.push("Good logical thinking");
  else improvements.push("Explain approach in a more structured way");

  let recommendation = "Needs more guided practice";
  if (overall >= 80) recommendation = "Interview ready";
  else if (overall >= 65) recommendation = "Almost ready with moderate improvement";

  const feedback = `Your mock interview score is ${overall.toFixed(
    2
  )}. Focus on structured answers, relevant examples, and confidence.`;

  return {
    confidence_score: Number(clamp((communication + overall) / 2).toFixed(2)),
    technical_score: Number(technical.toFixed(2)),
    communication_score: Number(communication.toFixed(2)),
    problem_solving_score: Number(problemSolving.toFixed(2)),
    overall_score: Number(overall.toFixed(2)),
    feedback,
    strengths: strengths.join(", "),
    improvements: improvements.join(", "),
    recommendation
  };
}

module.exports = { calculateResponseScore, summarizeAttempt };