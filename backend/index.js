require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const multer = require("multer");
const pool = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const moviesRoutes = require("./routes/moviesRoutes");
const sessionsRoutes = require("./routes/sessionsRoutes");
const bookingsRoutes = require("./routes/bookingsRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use("/uploads/posters", express.static(path.join(__dirname, "uploads", "posters")));

app.use("/api/auth", authRoutes);
app.use("/api/movies", moviesRoutes);
app.use("/api/sessions", sessionsRoutes);
app.use("/api/bookings", bookingsRoutes);
app.use("/api/admin", adminRoutes);

// Список активных залов для страницы модератора
app.get("/api/halls", async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT hall_id, name, hall_type, rows_count, seats_per_row, is_active
             FROM public.halls
             WHERE COALESCE(is_active, true) = true
             ORDER BY hall_id ASC`
        );
        return res.status(200).json({
            status: 200,
            data: rows,
        });
    } catch (error) {
        console.error("Error in GET /api/halls:", error);
        return res.status(500).json({
            error: "Ошибка при получении списка залов",
        });
    }
});

// Обработка ошибок загрузки файлов (multer)
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({ error: "Размер постера не должен превышать 5 МБ" });
        }
        return res.status(400).json({ error: err.message });
    }
    if (err) {
        return res.status(400).json({ error: err.message || "Ошибка загрузки файла" });
    }
    return next();
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});