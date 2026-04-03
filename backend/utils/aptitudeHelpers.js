function formatDateTime(date) {
  return new Date(date).toISOString().slice(0, 19).replace("T", " ");
}

function addMinutes(date, minutes) {
  return new Date(new Date(date).getTime() + Number(minutes) * 60000);
}

function getRemainingSeconds(endTime) {
  const now = Date.now();
  const end = new Date(endTime).getTime();
  return Math.max(Math.floor((end - now) / 1000), 0);
}

function normalizeOption(option) {
  if (!option) return null;
  const normalized = String(option).trim().toUpperCase();
  return ["A", "B", "C", "D"].includes(normalized) ? normalized : null;
}

function calculateAnswerMarks(question, selectedOption) {
  const isCorrect = String(question.correct_option).toUpperCase() === selectedOption;
  const marks = Number(question.marks || 0);
  const negativeMarks = Number(question.negative_marks || 0);

  return {
    isCorrect: isCorrect ? 1 : 0,
    marksObtained: isCorrect ? marks : -negativeMarks,
  };
}

module.exports = {
  formatDateTime,
  addMinutes,
  getRemainingSeconds,
  normalizeOption,
  calculateAnswerMarks,
};