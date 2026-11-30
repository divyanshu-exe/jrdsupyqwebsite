const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");
const {
    recordVisit,
    getAnalyticsSummary,
} = require("../controllers/analyticsController");

router.post("/visit", recordVisit);
router.get("/summary", verifyToken, getAnalyticsSummary);

module.exports = router;
