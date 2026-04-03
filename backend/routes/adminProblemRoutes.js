const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const controller = require("../controllers/adminProblemController");

router.get("/categories", authMiddleware, controller.getCategories);

router.get("/", authMiddleware, controller.getAllProblems);
router.get("/:id", authMiddleware, controller.getProblemById);
router.post("/", authMiddleware, controller.createProblem);
router.put("/:id", authMiddleware, controller.updateProblem);

router.get("/:id/starter-codes", authMiddleware, controller.getProblemStarterCodes);
router.post("/:id/starter-codes", authMiddleware, controller.saveProblemStarterCodes);

router.get("/:id/test-cases", authMiddleware, controller.getProblemTestCases);
router.post("/:id/test-cases", authMiddleware, controller.saveProblemTestCases);

module.exports = router;