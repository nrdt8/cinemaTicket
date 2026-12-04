const pool = require("../config/db");

const movies = async (req, res) => {
    try {
        const checkMovies = await pool.query(
            `SELECT movie_id, title, director, description, duration, poster, release_date, created_at
             FROM public.movies
             ORDER BY movie_id DESC`
        );

        if (checkMovies.rows.length === 0) {
            return res.status(404).json({ error: "No movies found" });
        }

        return res.status(200).json({
            status: 200,
            data: checkMovies.rows,
        });
    } catch (error) {
        console.error("Error in movies controller:", error);
        return res.status(500).json({ error: "Database connection error" });
    }
};

const getMovieById = async (req, res) => {
    try {
        const movieId = Number(req.params.id);
        if (!Number.isInteger(movieId) || movieId <= 0) {
            return res.status(400).json({ error: "Invalid movie id" });
        }

        const result = await pool.query(
            `SELECT movie_id, title, director, description, duration, poster, release_date, created_at
             FROM public.movies
             WHERE movie_id = $1`,
            [movieId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Movie not found" });
        }

        return res.status(200).json({
            status: 200,
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Error in getMovieById controller:", error);
        return res.status(500).json({ error: "Database connection error" });
    }
};

const getMoviesWithSessions = async (req, res) => {
    try {
        const { date, hallType } = req.query;

        const sessionConditions = ["s.status <> 'cancelled'"];
        const params = [];

        if (date) {
            params.push(date);
            sessionConditions.push(`(s.start_time AT TIME ZONE 'Asia/Yekaterinburg')::date = $${params.length}::date`);
        }

        if (hallType && hallType !== "Все") {
            const normalizedType = hallType.trim().toUpperCase();
            if (normalizedType === "3D / ATMOS") {
                sessionConditions.push(`UPPER(h.hall_type) IN ('3D', 'ATMOS')`);
            } else {
                params.push(normalizedType);
                sessionConditions.push(`UPPER(h.hall_type) = $${params.length}`);
            }
        }

        const sql = `
            SELECT
                m.movie_id,
                m.title,
                m.director,
                m.description,
                m.duration,
                m.poster,
                m.release_date,
                COALESCE(
                        json_agg(
                                json_build_object(
                                        'session_id', s.session_id,
                                        'hall_id', s.hall_id,
                                        'start_time', s.start_time,
                                        'end_time', s.end_time,
                                        'price', s.price,
                                        'hall_name', h.name,
                                        'hall_type', h.hall_type
                                )
                                    ORDER BY s.start_time ASC
                        ) FILTER (WHERE s.session_id IS NOT NULL),
                        '[]'::json
                ) AS sessions
            FROM public.movies m
                     JOIN public.sessions s ON s.movie_id = m.movie_id
                     JOIN public.halls h ON h.hall_id = s.hall_id
            WHERE ${sessionConditions.join(" AND ")}
            GROUP BY m.movie_id
            ORDER BY m.movie_id ASC
        `;

        const result = await pool.query(sql, params);

        return res.status(200).json({
            status: 200,
            data: result.rows,
        });
    } catch (error) {
        console.error("Error in getMoviesWithSessions:", error);
        return res.status(500).json({ error: "Ошибка при получении афиши" });
    }
};

module.exports = {
    movies,
    getMovieById,
    getMoviesWithSessions,
};