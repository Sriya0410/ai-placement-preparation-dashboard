const express = require("express");
const router = express.Router();

const {
  addScores,
  getProfile,
  updateProfile,
  changePassword,
} = require("../controllers/studentController");
const authMiddleware = require("../middleware/authMiddleware");

router.post("/scores", addScores);
router.get("/profile/:userId", getProfile);
router.put("/profile/:userId", updateProfile);
router.put("/change-password", authMiddleware, changePassword);

module.exports = router;