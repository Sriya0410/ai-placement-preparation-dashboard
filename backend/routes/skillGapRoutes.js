const express = require("express");

const router = express.Router();

const auth = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const {
  getStudentSkillGap,
  getAdminSkillGap,
} = require("../controllers/skillGapController");

const studentAccess = [
  "STUDENT",
  "ADMIN",
  "student",
  "admin",
  "Student",
  "Admin",
  "USER",
  "user",
];

const adminAccess = ["ADMIN", "admin", "Admin"];

router.get(
  "/student",
  auth,
  allowRoles(...studentAccess),
  getStudentSkillGap
);

router.get(
  "/admin",
  auth,
  allowRoles(...adminAccess),
  getAdminSkillGap
);

module.exports = router;