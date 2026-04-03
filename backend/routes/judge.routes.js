const express = require("express");
const router = express.Router();

const {
  runCodeController,
  submitCodeController,
  getCodingPracticeStats,
} = require("../controllers/codeController");

router.post("/run", runCodeController);
router.post("/submit", submitCodeController);
router.get("/stats/:userId", getCodingPracticeStats);

module.exports = router;