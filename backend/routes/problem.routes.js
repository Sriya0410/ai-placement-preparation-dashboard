const express = require("express");
const router = express.Router();
const problemController = require("../controllers/problem.controller");

router.get("/categories", problemController.getProblemCategories);
router.get("/", problemController.getProblems);
router.get("/:id", problemController.getProblemById);
router.get("/:id/starter-codes", problemController.getStarterCodes);
router.get("/:id/test-cases", problemController.getProblemTestCases);

module.exports = router;