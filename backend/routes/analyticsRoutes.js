const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const {
  getStudentAnalytics,
  getAdminAnalytics,
} = require("../controllers/analyticsController");

const studentAccess = [
  "STUDENT",
  "student",
  "Student",
  "USER",
  "user",
  "ADMIN",
  "admin",
  "Admin",
];

const adminAccess = ["ADMIN", "admin", "Admin"];

router.get(
  "/student",
  authMiddleware,
  allowRoles(...studentAccess),
  getStudentAnalytics
);

router.get(
  "/admin",
  authMiddleware,
  allowRoles(...adminAccess),
  getAdminAnalytics
);

module.exports = router;