function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function countFillerWords(text = "") {
  const fillers = ["um", "uh", "like", "you know", "actually", "basically", "so"];
  const lower = text.toLowerCase();

  return fillers.reduce((acc, item) => {
    const regex = new RegExp(`\\b${item.replace(/ /g, "\\s+")}\\b`, "g");
    const matches = lower.match(regex);
    return acc + (matches ? matches.length : 0);
  }, 0);
}

function sentenceCount(text = "") {
  const parts = text
    .split(/[.!?]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  return parts.length || 1;
}

function wordCount(text = "") {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function uniqueWordCount(text = "") {
  return new Set(text.toLowerCase().match(/[a-zA-Z']+/g) || []).size;
}

function scoreCommunicationAttempt({ transcript = "", duration_seconds = 0 }) {
  const words = wordCount(transcript);
  const uniqueWords = uniqueWordCount(transcript);
  const sentences = sentenceCount(transcript);
  const fillers = countFillerWords(transcript);

  const avgSentenceLength = words / Math.max(sentences, 1);
  const speakingPace = duration_seconds > 0 ? (words / duration_seconds) * 60 : 90;

  let confidence = 55;
  if (words >= 80) confidence += 15;
  if (words >= 140) confidence += 10;
  if (fillers <= 3) confidence += 10;
  if (fillers > 8) confidence -= 10;

  let clarity = 50;
  if (avgSentenceLength >= 8 && avgSentenceLength <= 18) clarity += 20;
  if (avgSentenceLength > 18) clarity -= 5;
  if (sentences >= 4) clarity += 10;

  let grammar = 60;
  if (/[A-Z]/.test(transcript)) grammar += 5;
  if (/[.!?]/.test(transcript)) grammar += 10;
  if (words < 30) grammar -= 10;

  let fluency = 55;
  if (speakingPace >= 90 && speakingPace <= 150) fluency += 20;
  if (speakingPace < 70 || speakingPace > 180) fluency -= 10;
  if (fillers <= 4) fluency += 10;

  let vocabulary = 50;
  const lexicalVariety = words ? uniqueWords / words : 0;
  if (lexicalVariety >= 0.55) vocabulary += 20;
  else if (lexicalVariety >= 0.4) vocabulary += 12;
  if (words >= 100) vocabulary += 10;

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

  if (confidence >= 75) strengths.push("Good speaking confidence");
  else improvements.push("Speak with more confidence and structure");

  if (clarity >= 75) strengths.push("Ideas are clearly presented");
  else improvements.push("Improve clarity by using shorter structured sentences");

  if (grammar >= 75) strengths.push("Good grammar and sentence construction");
  else improvements.push("Work on grammar and complete sentence formation");

  if (fluency >= 75) strengths.push("Natural speaking flow");
  else improvements.push("Reduce pauses and filler words");

  if (vocabulary >= 75) strengths.push("Strong vocabulary range");
  else improvements.push("Use more varied and professional words");

  const feedback = [
    `You spoke ${words} words in ${duration_seconds || 0} seconds.`,
    `Detected ${fillers} filler words.`,
    `Your response shows ${overall >= 75 ? "strong" : overall >= 60 ? "moderate" : "basic"} communication readiness.`
  ].join(" ");

  return {
    confidence_score: Number(confidence.toFixed(2)),
    clarity_score: Number(clarity.toFixed(2)),
    grammar_score: Number(grammar.toFixed(2)),
    fluency_score: Number(fluency.toFixed(2)),
    vocabulary_score: Number(vocabulary.toFixed(2)),
    overall_score: Number(overall.toFixed(2)),
    feedback,
    strengths: strengths.join(", "),
    improvements: improvements.join(", ")
  };
}

module.exports = { scoreCommunicationAttempt };