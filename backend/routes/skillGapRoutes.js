const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const {
  getStudentSkillGap,
  getAdminSkillGap,
} = require("../controllers/skillGapController");

router.get("/student", authMiddleware, getStudentSkillGap);
router.get("/admin", authMiddleware, getAdminSkillGap);

module.exports = router;