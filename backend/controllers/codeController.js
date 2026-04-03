const pool = require("../config/db");
const { runCode, submitCode } = require("../services/judge.service");

exports.runCodeController = async (req, res) => {
  try {
    const { problemId, language, code, customInput } = req.body;

    if (!problemId || !language || !code) {
      return res.status(400).json({
        success: false,
        message: "problemId, language and code are required",
      });
    }

    const result = await runCode(problemId, language, code, customInput || "");

    return res.status(200).json({
      success: true,
      message: "Code executed successfully",
      data: result,
    });
  } catch (error) {
    console.error("RUN CODE CONTROLLER ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to run code",
    });
  }
};

exports.submitCodeController = async (req, res) => {
  try {
    const { problemId, userId, language, code } = req.body;

    if (!problemId || !userId || !language || !code) {
      return res.status(400).json({
        success: false,
        message: "problemId, userId, language and code are required",
      });
    }

    const result = await submitCode(problemId, userId, language, code);

    return res.status(201).json({
      success: true,
      message: "Code submitted successfully",
      data: result,
    });
  } catch (error) {
    console.error("SUBMIT CODE CONTROLLER ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to submit code",
    });
  }
};

exports.getCodingPracticeStats = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "userId is required",
      });
    }

    const [solvedRows] = await pool.query(
      `
      SELECT COUNT(DISTINCT problem_id) AS solvedCount
      FROM problem_submissions
      WHERE user_id = ? AND verdict = 'Accepted'
      `,
      [userId]
    );

    const [totalRows] = await pool.query(
      `
      SELECT COUNT(*) AS totalProblems
      FROM problems
      `
    );

    const solvedCount = Number(solvedRows[0]?.solvedCount || 0);
    const totalProblems = Number(totalRows[0]?.totalProblems || 0);

    const overallScore =
      totalProblems > 0
        ? Number(((solvedCount / totalProblems) * 100).toFixed(2))
        : 0;

    return res.status(200).json({
      success: true,
      data: {
        solvedCount,
        totalProblems,
        overallScore,
      },
    });
  } catch (error) {
    console.error("GET CODING PRACTICE STATS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch coding practice stats",
    });
  }
};