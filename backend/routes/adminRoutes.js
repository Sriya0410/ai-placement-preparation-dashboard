const express = require("express");
const router = express.Router();

const {
  createCategory,
  getAllCategories,
  createProblem,
  getAllProblemsForAdmin,
  getProblemFullByIdForAdmin,
  updateProblem,
  deleteProblem,
} = require("../controllers/adminController");

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

router.use(authMiddleware);
router.use(roleMiddleware("ADMIN"));

router.get("/categories", getAllCategories);
router.post("/categories", createCategory);

router.get("/problems", getAllProblemsForAdmin);
router.get("/problems/:id", getProblemFullByIdForAdmin);
router.post("/problems", createProblem);
router.put("/problems/:id", updateProblem);
router.delete("/problems/:id", deleteProblem);

module.exports = router;