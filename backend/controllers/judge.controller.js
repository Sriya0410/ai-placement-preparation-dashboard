const judgeService = require("../services/judge.service");

async function runCode(req, res) {
  try {
    console.log("RUN REQUEST BODY:", req.body);

    const problemId = Number(req.body.problemId || req.body.problem_id);
    const language = req.body.language;
    const code = req.body.code || req.body.source_code;
    const customInput = req.body.customInput ?? req.body.stdin ?? "";

    if (!problemId || Number.isNaN(problemId)) {
      return res.status(400).json({
        success: false,
        message: "Valid problemId is required",
      });
    }

    if (!language || !String(language).trim()) {
      return res.status(400).json({
        success: false,
        message: "language is required",
      });
    }

    if (!code || !String(code).trim()) {
      return res.status(400).json({
        success: false,
        message: "source code is required",
      });
    }

    const result = await judgeService.runCode(
      problemId,
      language,
      code,
      customInput
    );

    return res.json({
      success: true,
      message: "Code executed successfully",
      data: result,
    });
  } catch (error) {
    console.error("RUN CODE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to run code",
    });
  }
}

async function submitCode(req, res) {
  try {
    console.log("SUBMIT REQUEST BODY:", req.body);
    console.log("REQ USER:", req.user);

    const problemId = Number(req.body.problem_id || req.body.problemId);
    const language = req.body.language;
    const code = req.body.source_code || req.body.code;

    const userId = Number(req.user?.id); // ✅ ONLY from token

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    if (!problemId || Number.isNaN(problemId)) {
      return res.status(400).json({
        success: false,
        message: "Valid problemId is required",
      });
    }

    const result = await judgeService.submitCode(
      problemId,
      userId,
      language,
      code
    );

    return res.json({
      success: true,
      message: "Code submitted successfully",
      data: result,
    });
  } catch (error) {
    console.error("SUBMIT CODE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to submit code",
    });
  }
}

module.exports = {
  runCode,
  submitCode,
};