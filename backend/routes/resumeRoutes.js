const express = require("express");
const multer = require("multer");

const router = express.Router();

const controller = require("../controllers/resumeController");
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

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const allowedMimeTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
    ];

    if (allowedMimeTypes.includes(file.mimetype)) {
      return cb(null, true);
    }

    return cb(new Error("Only PDF, DOC, and DOCX files are allowed"));
  },
});

/*
|--------------------------------------------------------------------------
| Student Resume Routes
|--------------------------------------------------------------------------
*/

router.get(
  "/my",
  auth,
  allowRoles(...studentAccess),
  controller.getMyResume
);

router.post(
  "/save",
  auth,
  allowRoles(...studentAccess),
  controller.saveMyResume
);

router.post(
  "/analyze",
  auth,
  allowRoles(...studentAccess),
  controller.analyzeMyResume
);

router.post(
  "/upload-analyze",
  auth,
  allowRoles(...studentAccess),
  upload.single("resume"),
  controller.uploadAndAnalyzeResume
);

router.get(
  "/my-score",
  auth,
  allowRoles(...studentAccess),
  controller.getMyResumeScore
);

router.get(
  "/templates",
  auth,
  allowRoles(...studentAccess),
  controller.getResumeTemplates
);

router.put(
  "/template",
  auth,
  allowRoles(...studentAccess),
  controller.updateMyResumeTemplate
);

/*
|--------------------------------------------------------------------------
| Admin Resume Routes
|--------------------------------------------------------------------------
*/

router.get(
  "/admin/list",
  auth,
  allowRoles(...adminAccess),
  controller.getAdminResumeList
);

router.get(
  "/admin/analytics",
  auth,
  allowRoles(...adminAccess),
  controller.getAdminResumeAnalytics
);

router.get(
  "/admin/:id",
  auth,
  allowRoles(...adminAccess),
  controller.getAdminResumeById
);

module.exports = router;