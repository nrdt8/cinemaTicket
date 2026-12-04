import { useEffect, useMemo, useState } from "react";
import Navigator from "../../components/layout/Navigator/Navigator.jsx";
import ModeratorPanel from "../../components/layout/ModeratorPanel/ModeratorPanel.jsx";
import useAuth from "../../context/useAuth.jsx";
import "./Admin.scss";

const API_URL = "http://localhost:3000";

const ADMIN_ROLE_ID = 2;
const MODERATOR_ROLE_ID = 3;

const ROLE_LABELS = {
    1: "Пользователь",
    2: "Администратор",
    3: "Модератор",
};

function Admin() {
    const { user: currentUser } = useAuth();
    const [activeTab, setActiveTab] = useState("users"); // 'users' | 'sessions'

    const [users, setUsers] = useState([]);
    const [loadingUsers, setLoadingUsers] = useState(true);
    const [updatingUserId, setUpdatingUserId] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [roleFilter, setRoleFilter] = useState("all");
    const [feedback, setFeedback] = useState({ type: "", text: "" });

    async function fetchUsers() {
        try {
            setLoadingUsers(true);
            const token = localStorage.getItem("token");

            const res = await fetch(`${API_URL}/api/admin/users`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            const json = await res.json();
            if (!res.ok) {
                throw new Error(json.error || "Ошибка загрузки пользователей");
            }

            setUsers(Array.isArray(json) ? json : json.data || []);
        } catch (err) {
            setFeedback({ type: "error", text: err.message });
        } finally {
            setLoadingUsers(false);
        }
    }

    useEffect(() => {
        fetchUsers();
    }, []);

    async function handleRoleChange(targetUser, nextRoleId) {
        const numericRole = Number(nextRoleId);
        if (numericRole === Number(targetUser.role_id)) return;

        setFeedback({ type: "", text: "" });

        try {
            setUpdatingUserId(targetUser.id);
            const token = localStorage.getItem("token");

            const res = await fetch(`${API_URL}/api/admin/users/${targetUser.id}/role`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ role_id: numericRole }),
            });

            const json = await res.json();
            if (!res.ok) {
                throw new Error(json.error || "Не удалось обновить роль");
            }

            setUsers((prev) =>
                prev.map((u) =>
                    u.id === targetUser.id ? { ...u, role_id: numericRole } : u
                )
            );

            setFeedback({
                type: "success",
                text: `Роль @${targetUser.login} изменена на «${ROLE_LABELS[numericRole]}»`,
            });
        } catch (err) {
            setFeedback({ type: "error", text: err.message });
        } finally {
            setUpdatingUserId(null);
        }
    }

    const filteredUsers = useMemo(() => {
        return users.filter((u) => {
            if (roleFilter !== "all" && Number(u.role_id) !== Number(roleFilter)) {
                return false;
            }
            if (!searchQuery.trim()) return true;

            const q = searchQuery.trim().toLowerCase();
            return (
                String(u.login || "").toLowerCase().includes(q) ||
                String(u.first_name || "").toLowerCase().includes(q) ||
                String(u.last_name || "").toLowerCase().includes(q) ||
                String(u.id).includes(q)
            );
        });
    }, [users, searchQuery, roleFilter]);

    return (
        <div className="global-pageBG">
            <Navigator isActive="Admin" />

            <div className="page-container">
                <div className="admin-container">
                    <div className="admin-header">
                        <div>
                            <h1 className="admin-header__title">Панель администратора</h1>
                            <p className="admin-header__subtitle">
                                Управление ролями пользователей и расписанием сеансов
                            </p>
                        </div>

                        <div className="admin-tabs">
                            <button
                                type="button"
                                className={`admin-chip ${activeTab === "users" ? "is-active" : ""}`}
                                onClick={() => setActiveTab("users")}
                            >
                                Пользователи ({users.length})
                            </button>
                            <button
                                type="button"
                                className={`admin-chip ${activeTab === "sessions" ? "is-active" : ""}`}
                                onClick={() => setActiveTab("sessions")}
                            >
                                Сеансы (модерация)
                            </button>
                        </div>
                    </div>

                    {feedback.text && (
                        <div className={`admin-alert admin-alert--${feedback.type}`}>
                            <span>{feedback.text}</span>
                            <button
                                type="button"
                                className="admin-alert__close"
                                onClick={() => setFeedback({ type: "", text: "" })}
                            >
                                ×
                            </button>
                        </div>
                    )}

                    {activeTab === "users" && (
                        <div className="admin-card">
                            <div className="admin-list-header">
                                <div className="admin-card__title">Все пользователи</div>

                                <div className="admin-filters">
                                    <div className="admin-tabs">
                                        <button
                                            type="button"
                                            className={`admin-chip ${roleFilter === "all" ? "is-active" : ""}`}
                                            onClick={() => setRoleFilter("all")}
                                        >
                                            Все
                                        </button>
                                        <button
                                            type="button"
                                            className={`admin-chip ${roleFilter === "1" ? "is-active" : ""}`}
                                            onClick={() => setRoleFilter("1")}
                                        >
                                            Пользователи
                                        </button>
                                        <button
                                            type="button"
                                            className={`admin-chip ${roleFilter === "3" ? "is-active" : ""}`}
                                            onClick={() => setRoleFilter("3")}
                                        >
                                            Модераторы
                                        </button>
                                        <button
                                            type="button"
                                            className={`admin-chip ${roleFilter === "2" ? "is-active" : ""}`}
                                            onClick={() => setRoleFilter("2")}
                                        >
                                            Админы
                                        </button>
                                    </div>

                                    <input
                                        type="text"
                                        className="admin-search-input"
                                        placeholder="Поиск по имени, фамилии или логину..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                </div>
                            </div>

                            {loadingUsers && (
                                <div className="admin-state">Загружаем пользователей...</div>
                            )}

                            {!loadingUsers && filteredUsers.length === 0 && (
                                <div className="admin-state">Пользователи не найдены</div>
                            )}

                            {!loadingUsers && filteredUsers.length > 0 && (
                                <div className="admin-users-list">
                                    {filteredUsers.map((u) => {
                                        const numericRole = Number(u.role_id);
                                        const isAdmin = numericRole === ADMIN_ROLE_ID;
                                        const isSelf = Number(u.id) === Number(currentUser?.id);
                                        const isLocked = isAdmin || isSelf;

                                        return (
                                            <div key={u.id} className="admin-user-row">
                                                <div className="admin-user-row__main">
                                                    <div className="admin-user-row__top">
                                                        <span className="admin-user-row__id">
                                                            #{u.id}
                                                        </span>
                                                        <span className="admin-user-row__name">
                                                            {u.first_name} {u.last_name}
                                                        </span>
                                                        <span className="admin-badge admin-badge--login">
                                                            @{u.login}
                                                        </span>
                                                        <span
                                                            className={`admin-badge admin-badge--role-${numericRole}`}
                                                        >
                                                            {ROLE_LABELS[numericRole] || `Роль #${numericRole}`}
                                                        </span>
                                                        {isSelf && (
                                                            <span className="admin-badge">
                                                                Это вы
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="admin-user-row__actions">
                                                    {isLocked ? (
                                                        <span className="admin-locked-label">
                                                            {isAdmin
                                                                ? "Роль админа менять нельзя"
                                                                : "Свою роль менять нельзя"}
                                                        </span>
                                                    ) : (
                                                        <select
                                                            className="admin-role-select"
                                                            value={numericRole}
                                                            disabled={updatingUserId === u.id}
                                                            onChange={(e) =>
                                                                handleRoleChange(u, e.target.value)
                                                            }
                                                        >
                                                            <option value={1}>Пользователь</option>
                                                            <option value={MODERATOR_ROLE_ID}>
                                                                Модератор
                                                            </option>
                                                        </select>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === "sessions" && <ModeratorPanel showHeader={false} />}
                </div>
            </div>
        </div>
    );
}

export default Admin;