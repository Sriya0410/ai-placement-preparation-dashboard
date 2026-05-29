const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { getAssessmentAutofill } = require("../controllers/assessmentController");

/*
|--------------------------------------------------------------------------
| Placement Readiness Routes
|--------------------------------------------------------------------------
| Purpose:
| These routes fetch auto-filled readiness inputs for the logged-in student.
|
| Auto-filled data includes:
| - Coding Practice Score
| - Aptitude Test Score
| - Resume ATS Score
| - Communication Skill Score
|--------------------------------------------------------------------------
*/

/**
 * Old route - keep this so existing frontend code will not break.
 * GET /api/assessment/autofill
 */
router.get("/autofill", authMiddleware, getAssessmentAutofill);

/**
 * New unique route.
 * GET /api/assessment/placement-readiness/autofill
 */
router.get(
  "/placement-readiness/autofill",
  authMiddleware,
  getAssessmentAutofill
);

/**
 * More readable professional route.
 * GET /api/assessment/student-readiness/inputs
 */
router.get(
  "/student-readiness/inputs",
  authMiddleware,
  getAssessmentAutofill
);

module.exports = router;