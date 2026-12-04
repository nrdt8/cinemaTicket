import { useEffect, useMemo, useState } from "react";
import "./SeatModal.scss";
import useAuth from "../../../context/useAuth.jsx";

const API_URL = "http://localhost:3000";
const ROW_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function getRowLabel(rowNumber) {
    if (rowNumber >= 1 && rowNumber <= ROW_LETTERS.length) {
        return ROW_LETTERS[rowNumber - 1];
    }
    return String(rowNumber);
}

function formatSessionDateBadge(startTime) {
    if (!startTime) return "";
    const d = new Date(startTime);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "short",
    });
}

function formatSessionClock(startTime) {
    if (!startTime) return "";
    const d = new Date(startTime);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

function SeatModal({ sessionId, onClose, onBooked }) {
    const { user } = useAuth();
    const [session, setSession] = useState(null);
    const [bookedSeats, setBookedSeats] = useState([]);
    const [selectedSeats, setSelectedSeats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    useEffect(() => {
        if (!sessionId) return;
        let cancelled = false;

        async function loadSeats() {
            try {
                setLoading(true);
                setError("");
                setSuccessMessage("");
                setSelectedSeats([]);

                const res = await fetch(`${API_URL}/api/sessions/${sessionId}/seats`);
                const json = await res.json();

                if (!res.ok) {
                    throw new Error(json.error || "Не удалось загрузить схему зала");
                }

                if (!cancelled) {
                    setSession(json.data?.session || null);
                    setBookedSeats(Array.isArray(json.data?.bookedSeats) ? json.data.bookedSeats : []);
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

        loadSeats();
        return () => {
            cancelled = true;
        };
    }, [sessionId]);

    const bookedSet = useMemo(() => {
        const set = new Set();
        for (const s of bookedSeats) {
            set.add(`${s.row_number}-${s.seat_number}`);
        }
        return set;
    }, [bookedSeats]);

    const selectedSet = useMemo(() => {
        const set = new Set();
        for (const s of selectedSeats) {
            set.add(`${s.row_number}-${s.seat_number}`);
        }
        return set;
    }, [selectedSeats]);

    if (!sessionId) return null;

    function toggleSeat(rowNumber, seatNumber) {
        const key = `${rowNumber}-${seatNumber}`;
        if (bookedSet.has(key)) return;

        setError("");
        setSuccessMessage("");

        setSelectedSeats((prev) => {
            const exists = prev.some(
                (item) => item.row_number === rowNumber && item.seat_number === seatNumber
            );
            if (exists) {
                return prev.filter(
                    (item) => !(item.row_number === rowNumber && item.seat_number === seatNumber)
                );
            }
            return [...prev, { row_number: rowNumber, seat_number: seatNumber }];
        });
    }

    function removeSelectedSeat(rowNumber, seatNumber) {
        setSelectedSeats((prev) =>
            prev.filter(
                (item) => !(item.row_number === rowNumber && item.seat_number === seatNumber)
            )
        );
    }

    const ticketPrice = Number(session?.price || 0);
    const totalPrice = ticketPrice * selectedSeats.length;

    // Строим ряды сверху вниз от экрана (например, D, C, B, A при 4 рядах)
    const rowsCount = Number(session?.rows_count || 0);
    const seatsPerRow = Number(session?.seats_per_row || 0);
    const rows = Array.from({ length: rowsCount }, (_, idx) => rowsCount - idx);
    const seatNumbers = Array.from({ length: seatsPerRow }, (_, idx) => idx + 1);

    async function handleCheckout() {
        if (selectedSeats.length === 0 || submitting) return;

        const currentUserId = user?.user_id ?? user?.id ?? null;

        try {
            setSubmitting(true);
            setError("");
            setSuccessMessage("");

            const res = await fetch(`${API_URL}/api/bookings`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    session_id: Number(sessionId),
                    seats: selectedSeats,
                    user_id: currentUserId,
                }),
            });

            const json = await res.json();
            if (!res.ok) {
                throw new Error(json.error || "Не удалось забронировать места");
            }

            // Сразу добавляем купленные места в занятые и очищаем выбор
            setBookedSeats((prev) => [
                ...prev,
                ...selectedSeats.map((s) => ({ ...s, status: "paid" })),
            ]);
            setSelectedSeats([]);
            setSuccessMessage(`Оформлено билетов: ${selectedSeats.length} на сумму ${totalPrice} ₽`);

            if (onBooked) {
                onBooked(json.data);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="seat-modal-backdrop" onClick={onClose}>
            <div className="seat-modal" onClick={(e) => e.stopPropagation()}>
                <div className="seat-modal__header">
                    <div className="seat-modal__top-row">
                        <div className="seat-modal__badges">
                            {session?.start_time && (
                                <span className="seat-modal__badge seat-modal__badge--date">
                                    {formatSessionDateBadge(session.start_time)}
                                </span>
                            )}
                            {session?.hall_type && (
                                <span className="seat-modal__badge seat-modal__badge--format">
                                    {session.hall_type}
                                </span>
                            )}
                            {session?.hall_name && (
                                <span className="seat-modal__hall-name">{session.hall_name}</span>
                            )}
                        </div>

                        <button
                            type="button"
                            className="seat-modal__close"
                            onClick={onClose}
                            aria-label="Закрыть"
                        >
                            ×
                        </button>
                    </div>

                    <h2 className="seat-modal__title">
                        {session?.movie_title || "Загрузка сеанса..."}
                    </h2>

                    {session && (
                        <div className="seat-modal__meta">
                            <span>
                                Начало сеанса: <strong>{formatSessionClock(session.start_time)}</strong>
                            </span>
                            <span>•</span>
                            <span>
                                Билет: <strong>{ticketPrice} ₽</strong>
                            </span>
                        </div>
                    )}
                </div>

                <div className="seat-modal__body">
                    {loading && <div className="seat-modal__state">Загружаем схему зала...</div>}

                    {!loading && error && (
                        <div className="seat-modal__state seat-modal__state--error">{error}</div>
                    )}

                    {!loading && session && (
                        <>
                            <div className="seat-modal__screen">
                                <div className="seat-modal__screen-arc" />
                                <div className="seat-modal__screen-label">Э К Р А Н</div>
                            </div>

                            <div className="seat-modal__grid">
                                {rows.map((rowNum) => {
                                    const rowLabel = getRowLabel(rowNum);
                                    return (
                                        <div key={rowNum} className="seat-modal__row">
                                            <span className="seat-modal__row-label">{rowLabel}</span>

                                            <div
                                                className="seat-modal__seats"
                                                style={{ "--seats-per-row": seatsPerRow }}
                                            >
                                                {seatNumbers.map((seatNum) => {
                                                    const key = `${rowNum}-${seatNum}`;
                                                    const isBooked = bookedSet.has(key);
                                                    const isSelected = selectedSet.has(key);

                                                    let stateClass = "is-free";
                                                    if (isBooked) stateClass = "is-booked";
                                                    else if (isSelected) stateClass = "is-selected";

                                                    return (
                                                        <button
                                                            key={seatNum}
                                                            type="button"
                                                            disabled={isBooked}
                                                            className={`seat-btn ${stateClass}`}
                                                            onClick={() => toggleSeat(rowNum, seatNum)}
                                                            title={`Ряд ${rowLabel}, место ${seatNum}`}
                                                        >
                                                            {seatNum}
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            <span className="seat-modal__row-label">{rowLabel}</span>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="seat-modal__legend">
                                <div className="seat-modal__legend-item">
                                    <span className="seat-legend-box is-selected" />
                                    <span>Выбрано</span>
                                </div>
                                <div className="seat-modal__legend-item">
                                    <span className="seat-legend-box is-free" />
                                    <span>Свободно</span>
                                </div>
                                <div className="seat-modal__legend-item">
                                    <span className="seat-legend-box is-booked" />
                                    <span>Занято</span>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="seat-modal__footer">
                    {successMessage && (
                        <div className="seat-modal__success">{successMessage}</div>
                    )}

                    {selectedSeats.length === 0 ? (
                        <div className="seat-modal__hint">
                            Выберите одно или несколько свободных мест на схеме зала
                        </div>
                    ) : (
                        <div className="seat-modal__chips">
                            {selectedSeats.map((seat) => (
                                <span
                                    key={`${seat.row_number}-${seat.seat_number}`}
                                    className="seat-chip"
                                >
                                    <strong>{getRowLabel(seat.row_number)}</strong> ряд •{" "}
                                    <strong>{seat.seat_number}</strong> место{" "}
                                    <span className="seat-chip__price">{ticketPrice} ₽</span>
                                    <button
                                        type="button"
                                        className="seat-chip__remove"
                                        onClick={() =>
                                            removeSelectedSeat(seat.row_number, seat.seat_number)
                                        }
                                        aria-label="Убрать место"
                                    >
                                        ×
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}

                    <div className="seat-modal__checkout">
                        <div>
                            <div className="seat-modal__total-label">Итого к оплате</div>
                            <div className="seat-modal__total-value">{totalPrice} ₽</div>
                        </div>

                        <button
                            type="button"
                            className="seat-modal__pay-btn"
                            disabled={selectedSeats.length === 0 || submitting}
                            onClick={handleCheckout}
                        >
                            {submitting ? "Оформляем..." : "Перейти к оплате"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default SeatModal;