function clamp(value, min = 0, max = 100) {
  const num = Number(value || 0);
  if (Number.isNaN(num)) return min;
  return Math.max(min, Math.min(max, num));
}

function countFillerWords(text = "") {
  const fillers = [
    "um",
    "uh",
    "like",
    "you know",
    "actually",
    "basically",
    "so",
    "i mean",
    "okay",
    "right",
  ];

  const lower = String(text || "").toLowerCase();

  return fillers.reduce((acc, item) => {
    const escaped = item.replace(/ /g, "\\s+");
    const regex = new RegExp(`\\b${escaped}\\b`, "g");
    const matches = lower.match(regex);
    return acc + (matches ? matches.length : 0);
  }, 0);
}

function sentenceCount(text = "") {
  const parts = String(text || "")
    .split(/[.!?]+/)
    .map((x) => x.trim())
    .filter(Boolean);

  return parts.length || 1;
}

function wordCount(text = "") {
  return String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function uniqueWordCount(text = "") {
  return new Set(String(text || "").toLowerCase().match(/[a-zA-Z']+/g) || [])
    .size;
}

function getReadinessLabel(score) {
  if (score >= 85) return "Excellent";
  if (score >= 75) return "Strong";
  if (score >= 60) return "Moderate";
  if (score >= 45) return "Basic";
  return "Needs Improvement";
}

function getDefaultDuration(durationSeconds) {
  const duration = Number(durationSeconds || 120);

  if (Number.isNaN(duration)) return 120;
  if (duration < 30) return 30;
  if (duration > 600) return 600;

  return Math.round(duration);
}

function scoreCommunicationAttempt({ transcript = "", duration_seconds = 120 }) {
  const cleanTranscript = String(transcript || "").trim();
  const finalDuration = getDefaultDuration(duration_seconds);

  const words = wordCount(cleanTranscript);
  const uniqueWords = uniqueWordCount(cleanTranscript);
  const sentences = sentenceCount(cleanTranscript);
  const fillers = countFillerWords(cleanTranscript);

  const avgSentenceLength = words / Math.max(sentences, 1);
  const speakingPace = words > 0 ? (words / finalDuration) * 60 : 0;
  const lexicalVariety = words > 0 ? uniqueWords / words : 0;

  let confidence = 45;
  if (words >= 40) confidence += 10;
  if (words >= 80) confidence += 15;
  if (words >= 120) confidence += 8;
  if (fillers <= 3) confidence += 10;
  if (fillers > 6) confidence -= 8;
  if (fillers > 10) confidence -= 10;

  let clarity = 45;
  if (avgSentenceLength >= 8 && avgSentenceLength <= 18) clarity += 20;
  if (avgSentenceLength > 18 && avgSentenceLength <= 25) clarity += 8;
  if (avgSentenceLength > 25) clarity -= 8;
  if (sentences >= 3) clarity += 10;
  if (sentences >= 5) clarity += 5;

  let grammar = 50;
  if (/[A-Z]/.test(cleanTranscript)) grammar += 6;
  if (/[.!?]/.test(cleanTranscript)) grammar += 10;
  if (/,/.test(cleanTranscript)) grammar += 4;
  if (words >= 50) grammar += 8;
  if (words < 20) grammar -= 15;

  let fluency = 45;
  if (speakingPace >= 80 && speakingPace <= 160) fluency += 22;
  if (speakingPace >= 60 && speakingPace < 80) fluency += 10;
  if (speakingPace > 160 && speakingPace <= 190) fluency += 8;
  if (speakingPace < 50 || speakingPace > 200) fluency -= 10;
  if (fillers <= 4) fluency += 10;
  if (fillers > 8) fluency -= 8;

  let vocabulary = 45;
  if (lexicalVariety >= 0.6) vocabulary += 22;
  else if (lexicalVariety >= 0.45) vocabulary += 15;
  else if (lexicalVariety >= 0.35) vocabulary += 8;

  if (words >= 80) vocabulary += 8;
  if (words >= 120) vocabulary += 5;

  const professionalWords = [
    "developed",
    "implemented",
    "designed",
    "managed",
    "collaborated",
    "optimized",
    "problem",
    "solution",
    "project",
    "technology",
    "team",
    "responsibility",
    "learning",
    "improve",
    "skills",
    "experience",
    "goal",
    "career",
  ];

  const lowerTranscript = cleanTranscript.toLowerCase();
  const professionalWordHits = professionalWords.filter((word) =>
    lowerTranscript.includes(word)
  ).length;

  if (professionalWordHits >= 4) vocabulary += 8;
  else if (professionalWordHits >= 2) vocabulary += 4;

  confidence = clamp(confidence);
  clarity = clamp(clarity);
  grammar = clamp(grammar);
  fluency = clamp(fluency);
  vocabulary = clamp(vocabulary);

  const overall = clamp(
    confidence * 0.2 +
      clarity * 0.22 +
      grammar * 0.18 +
      fluency * 0.2 +
      vocabulary * 0.2
  );

  const strengths = [];
  const improvements = [];

  if (confidence >= 75) {
    strengths.push("Good speaking confidence");
  } else {
    improvements.push("Speak with more confidence and maintain a clear structure");
  }

  if (clarity >= 75) {
    strengths.push("Ideas are clearly presented");
  } else {
    improvements.push("Use shorter and well-structured sentences");
  }

  if (grammar >= 75) {
    strengths.push("Good grammar and sentence construction");
  } else {
    improvements.push("Improve grammar, punctuation, and complete sentence formation");
  }

  if (fluency >= 75) {
    strengths.push("Natural speaking flow");
  } else {
    improvements.push("Reduce pauses and filler words while speaking");
  }

  if (vocabulary >= 75) {
    strengths.push("Strong vocabulary range");
  } else {
    improvements.push("Use more varied and professional words");
  }

  if (words < 50) {
    improvements.push("Give a longer answer with examples for better scoring");
  }

  if (words >= 80 && words <= 160) {
    strengths.push("Answer length is suitable for interview-style communication");
  }

  const readinessLabel = getReadinessLabel(overall);

  const feedback = [
    `You wrote ${words} words for a ${finalDuration}-second practice response.`,
    `Detected ${fillers} filler word${fillers === 1 ? "" : "s"}.`,
    `Your speaking pace is ${speakingPace.toFixed(1)} words per minute.`,
    `Your communication readiness is ${readinessLabel}.`,
  ].join(" ");

  return {
    confidence_score: Number(confidence.toFixed(2)),
    clarity_score: Number(clarity.toFixed(2)),
    grammar_score: Number(grammar.toFixed(2)),
    fluency_score: Number(fluency.toFixed(2)),
    vocabulary_score: Number(vocabulary.toFixed(2)),
    overall_score: Number(overall.toFixed(2)),
    readiness_label: readinessLabel,
    word_count: words,
    filler_count: fillers,
    speaking_pace: Number(speakingPace.toFixed(2)),
    duration_seconds: finalDuration,
    feedback,
    strengths: strengths.length
      ? [...new Set(strengths)].join(", ")
      : "Good effort. Keep practicing regularly",
    improvements: improvements.length
      ? [...new Set(improvements)].join(", ")
      : "Maintain consistency and practice with different topics",
  };
}

module.exports = { scoreCommunicationAttempt };