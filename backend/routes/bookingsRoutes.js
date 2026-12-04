const express = require("express");
const {
    getSessionSeats,
    createBooking,
    getMyTickets,
    deleteMyTicket,
} = require("../controllers/bookingsController");

const router = express.Router();

router.get("/session/:id/seats", getSessionSeats);
router.post("/", createBooking);
router.get("/my", getMyTickets);
router.delete("/:ticketId", deleteMyTicket);

module.exports = router;