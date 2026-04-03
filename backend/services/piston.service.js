const axios = require("axios");

const JUDGE0_URL =
  "https://judge0-ce.p.rapidapi.com/submissions?base64_encoded=false&wait=true";

function getHeaders() {
  const apiKey = process.env.JUDGE0_API_KEY;

  if (!apiKey) {
    throw new Error("JUDGE0_API_KEY is missing in .env");
  }

  return {
    "Content-Type": "application/json",
    "X-RapidAPI-Key": apiKey,
    "X-RapidAPI-Host": "judge0-ce.p.rapidapi.com",
  };
}

function getLanguageId(lang) {
  const map = {
    python: 71,
    c: 50,
    cpp: 54,
    java: 62,
  };

  const normalized = String(lang || "").trim().toLowerCase();
  const id = map[normalized];

  if (!id) {
    throw new Error(`Unsupported language: ${lang}`);
  }

  return id;
}

async function executeCode({ language, code, stdin = "" }) {
  try {
    const payload = {
      source_code: String(code || ""),
      language_id: getLanguageId(language),
      stdin: String(stdin || ""),
    };

    const res = await axios.post(JUDGE0_URL, payload, {
      headers: getHeaders(),
      timeout: 60000,
    });

    const result = res.data;

    return {
      judge0: result,
      run: {
        stdout: result.stdout || "",
        stderr: result.stderr || "",
        code: result.status?.id === 3 ? 0 : 1,
        time: result.time ? Math.round(Number(result.time) * 1000) : null,
        memory: result.memory ?? null,
      },
      compile: {
        code: result.compile_output ? 1 : 0,
        stderr: result.compile_output || "",
      },
      status: {
        id: result.status?.id ?? null,
        description: result.status?.description || "",
      },
    };
  } catch (error) {
    console.error("JUDGE0 ERROR RAW:", error?.response?.data || error.message);

    throw new Error(
      error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.response?.data?.status?.description ||
        "Judge0 execution failed"
    );
  }
}

module.exports = { executeCode };