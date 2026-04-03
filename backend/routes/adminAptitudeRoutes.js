const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const {
  getAllAptitudeQuestions,
  createAptitudeQuestion,
  updateAptitudeQuestion,
  deleteAptitudeQuestion,
  toggleAptitudeQuestionStatus,
} = require("../controllers/adminAptitudeController");

router.get("/", authMiddleware, getAllAptitudeQuestions);
router.post("/", authMiddleware, createAptitudeQuestion);
router.put("/:id", authMiddleware, updateAptitudeQuestion);
router.delete("/:id", authMiddleware, deleteAptitudeQuestion);
router.patch("/:id/toggle", authMiddleware, toggleAptitudeQuestionStatus);

module.exports = router;