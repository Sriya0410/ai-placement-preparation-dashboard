const express = require("express");
const router = express.Router();

const controller = require("../controllers/interviewQuestionController");
const auth = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

router.get("/", auth, controller.getQuestions);

router.post(
  "/",
  auth,
  allowRoles("ADMIN", "admin"),
  controller.createQuestion
);

router.put(
  "/:id",
  auth,
  allowRoles("ADMIN", "admin"),
  controller.updateQuestion
);

router.delete(
  "/:id",
  auth,
  allowRoles("ADMIN", "admin"),
  controller.deleteQuestion
);

module.exports = router;