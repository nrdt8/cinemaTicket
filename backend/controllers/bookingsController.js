const pool = require("../config/db");

const getSessionSeats = async (req, res) => {
    try {
        const sessionId = Number(req.params.id);
        if (!Number.isInteger(sessionId) || sessionId <= 0) {
            return res.status(400).json({ error: "Некорректный ID сеанса" });
        }

        const sessionQuery = await pool.query(
            `SELECT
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
                 h.seats_per_row
             FROM public.sessions s
                      JOIN public.movies m ON m.movie_id = s.movie_id
                      JOIN public.halls h ON h.hall_id = s.hall_id
             WHERE s.session_id = $1`,
            [sessionId]
        );

        if (sessionQuery.rows.length === 0) {
            return res.status(404).json({ error: "Сеанс не найден" });
        }

        const bookedQuery = await pool.query(
            `SELECT row_number, seat_number, status
             FROM public.tickets
             WHERE session_id = $1
               AND status <> 'cancelled'
             ORDER BY row_number ASC, seat_number ASC`,
            [sessionId]
        );

        return res.status(200).json({
            status: 200,
            data: {
                session: sessionQuery.rows[0],
                bookedSeats: bookedQuery.rows,
            },
        });
    } catch (error) {
        console.error("Error in getSessionSeats:", error);
        return res.status(500).json({ error: "Ошибка при загрузке мест сеанса" });
    }
};

const createBooking = async (req, res) => {
    const client = await pool.connect();

    try {
        const { session_id, seats, user_id } = req.body;
        const sessionId = Number(session_id);

        if (!Number.isInteger(sessionId) || sessionId <= 0) {
            return res.status(400).json({ error: "Некорректный session_id" });
        }

        if (!Array.isArray(seats) || seats.length === 0) {
            return res.status(400).json({ error: "Выберите хотя бы одно место" });
        }

        const uniqueSeatsMap = new Map();
        for (const seat of seats) {
            const rowNum = Number(seat?.row_number);
            const seatNum = Number(seat?.seat_number);

            if (!Number.isInteger(rowNum) || rowNum <= 0 || !Number.isInteger(seatNum) || seatNum <= 0) {
                return res.status(400).json({ error: "Некорректный номер ряда или места" });
            }

            uniqueSeatsMap.set(`${rowNum}-${seatNum}`, {
                row_number: rowNum,
                seat_number: seatNum,
            });
        }

        const uniqueSeats = Array.from(uniqueSeatsMap.values());

        await client.query("BEGIN");

        const sessionRes = await client.query(
            `SELECT
                 s.session_id,
                 s.start_time,
                 s.end_time,
                 s.price,
                 s.status,
                 h.rows_count,
                 h.seats_per_row
             FROM public.sessions s
                      JOIN public.halls h ON h.hall_id = s.hall_id
             WHERE s.session_id = $1`,
            [sessionId]
        );

        if (sessionRes.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ error: "Сеанс не найден" });
        }

        const sessionInfo = sessionRes.rows[0];
        if (sessionInfo.status === "cancelled") {
            await client.query("ROLLBACK");
            return res.status(400).json({ error: "Сеанс отменён" });
        }

        const now = new Date();
        const startTime = new Date(sessionInfo.start_time);
        const endTime = sessionInfo.end_time ? new Date(sessionInfo.end_time) : null;

        if (Number.isNaN(startTime.getTime()) || startTime <= now) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                error: "Нельзя забронировать билет на сеанс, который уже начался или прошёл",
            });
        }

        if (endTime && !Number.isNaN(endTime.getTime()) && endTime <= now) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                error: "Сеанс уже завершён",
            });
        }

        for (const s of uniqueSeats) {
            if (s.row_number > sessionInfo.rows_count || s.seat_number > sessionInfo.seats_per_row) {
                await client.query("ROLLBACK");
                return res.status(400).json({
                    error: `Место ряд ${s.row_number}, место ${s.seat_number} выходит за пределы зала`,
                });
            }
        }

        const parsedUserId =
            user_id && Number.isInteger(Number(user_id)) && Number(user_id) > 0
                ? Number(user_id)
                : null;

        const insertedTickets = [];

        for (const s of uniqueSeats) {
            const insertRes = await client.query(
                `INSERT INTO public.tickets (session_id, user_id, row_number, seat_number, price, status)
                 VALUES ($1, $2, $3, $4, $5, 'paid')
                     RETURNING *`,
                [sessionId, parsedUserId, s.row_number, s.seat_number, sessionInfo.price]
            );
            insertedTickets.push(insertRes.rows[0]);
        }

        await client.query("COMMIT");

        const totalAmount = insertedTickets.reduce(
            (sum, ticket) => sum + Number(ticket.price),
            0
        );

        return res.status(201).json({
            status: 201,
            data: {
                tickets: insertedTickets,
                totalAmount,
            },
        });
    } catch (error) {
        await client.query("ROLLBACK");

        if (error.code === "23505") {
            return res.status(409).json({
                error: "Одно или несколько выбранных мест уже заняты",
            });
        }

        console.error("Error in createBooking:", error);
        return res.status(500).json({ error: "Ошибка при оформлении бронирования" });
    } finally {
        client.release();
    }
};

const getMyTickets = async (req, res) => {
    try {
        const userId = Number(req.query.userId || req.user?.user_id || req.user);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({ error: "Не указан корректный userId" });
        }

        const result = await pool.query(
            `SELECT
                t.ticket_id,
                t.session_id,
                t.user_id,
                t.row_number,
                t.seat_number,
                t.price,
                t.status,
                t.created_at,
                s.start_time,
                s.end_time,
                m.movie_id,
                m.title AS movie_title,
                m.poster,
                h.name AS hall_name,
                h.hall_type
             FROM public.tickets t
             JOIN public.sessions s ON s.session_id = t.session_id
             JOIN public.movies m ON m.movie_id = s.movie_id
             JOIN public.halls h ON h.hall_id = s.hall_id
             WHERE t.user_id = $1
             ORDER BY s.start_time DESC, t.row_number ASC, t.seat_number ASC`,
            [userId]
        );

        return res.status(200).json({
            status: 200,
            data: result.rows,
        });
    } catch (error) {
        console.error("Error in getMyTickets:", error);
        return res.status(500).json({ error: "Ошибка при загрузке билетов" });
    }
};

const deleteMyTicket = async (req, res) => {
    try {
        const ticketId = Number(req.params.ticketId);
        const userId = Number(req.query.userId || req.body?.user_id || req.user?.id || req.user?.user_id || req.user);

        if (!Number.isInteger(ticketId) || ticketId <= 0) {
            return res.status(400).json({ error: "Некорректный ID билета" });
        }

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({ error: "Не указан корректный userId" });
        }

        const deleted = await pool.query(
            `DELETE FROM public.tickets
             WHERE ticket_id = $1 AND user_id = $2
             RETURNING *`,
            [ticketId, userId]
        );

        if (deleted.rows.length === 0) {
            return res.status(404).json({ error: "Билет не найден или принадлежит другому пользователю" });
        }

        return res.status(200).json({
            status: 200,
            data: deleted.rows[0],
        });
    } catch (error) {
        console.error("Error in deleteMyTicket:", error);
        return res.status(500).json({ error: "Ошибка при удалении билета" });
    }
};

module.exports = {
    getSessionSeats,
    createBooking,
    getMyTickets,
    deleteMyTicket,
};