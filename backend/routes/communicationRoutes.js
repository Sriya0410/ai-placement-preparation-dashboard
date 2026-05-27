const express = require("express");

const router = express.Router();

const controller = require("../controllers/communicationController");
const auth = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const studentAccess = ["STUDENT", "ADMIN", "student", "admin"];
const adminAccess = ["ADMIN", "admin"];

router.post(
  "/submit",
  auth,
  allowRoles(...studentAccess),
  controller.submitCommunicationAttempt
);

router.get(
  "/my-attempts",
  auth,
  allowRoles(...studentAccess),
  controller.getMyCommunicationAttempts
);

router.get(
  "/summary",
  auth,
  allowRoles(...studentAccess),
  controller.getCommunicationSummary
);

router.get(
  "/admin/results",
  auth,
  allowRoles(...adminAccess),
  controller.getAdminCommunicationResults
);

module.exports = router;