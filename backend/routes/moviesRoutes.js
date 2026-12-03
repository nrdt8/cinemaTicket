const express = require("express");
const { movies, getMovieById } = require("../controllers/moviesControllers");

const router = express.Router();

router.get("/", movies);
router.get("/:id", getMovieById);

module.exports = router;