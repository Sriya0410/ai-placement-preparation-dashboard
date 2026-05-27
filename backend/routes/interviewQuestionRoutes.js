const express = require("express");

const router = express.Router();

const controller = require("../controllers/interviewQuestionController");
const auth = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const adminAccess = ["ADMIN", "admin"];

router.get("/", auth, controller.getQuestions);

router.post(
  "/",
  auth,
  allowRoles(...adminAccess),
  controller.createQuestion
);

router.put(
  "/:id",
  auth,
  allowRoles(...adminAccess),
  controller.updateQuestion
);

router.delete(
  "/:id",
  auth,
  allowRoles(...adminAccess),
  controller.deleteQuestion
);

module.exports = router;