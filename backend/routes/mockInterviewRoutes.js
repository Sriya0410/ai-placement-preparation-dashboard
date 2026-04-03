const express = require("express");
const router = express.Router();

const controller = require("../controllers/mockInterviewController");
const auth = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

router.post(
  "/start",
  auth,
  allowRoles("STUDENT", "ADMIN", "student", "admin"),
  controller.startMockInterview
);

router.post(
  "/submit",
  auth,
  allowRoles("STUDENT", "ADMIN", "student", "admin"),
  controller.submitMockInterview
);

router.get(
  "/my-attempts",
  auth,
  allowRoles("STUDENT", "ADMIN", "student", "admin"),
  controller.getMyMockInterviews
);

router.get(
  "/my-attempts/:id",
  auth,
  allowRoles("STUDENT", "ADMIN", "student", "admin"),
  controller.getMockInterviewDetails
);

router.get(
  "/admin/results",
  auth,
  allowRoles("ADMIN", "admin"),
  controller.getAdminMockResults
);

module.exports = router;