import { useEffect, useState } from "react";
import "./MyTickets.scss";

import Navigator from "../../components/layout/Navigator/Navigator.jsx";
import useAuth from "../../context/useAuth.jsx";

const API_URL = "http://localhost:3000";
const ROW_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function getRowLabel(rowNumber) {
    if (rowNumber >= 1 && rowNumber <= ROW_LETTERS.length) {
        return ROW_LETTERS[rowNumber - 1];
    }
    return String(rowNumber);
}

function formatDateTime(dateStr) {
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

function resolvePosterSrc(poster) {
    if (!poster) return "/images/user/icon.jpg";
    if (poster.startsWith("http://") || poster.startsWith("https://")) return poster;
    if (poster.startsWith("/")) return `${API_URL}${poster}`;
    return `${API_URL}/uploads/posters/${poster}`;
}

function MyTickets() {
    const { user } = useAuth();
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!user?.user_id) {
            setLoading(false);
            return;
        }

        let cancelled = false;

        async function fetchTickets() {
            try {
                setLoading(true);
                setError("");

                const res = await fetch(`${API_URL}/api/bookings/my?userId=${user.user_id}`);
                const json = await res.json();

                if (!res.ok) {
                    throw new Error(json.error || "Не удалось загрузить билеты");
                }

                if (!cancelled) {
                    setTickets(Array.isArray(json) ? json : json.data || []);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        fetchTickets();
        return () => {
            cancelled = true;
        };
    }, [user?.user_id]);

    return (
        <div className="global-pageBG">
            <Navigator isActive="Tickets" />

            <div className="page-container">
                <div className="tickets-container">
                    <div className="tickets__header">
                        <div>
                            <h1 className="tickets__title">Мои билеты</h1>
                            <p className="tickets__subtitle">
                                Купленные билеты и бронь на сеансы
                            </p>
                        </div>

                        {!loading && !error && (
                            <span className="tickets__count">
                                Всего: {tickets.length}
                            </span>
                        )}
                    </div>

                    {loading && (
                        <div className="tickets__state">Загружаем ваши билеты...</div>
                    )}

                    {!loading && error && (
                        <div className="tickets__state tickets__state--error">{error}</div>
                    )}

                    {!loading && !error && tickets.length === 0 && (
                        <div className="tickets__state">
                            У вас пока нет купленных билетов
                        </div>
                    )}

                    {!loading && !error && tickets.length > 0 && (
                        <div className="tickets__list">
                            {tickets.map((ticket) => {
                                const isCancelled = ticket.status === "cancelled";

                                return (
                                    <div key={ticket.ticket_id} className="ticket-card">
                                        <div className="ticket-card__poster">
                                            <img
                                                src={resolvePosterSrc(ticket.poster)}
                                                alt={ticket.movie_title || "Постер"}
                                            />
                                        </div>

                                        <div className="ticket-card__body">
                                            <div className="ticket-card__top">
                                                <div className="ticket-card__movie">
                                                    {ticket.movie_title}
                                                </div>

                                                <span
                                                    className={`ticket-card__status ${
                                                        isCancelled ? "is-cancelled" : "is-paid"
                                                    }`}
                                                >
                                                    {isCancelled ? "Отменён" : "Оплачен"}
                                                </span>
                                            </div>

                                            <div className="ticket-card__meta">
                                                <span>{formatDateTime(ticket.start_time)}</span>
                                                <span>•</span>
                                                <span>{ticket.hall_name}</span>
                                                {ticket.hall_type && (
                                                    <>
                                                        <span>•</span>
                                                        <span className="ticket-card__format">
                                                            {ticket.hall_type}
                                                        </span>
                                                    </>
                                                )}
                                            </div>

                                            <div className="ticket-card__bottom">
                                                <div className="ticket-card__seat">
                                                    Ряд <strong>{getRowLabel(ticket.row_number)}</strong> • Место{" "}
                                                    <strong>{ticket.seat_number}</strong>
                                                </div>

                                                <div className="ticket-card__price">
                                                    {Number(ticket.price)} ₽
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default MyTickets;