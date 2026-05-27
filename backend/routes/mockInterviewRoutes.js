const express = require("express");

const router = express.Router();

const controller = require("../controllers/mockInterviewController");
const auth = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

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

router.post(
  "/start",
  auth,
  allowRoles(...studentAccess),
  controller.startMockInterview
);

router.post(
  "/submit",
  auth,
  allowRoles(...studentAccess),
  controller.submitMockInterview
);

router.get(
  "/my-attempts",
  auth,
  allowRoles(...studentAccess),
  controller.getMyMockInterviews
);

router.get(
  "/my-attempts/:id",
  auth,
  allowRoles(...studentAccess),
  controller.getMockInterviewDetails
);

router.get(
  "/admin/results",
  auth,
  allowRoles(...adminAccess),
  controller.getAdminMockResults
);

module.exports = router;