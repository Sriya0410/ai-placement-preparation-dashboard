const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const {
  getAptitudeQuestions,
  startAptitudeTest,
  getTestQuestions,
  saveAnswer,
  submitTest,
  getTestResult,
  getMyAptitudeHistory,
  getLatestAptitudeScore,
} = require("../controllers/aptitudeController");

router.get("/questions", authMiddleware, getAptitudeQuestions);
router.post("/start", authMiddleware, startAptitudeTest);
router.get("/test/:testId", authMiddleware, getTestQuestions);
router.put("/test/:testId/answer/:questionId", authMiddleware, saveAnswer);
router.post("/test/:testId/submit", authMiddleware, submitTest);
router.get("/test/:testId/result", authMiddleware, getTestResult);
router.get("/history", authMiddleware, getMyAptitudeHistory);
router.get("/latest-score", authMiddleware, getLatestAptitudeScore);

module.exports = router;