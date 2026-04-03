const express = require("express");
const router = express.Router();

const controller = require("../controllers/resumeController");
const auth = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

router.get("/my", auth, allowRoles("STUDENT", "ADMIN", "student", "admin"), controller.getMyResume);
router.post("/save", auth, allowRoles("STUDENT", "ADMIN", "student", "admin"), controller.saveMyResume);
router.post("/analyze", auth, allowRoles("STUDENT", "ADMIN", "student", "admin"), controller.analyzeMyResume);
router.get("/my-score", auth, allowRoles("STUDENT", "ADMIN", "student", "admin"), controller.getMyResumeScore);

router.get("/admin/list", auth, allowRoles("ADMIN", "admin"), controller.getAdminResumeList);
router.get("/admin/analytics", auth, allowRoles("ADMIN", "admin"), controller.getAdminResumeAnalytics);

module.exports = router;