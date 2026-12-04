const pool = require("../config/db");

const getSessions = async (req, res) => {
    try {
        const { date, movieId, hallType } = req.query;

        const conditions = ["s.status <> 'cancelled'"];
        const params = [];

        if (date) {
            params.push(date);
            conditions.push(`(s.start_time AT TIME ZONE 'Asia/Yekaterinburg')::date = $${params.length}::date`);
        }

        if (movieId) {
            const parsedMovieId = Number(movieId);
            if (!Number.isInteger(parsedMovieId) || parsedMovieId <= 0) {
                return res.status(400).json({ error: "Некорректный movieId" });
            }
            params.push(parsedMovieId);
            conditions.push(`s.movie_id = $${params.length}`);
        }

        if (hallType && hallType !== "Все") {
            const normalizedType = hallType.trim().toUpperCase();
            if (normalizedType === "3D / ATMOS") {
                conditions.push(`UPPER(h.hall_type) IN ('3D', 'ATMOS')`);
            } else {
                params.push(normalizedType);
                conditions.push(`UPPER(h.hall_type) = $${params.length}`);
            }
        }

        const sql = `
            SELECT
                s.session_id,
                s.movie_id,
                s.hall_id,
                s.start_time,
                s.end_time,
                s.price,
                s.status,
                m.title AS movie_title,
                m.duration,
                h.name AS hall_name,
                h.hall_type,
                h.rows_count,
                h.seats_per_row,
                (SELECT COUNT(*) FROM public.tickets t WHERE t.session_id = s.session_id)::int AS sold_tickets
            FROM public.sessions s
                     JOIN public.movies m ON m.movie_id = s.movie_id
                     JOIN public.halls h ON h.hall_id = s.hall_id
            WHERE ${conditions.join(" AND ")}
            ORDER BY s.start_time ASC
        `;

        const result = await pool.query(sql, params);

        return res.status(200).json({
            status: 200,
            data: result.rows,
        });
    } catch (error) {
        console.error("Error in getSessions:", error);
        return res.status(500).json({ error: "Ошибка при получении списка сеансов" });
    }
};

const getSessionById = async (req, res) => {
    try {
        const sessionId = Number(req.params.id);
        if (!Number.isInteger(sessionId) || sessionId <= 0) {
            return res.status(400).json({ error: "Некорректный ID сеанса" });
        }

        const sql = `
            SELECT
                s.session_id,
                s.movie_id,
                s.hall_id,
                s.start_time,
                s.end_time,
                s.price,
                s.status,
                m.title AS movie_title,
                m.duration,
                m.poster,
                h.name AS hall_name,
                h.hall_type,
                h.rows_count,
                h.seats_per_row
            FROM public.sessions s
                     JOIN public.movies m ON m.movie_id = s.movie_id
                     JOIN public.halls h ON h.hall_id = s.hall_id
            WHERE s.session_id = $1
        `;

        const result = await pool.query(sql, [sessionId]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Сеанс не найден" });
        }

        return res.status(200).json({
            status: 200,
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Error in getSessionById:", error);
        return res.status(500).json({ error: "Ошибка при получении сеанса" });
    }
};

const createSession = async (req, res) => {
    try {
        const { movie_id, hall_id, start_time, end_time, price, cleanup_minutes = 15 } = req.body;

        const movieId = Number(movie_id);
        const hallId = Number(hall_id);
        const sessionPrice = Number(price);
        const cleanupMins = Number(cleanup_minutes);

        if (!Number.isInteger(movieId) || movieId <= 0 || !Number.isInteger(hallId) || hallId <= 0) {
            return res.status(400).json({ error: "movie_id и hall_id обязательны и должны быть числами" });
        }

        if (!start_time || Number.isNaN(new Date(start_time).getTime())) {
            return res.status(400).json({ error: "Некорректное время начала start_time" });
        }

        if (Number.isNaN(sessionPrice) || sessionPrice < 0) {
            return res.status(400).json({ error: "Некорректная цена price" });
        }

        const safeCleanup = Number.isNaN(cleanupMins) || cleanupMins < 0 ? 15 : cleanupMins;

        let result;
        if (end_time && !Number.isNaN(new Date(end_time).getTime())) {
            result = await pool.query(
                `INSERT INTO public.sessions (movie_id, hall_id, start_time, end_time, price, status)
                 VALUES ($1, $2, $3::timestamptz, $4::timestamptz, $5, 'scheduled')
                     RETURNING *`,
                [movieId, hallId, start_time, end_time, sessionPrice]
            );
        } else {
            const movieRes = await pool.query(
                "SELECT duration FROM public.movies WHERE movie_id = $1",
                [movieId]
            );
            if (movieRes.rows.length === 0) {
                return res.status(404).json({ error: "Фильм не найден" });
            }

            const duration = Number(movieRes.rows[0].duration) || 120;
            const totalMinutes = duration + safeCleanup;

            result = await pool.query(
                `INSERT INTO public.sessions (movie_id, hall_id, start_time, end_time, price, status)
                 VALUES ($1, $2, $3::timestamptz, $3::timestamptz + ($4 * INTERVAL '1 minute'), $5, 'scheduled')
                     RETURNING *`,
                [movieId, hallId, start_time, totalMinutes, sessionPrice]
            );
        }

        return res.status(201).json({
            status: 201,
            data: result.rows[0],
        });
    } catch (error) {
        if (error.code === "23P01") {
            return res.status(409).json({
                error: "В этом зале уже есть сеанс, пересекающийся по времени (с учётом уборки)",
            });
        }

        console.error("Error in createSession:", error);
        return res.status(500).json({ error: "Ошибка при создании сеанса" });
    }
};

const deleteSession = async (req, res) => {
    const client = await pool.connect();

    try {
        const sessionId = Number(req.params.id);
        if (!Number.isInteger(sessionId) || sessionId <= 0) {
            client.release();
            return res.status(400).json({ error: "Некорректный ID сеанса" });
        }

        await client.query("BEGIN");

        // Сначала удаляем билеты на этот сеанс, чтобы не упасть по внешнему ключу
        await client.query(
            "DELETE FROM public.tickets WHERE session_id = $1",
            [sessionId]
        );

        const deleted = await client.query(
            "DELETE FROM public.sessions WHERE session_id = $1 RETURNING session_id",
            [sessionId]
        );

        if (deleted.rows.length === 0) {
            await client.query("ROLLBACK");
            client.release();
            return res.status(404).json({ error: "Сеанс не найден" });
        }

        await client.query("COMMIT");

        return res.status(200).json({
            status: 200,
            message: "Сеанс и связанные билеты удалены",
            session_id: deleted.rows[0].session_id,
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error in deleteSession:", error);
        return res.status(500).json({ error: "Ошибка при удалении сеанса" });
    } finally {
        client.release();
    }
};

const updateSessionStatus = async (req, res) => {
    try {
        const sessionId = Number(req.params.id);
        const { status } = req.body;
        const allowedStatuses = ["scheduled", "cancelled", "completed"];

        if (!Number.isInteger(sessionId) || sessionId <= 0) {
            return res.status(400).json({ error: "Некорректный ID сеанса" });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ error: "Некорректный статус сеанса" });
        }

        const updated = await pool.query(
            `UPDATE public.sessions
             SET status = $1
             WHERE session_id = $2
                 RETURNING *`,
            [status, sessionId]
        );

        if (updated.rows.length === 0) {
            return res.status(404).json({ error: "Сеанс не найден" });
        }

        return res.status(200).json({
            status: 200,
            data: updated.rows[0],
        });
    } catch (error) {
        console.error("Error in updateSessionStatus:", error);
        return res.status(500).json({ error: "Ошибка при обновлении статуса сеанса" });
    }
};

module.exports = {
    getSessions,
    getSessionById,
    createSession,
    deleteSession,
    updateSessionStatus,
};