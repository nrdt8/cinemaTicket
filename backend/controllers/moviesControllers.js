const pool = require("../config/db");

// Все фильмы
const movies = async (req, res) => {
    try {
        const checkMovies = await pool.query(
            `SELECT movie_id, title, director, description, duration, poster, release_date, created_at
             FROM public.movies
             ORDER BY movie_id DESC`
        );

        if (checkMovies.rows.length === 0) {
            return res.status(404).json({
                error: "No movies found"
            });
        }

        return res.status(200).json({
            status: 200,
            data: checkMovies.rows
        });
    } catch (error) {
        console.error("Error in movies controller:", error);
        return res.status(500).json({
            error: "Database connection error"
        });
    }
};

// Один фильм по ID
const getMovieById = async (req, res) => {
    try {
        const movieId = Number(req.params.id);
        if (!Number.isInteger(movieId) || movieId <= 0) {
            return res.status(400).json({
                error: "Invalid movie id"
            });
        }

        const result = await pool.query(
            `SELECT movie_id, title, director, description, duration, poster, release_date, created_at
             FROM public.movies
             WHERE movie_id = $1`,
            [movieId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Movie not found"
            });
        }

        return res.status(200).json({
            status: 200,
            data: result.rows[0]
        });
    } catch (error) {
        console.error("Error in getMovieById controller:", error);
        return res.status(500).json({
            error: "Database connection error"
        });
    }
};

module.exports = {
    movies,
    getMovieById
};