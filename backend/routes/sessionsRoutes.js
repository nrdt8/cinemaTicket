const express = require("express");
const {
    getSessions,
    getSessionById,
    createSession,
    deleteSession,
    updateSessionStatus,
} = require("../controllers/sessionsController");
const { getSessionSeats } = require("../controllers/bookingsController");
const { authMiddleware, moderatorMiddleware } = require("../controllers/authController");

const router = express.Router();

router.get("/", getSessions);
router.get("/:id/seats", getSessionSeats);
router.get("/:id", getSessionById);

router.post("/", authMiddleware, moderatorMiddleware, createSession);
router.patch("/:id/status", authMiddleware, moderatorMiddleware, updateSessionStatus);
router.delete("/:id", authMiddleware, moderatorMiddleware, deleteSession);

module.exports = router;