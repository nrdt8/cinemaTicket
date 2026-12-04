const pool = require("../config/db");

const USER_ROLE_ID = 1;
const ADMIN_ROLE_ID = 2;
const MODERATOR_ROLE_ID = 3;

const getAllUsers = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                id,
                first_name,
                last_name,
                login,
                role_id,
                created_at
             FROM public.users
             ORDER BY id ASC`
        );

        return res.status(200).json({
            status: 200,
            data: result.rows,
        });
    } catch (error) {
        console.error("Error in getAllUsers:", error);
        return res.status(500).json({ error: "Ошибка при загрузке пользователей" });
    }
};

const updateUserRole = async (req, res) => {
    try {
        const targetUserId = Number(req.params.id);
        const newRoleId = Number(req.body.role_id);

        if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
            return res.status(400).json({ error: "Некорректный ID пользователя" });
        }

        // Разрешаем назначать только роли Пользователь (1) или Модератор (3)
        if (![USER_ROLE_ID, MODERATOR_ROLE_ID].includes(newRoleId)) {
            return res.status(400).json({
                error: "Можно назначить только роль пользователя или модератора",
            });
        }

        if (targetUserId === Number(req.user)) {
            return res.status(403).json({
                error: "Нельзя изменить роль самому себе",
            });
        }

        const userCheck = await pool.query(
            "SELECT id, role_id FROM public.users WHERE id = $1",
            [targetUserId]
        );

        if (userCheck.rows.length === 0) {
            return res.status(404).json({ error: "Пользователь не найден" });
        }

        // Запрещаем изменять роль другому администратору
        if (Number(userCheck.rows[0].role_id) === ADMIN_ROLE_ID) {
            return res.status(403).json({
                error: "Нельзя изменять роль администратора",
            });
        }

        const updated = await pool.query(
            `UPDATE public.users
             SET role_id = $1
             WHERE id = $2
             RETURNING id, first_name, last_name, login, role_id, created_at`,
            [newRoleId, targetUserId]
        );

        return res.status(200).json({
            status: 200,
            data: updated.rows[0],
        });
    } catch (error) {
        console.error("Error in updateUserRole:", error);
        return res.status(500).json({ error: "Ошибка при изменении роли" });
    }
};

module.exports = {
    getAllUsers,
    updateUserRole,
};