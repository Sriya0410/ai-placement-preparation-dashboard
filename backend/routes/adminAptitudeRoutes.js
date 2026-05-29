const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  getAllAptitudeQuestions,
  createAptitudeQuestion,
  updateAptitudeQuestion,
  deleteAptitudeQuestion,
  toggleAptitudeQuestionStatus,
  getAdminAptitudeSubmissions,
  getAdminAptitudeSubmissionById,
} = require("../controllers/adminAptitudeController");

/*
|--------------------------------------------------------------------------
| Admin Aptitude Question Management
|--------------------------------------------------------------------------
*/

router.get("/", authMiddleware, getAllAptitudeQuestions);
router.post("/", authMiddleware, createAptitudeQuestion);
router.put("/:id", authMiddleware, updateAptitudeQuestion);
router.delete("/:id", authMiddleware, deleteAptitudeQuestion);
router.patch("/:id/toggle", authMiddleware, toggleAptitudeQuestionStatus);

/*
|--------------------------------------------------------------------------
| Admin Aptitude Submissions
|--------------------------------------------------------------------------
*/

router.get("/submissions/all", authMiddleware, getAdminAptitudeSubmissions);
router.get(
  "/submissions/:testId",
  authMiddleware,
  getAdminAptitudeSubmissionById
);

module.exports = router;