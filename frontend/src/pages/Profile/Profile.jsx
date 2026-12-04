import { useEffect, useState } from "react";
import "./Profile.scss";

import Navigator from "../../components/layout/Navigator/Navigator.jsx";
import UserIcon from "../../components/ui/icons/UserIcon.jsx";
import AdminIcon from "../../components/ui/icons/AdminIcon.jsx";
import DateIcon from "../../components/ui/icons/DateIcon.jsx";
import useAuth from "../../context/useAuth.jsx";

const API_URL = "http://localhost:3000";
const ROW_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function getRowLabel(rowNumber) {
    if (rowNumber >= 1 && rowNumber <= ROW_LETTERS.length) {
        return ROW_LETTERS[rowNumber - 1];
    }
    return String(rowNumber);
}

function formatSessionDateTime(dateStr) {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleString("ru-RU", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function Profile() {
    const { user } = useAuth();
    const [tickets, setTickets] = useState([]);
    const [ticketsLoading, setTicketsLoading] = useState(true);
    const [ticketsError, setTicketsError] = useState("");
    const [deletingTicketId, setDeletingTicketId] = useState(null);

    const role = {
        1: "Пользователь",
        2: "Админ",
        3: "Модератор",
    };

    const userId = user?.id ?? user?.user_id;

    useEffect(() => {
        if (!userId) {
            setTicketsLoading(false);
            return;
        }

        let cancelled = false;

        async function fetchTickets() {
            try {
                setTicketsLoading(true);
                setTicketsError("");

                const res = await fetch(`${API_URL}/api/bookings/my?userId=${userId}`);
                const json = await res.json();

                if (!res.ok) {
                    throw new Error(json.error || "Не удалось загрузить билеты");
                }

                if (!cancelled) {
                    setTickets(Array.isArray(json) ? json : json.data || []);
                }
            } catch (err) {
                if (!cancelled) {
                    setTicketsError(err.message);
                }
            } finally {
                if (!cancelled) {
                    setTicketsLoading(false);
                }
            }
        }

        fetchTickets();
        return () => {
            cancelled = true;
        };
    }, [userId]);

    async function handleDeleteTicket(ticketId) {
        if (!userId || deletingTicketId) return;

        try {
            setDeletingTicketId(ticketId);
            setTicketsError("");

            const res = await fetch(
                `${API_URL}/api/bookings/${ticketId}?userId=${userId}`,
                { method: "DELETE" }
            );
            const json = await res.json();

            if (!res.ok) {
                throw new Error(json.error || "Не удалось удалить билет");
            }

            setTickets((prev) => prev.filter((item) => item.ticket_id !== ticketId));
        } catch (err) {
            setTicketsError(err.message);
        } finally {
            setDeletingTicketId(null);
        }
    }

    if (!user) return null;

    return (
        <div className="global-pageBG">
            <Navigator isActive="Profile" />

            <div className="page-container">
                <div className="profile-container">
                    <div className="profile__header">
                        <div className="profile__header__logo">
                            <img src="/images/user/icon.jpg" alt="" />
                        </div>
                        <div className="profile__header__info">
                            <div className="profile__header__info__name">
                                {user.first_name} {user.last_name}
                            </div>
                            <div className="profile__header__info__login">
                                {user.login}
                            </div>
                            <span className="profile__header__info__role">
                                {role[user.role_id]}
                            </span>
                        </div>
                    </div>

                    <div className="profile__info">
                        <div className="profile__info__header">
                            Информация о аккаунте
                        </div>

                        <div className="profile__info__pannel">
                            <div className="profile__info__pannel__line">
                                <div className="profile__info__pannel__line__title">
                                    <div className="profile__info__pannel__line__title__icon">
                                        <UserIcon />
                                    </div>
                                    <div className="profile__info__pannel__line__title__icon__text">
                                        Логин
                                    </div>
                                </div>
                                <div className="profile__info__pannel__line__hui">
                                    {user.login}
                                </div>
                            </div>

                            <div className="profile__info__pannel__line">
                                <div className="profile__info__pannel__line__title">
                                    <div className="profile__info__pannel__line__title__icon">
                                        <DateIcon />
                                    </div>
                                    <div className="profile__info__pannel__line__title__icon__text">
                                        Дата регистрации
                                    </div>
                                </div>
                                <div className="profile__info__pannel__line__hui">
                                    {new Date(user.created_at).toLocaleDateString("ru-RU")}
                                </div>
                            </div>

                            <div className="profile__info__pannel__line last">
                                <div className="profile__info__pannel__line__title">
                                    <div className="profile__info__pannel__line__title__icon">
                                        <AdminIcon />
                                    </div>
                                    <div className="profile__info__pannel__line__title__icon__text">
                                        Роль
                                    </div>
                                </div>
                                <div className="profile__info__pannel__line__hui">
                                    {role[user.role_id]}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="profile__info">
                        <div className="profile__info__header">
                            Мои билеты
                        </div>

                        <div className="profile__info__pannel">
                            {ticketsLoading && (
                                <div className="profile__info__pannel__line last">
                                    Загружаем билеты...
                                </div>
                            )}

                            {!ticketsLoading && ticketsError && (
                                <div className="profile__info__pannel__line last">
                                    {ticketsError}
                                </div>
                            )}

                            {!ticketsLoading && !ticketsError && tickets.length === 0 && (
                                <div className="profile__info__pannel__line last">
                                    У вас пока нет купленных билетов
                                </div>
                            )}

                            {!ticketsLoading &&
                                !ticketsError &&
                                tickets.map((ticket, index) => {
                                    const isLast = index === tickets.length - 1;
                                    const isCancelled = ticket.status === "cancelled";

                                    return (
                                        <div
                                            key={ticket.ticket_id}
                                            className={`profile__info__pannel__line profile-ticket ${isLast ? "last" : ""}`}
                                        >
                                            <div className="profile-ticket__main">
                                                <div className="profile-ticket__movie">
                                                    {ticket.movie_title}
                                                </div>
                                                <div className="profile-ticket__details">
                                                    <span>{formatSessionDateTime(ticket.start_time)}</span>
                                                    <span>•</span>
                                                    <span>{ticket.hall_name}</span>
                                                    {ticket.hall_type && (
                                                        <>
                                                            <span>•</span>
                                                            <span>{ticket.hall_type}</span>
                                                        </>
                                                    )}
                                                    <span>•</span>
                                                    <span>
                                                        Ряд {getRowLabel(ticket.row_number)}, место{" "}
                                                        {ticket.seat_number}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="profile-ticket__side">
                                                <span className="profile-ticket__price">
                                                    {Number(ticket.price)} ₽
                                                </span>
                                                <span
                                                    className={`profile-ticket__status ${
                                                        isCancelled ? "is-cancelled" : "is-paid"
                                                    }`}
                                                >
                                                    {isCancelled ? "Отменён" : "Бронь"}
                                                </span>
                                                <button
                                                    type="button"
                                                    className="profile-ticket__delete"
                                                    disabled={deletingTicketId === ticket.ticket_id}
                                                    onClick={() => handleDeleteTicket(ticket.ticket_id)}
                                                >
                                                    {deletingTicketId === ticket.ticket_id ? "Удаляем..." : "Удалить"}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Profile;