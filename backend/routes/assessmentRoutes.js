const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { getAssessmentAutofill } = require("../controllers/assessmentController");

router.get("/autofill", authMiddleware, getAssessmentAutofill);

module.exports = router;