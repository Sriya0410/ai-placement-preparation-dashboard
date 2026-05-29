const express = require("express");

const router = express.Router();

const auth = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const {
  getAdminCodingSubmissions,
  getAdminCodingSubmissionById,
} = require("../controllers/adminCodingSubmissionController");

const adminAccess = ["ADMIN", "admin", "Admin"];

router.get(
  "/",
  auth,
  allowRoles(...adminAccess),
  getAdminCodingSubmissions
);

router.get(
  "/:id",
  auth,
  allowRoles(...adminAccess),
  getAdminCodingSubmissionById
);

module.exports = router;