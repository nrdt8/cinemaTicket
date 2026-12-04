const express = require("express");
const { movies, getMovieById, getMoviesWithSessions } = require("../controllers/moviesController");

const router = express.Router();

router.get("/", movies);
router.get("/schedule", getMoviesWithSessions);
router.get("/:id", getMovieById);

module.exports = router;