const express = require("express");
const {
    movies,
    getMovieById,
    getMoviesWithSessions,
    createMovie,
    deleteMovie,
} = require("../controllers/moviesController");
const { authMiddleware, moderatorMiddleware } = require("../controllers/authController");
const uploadPoster = require("../middlewares/uploadPoster");

const router = express.Router();

router.delete("/:id", authMiddleware, moderatorMiddleware, deleteMovie);
router.get("/", movies);
router.get("/schedule", getMoviesWithSessions);
router.get("/:id", getMovieById);


router.post(
    "/",
    authMiddleware,
    moderatorMiddleware,
    uploadPoster.single("poster"),
    createMovie
);

module.exports = router;