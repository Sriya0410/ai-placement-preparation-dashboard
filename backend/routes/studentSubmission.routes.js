const express = require("express");
const router = express.Router();
const {
  getStudentProblemSubmissions,
  getRecentProblemSubmissions,
  getSubmissionById,
} = require("../controllers/studentSubmission.controller");

router.get("/submissions/:userId/:problemId", getStudentProblemSubmissions);
router.get("/submissions/problem/:problemId", getRecentProblemSubmissions);
router.get("/submission/:submissionId", getSubmissionById);

module.exports = router;