const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const {
  getStudentAnalytics,
  getAdminAnalytics,
} = require("../controllers/analyticsController");

router.get("/student", authMiddleware, getStudentAnalytics);
router.get("/admin", authMiddleware, getAdminAnalytics);

module.exports = router;