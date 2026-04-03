const express = require("express");
const router = express.Router();
const {
  predictReadiness,
  getMyLatestPrediction,
} = require("../controllers/predictionController");

router.post("/predict", predictReadiness);
router.get("/predict/latest/:userId", getMyLatestPrediction);

module.exports = router;