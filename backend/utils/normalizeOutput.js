function normalizeOutput(value) {
  return String(value || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .trim();
}

function normalizeUnorderedLines(value) {
  return String(value || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .sort()
    .join("\n")
    .trim();
}

module.exports = {
  normalizeOutput,
  normalizeUnorderedLines,
};