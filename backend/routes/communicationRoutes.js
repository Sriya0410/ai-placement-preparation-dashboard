const express = require("express");
const router = express.Router();

const controller = require("../controllers/communicationController");
const auth = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

router.post(
  "/submit",
  auth,
  allowRoles("STUDENT", "ADMIN", "student", "admin"),
  controller.submitCommunicationAttempt
);

router.get(
  "/my-attempts",
  auth,
  allowRoles("STUDENT", "ADMIN", "student", "admin"),
  controller.getMyCommunicationAttempts
);

router.get(
  "/summary",
  auth,
  allowRoles("STUDENT", "ADMIN", "student", "admin"),
  controller.getCommunicationSummary
);

router.get(
  "/admin/results",
  auth,
  allowRoles("ADMIN", "admin"),
  controller.getAdminCommunicationResults
);

module.exports = router;