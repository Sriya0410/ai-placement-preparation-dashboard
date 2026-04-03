const pool = require("../config/db");
const {
  normalizeOutput,
  normalizeUnorderedLines,
} = require("../utils/normalizeOutput");
const { executeCode } = require("./piston.service");

async function getProblemMeta(problemId) {
  const [[problem]] = await pool.query(
    `SELECT id, time_limit_ms, memory_limit_kb, judge_type
     FROM problems
     WHERE id = ?`,
    [problemId]
  );

  if (!problem) {
    throw new Error("Problem not found");
  }

  return {
    ...problem,
    time_limit_ms: problem.time_limit_ms ?? 2000,
    memory_limit_kb: problem.memory_limit_kb ?? 262144,
    judge_type: problem.judge_type || "trimmed",
  };
}

async function getSampleCases(problemId) {
  const [rows] = await pool.query(
    `SELECT id, problem_id, input_data, expected_output, is_sample, is_hidden
     FROM problem_test_cases
     WHERE problem_id = ? AND is_sample = 1
     ORDER BY id ASC`,
    [problemId]
  );

  return rows;
}

async function getAllCases(problemId) {
  const [rows] = await pool.query(
    `SELECT id, problem_id, input_data, expected_output, is_sample, is_hidden
     FROM problem_test_cases
     WHERE problem_id = ?
     ORDER BY id ASC`,
    [problemId]
  );

  return rows;
}

function compareOutputs(actualRaw, expectedRaw, judgeType = "trimmed") {
  const actual = String(actualRaw || "");
  const expected = String(expectedRaw || "");

  switch (judgeType) {
    case "exact":
      return actual === expected;
    case "unordered_lines":
      return normalizeUnorderedLines(actual) === normalizeUnorderedLines(expected);
    case "trimmed":
    default:
      return normalizeOutput(actual) === normalizeOutput(expected);
  }
}

function buildJudgedResult(execResult, expectedOutput, problem) {
  const compileError = execResult?.compile?.stderr || "";
  if (compileError) {
    return {
      verdict: "Compile Error",
      stdout: execResult?.run?.stdout || "",
      stderr: compileError,
      passed: false,
      execution_time_ms: execResult?.run?.time ?? null,
      memory_used_kb: execResult?.run?.memory ?? null,
    };
  }

  const statusId = execResult?.status?.id;
  const stderr = execResult?.run?.stderr || "";

  if (statusId === 5) {
    return {
      verdict: "Time Limit Exceeded",
      stdout: execResult?.run?.stdout || "",
      stderr: stderr || "Time Limit Exceeded",
      passed: false,
      execution_time_ms: execResult?.run?.time ?? null,
      memory_used_kb: execResult?.run?.memory ?? null,
    };
  }

  if (statusId && statusId !== 3 && statusId !== 4) {
    return {
      verdict: "Runtime Error",
      stdout: execResult?.run?.stdout || "",
      stderr: stderr || execResult?.status?.description || "Runtime Error",
      passed: false,
      execution_time_ms: execResult?.run?.time ?? null,
      memory_used_kb: execResult?.run?.memory ?? null,
    };
  }

  const actual = execResult?.run?.stdout || "";
  const matched = compareOutputs(actual, expectedOutput || "", problem.judge_type);

  if (!matched) {
    return {
      verdict: "Wrong Answer",
      stdout: actual,
      stderr: execResult?.run?.stderr || "",
      passed: false,
      execution_time_ms: execResult?.run?.time ?? null,
      memory_used_kb: execResult?.run?.memory ?? null,
    };
  }

  return {
    verdict: "Accepted",
    stdout: actual,
    stderr: execResult?.run?.stderr || "",
    passed: true,
    execution_time_ms: execResult?.run?.time ?? null,
    memory_used_kb: execResult?.run?.memory ?? null,
  };
}

async function runCode(problemId, language, code, customInput = "") {
  if (!problemId || !language || !code) {
    throw new Error("problemId, language and code are required");
  }

  const problem = await getProblemMeta(problemId);

  if (String(customInput || "").trim()) {
    const execResult = await executeCode({
      language,
      code,
      stdin: customInput,
    });

    return {
      mode: "run",
      type: "custom",
      verdict: execResult?.status?.description || "Executed",
      stdout: execResult?.run?.stdout || "",
      stderr:
        execResult?.compile?.stderr ||
        execResult?.run?.stderr ||
        "",
      execution_time_ms: execResult?.run?.time ?? null,
      memory_used_kb: execResult?.run?.memory ?? null,
    };
  }

  const cases = await getSampleCases(problemId);

  if (!cases.length) {
    throw new Error("No sample test cases found for this problem");
  }

  const results = [];

  for (const tc of cases) {
    const execResult = await executeCode({
      language,
      code,
      stdin: tc.input_data || "",
    });

    const judged = buildJudgedResult(execResult, tc.expected_output, problem);

    results.push({
      test_case_id: tc.id,
      verdict: judged.verdict,
      input_data: tc.input_data,
      expected_output: tc.expected_output,
      actual_output: judged.stdout,
      stderr: judged.stderr,
      execution_time_ms: judged.execution_time_ms,
      memory_used_kb: judged.memory_used_kb,
    });

    if (judged.verdict !== "Accepted") {
      break;
    }
  }

  const finalVerdict =
    results.every((r) => r.verdict === "Accepted")
      ? "Accepted"
      : results.find((r) => r.verdict !== "Accepted")?.verdict || "Accepted";

  return {
    mode: "run",
    type: "sample",
    verdict: finalVerdict,
    results,
  };
}

async function submitCode(problemId, userId, language, code) {
  if (!problemId || !userId || !language || !code) {
    throw new Error("problemId, userId, language and code are required");
  }

  const problem = await getProblemMeta(problemId);
  const cases = await getAllCases(problemId);

  if (!cases.length) {
    throw new Error("No test cases found for this problem");
  }

  let passedCount = 0;
  const totalCount = cases.length;
  let finalVerdict = "Accepted";
  let lastStdout = "";
  let lastStderr = "";
  let failedTestCaseId = null;
  let executionTimeMs = null;
  let memoryUsedKb = null;

  for (const tc of cases) {
    const execResult = await executeCode({
      language,
      code,
      stdin: tc.input_data || "",
    });

    const judged = buildJudgedResult(execResult, tc.expected_output, problem);

    lastStdout = judged.stdout;
    lastStderr = judged.stderr;
    executionTimeMs = judged.execution_time_ms;
    memoryUsedKb = judged.memory_used_kb;

    if (judged.passed) {
      passedCount += 1;
    } else {
      finalVerdict = judged.verdict;
      failedTestCaseId = tc.id;
      break;
    }
  }

  const errorMessage =
    finalVerdict === "Accepted" ? null : lastStderr || finalVerdict;

  const [result] = await pool.query(
    `INSERT INTO problem_submissions
      (
        problem_id,
        user_id,
        language,
        source_code,
        verdict,
        passed_count,
        total_count,
        stdout,
        stderr,
        error_message,
        execution_time_ms,
        memory_used_kb,
        failed_test_case_id,
        created_at
      )
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
    [
      problemId,
      userId,
      language,
      code,
      finalVerdict,
      passedCount,
      totalCount,
      lastStdout,
      lastStderr,
      errorMessage,
      executionTimeMs,
      memoryUsedKb,
      failedTestCaseId,
    ]
  );

  return {
    submission_id: result.insertId,
    verdict: finalVerdict,
    passed_count: passedCount,
    total_count: totalCount,
    stdout: lastStdout,
    stderr: lastStderr,
    error_message: errorMessage,
    execution_time_ms: executionTimeMs,
    memory_used_kb: memoryUsedKb,
    failed_test_case_id: failedTestCaseId,
  };
}

module.exports = {
  runCode,
  submitCode,
};