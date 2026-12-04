import { useEffect, useMemo, useRef, useState } from 'react';
import '../../../pages/Moderator/Moderator.scss';

const API_URL = 'http://localhost:3000';

function getTodayISO(offset = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function formatTimeOnly(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatDateOnly(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString('ru-RU', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function getDefaultPriceByHallType(hallType) {
    const type = String(hallType || '').toUpperCase();
    if (type.includes('VIP')) return '700';
    if (type.includes('IMAX')) return '550';
    if (type.includes('3D')) return '420';
    return '380';
}

function ModeratorPanel({ showHeader = true }) {
    const [movies, setMovies] = useState([]);
    const [halls, setHalls] = useState([]);
    const [sessions, setSessions] = useState([]);

    // Поля формы создания сеанса
    const [movieId, setMovieId] = useState('');
    const [hallId, setHallId] = useState('');
    const [sessionDate, setSessionDate] = useState(() => getTodayISO(0));
    const [sessionTime, setSessionTime] = useState('14:00');
    const [price, setPrice] = useState('380');
    const [cleanupMinutes, setCleanupMinutes] = useState(15);

    // Фильтры списка сеансов
    const [filterDate, setFilterDate] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    // Состояния UI
    const [loadingList, setLoadingList] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [feedback, setFeedback] = useState({ type: '', text: '' });

    const filterCalendarRef = useRef(null);

    // Загрузка справочников фильмов и залов
    useEffect(() => {
        let cancelled = false;

        async function loadDictionaries() {
            try {
                const [moviesRes, hallsRes] = await Promise.all([
                    fetch(`${API_URL}/api/movies`),
                    fetch(`${API_URL}/api/halls`),
                ]);

                const moviesJson = await moviesRes.json();
                const hallsJson = await hallsRes.json();

                if (!cancelled) {
                    const mList = Array.isArray(moviesJson) ? moviesJson : moviesJson.data || [];
                    const hList = Array.isArray(hallsJson) ? hallsJson : hallsJson.data || [];

                    setMovies(mList);
                    setHalls(hList);

                    if (mList.length > 0) setMovieId(String(mList[0].movie_id));
                    if (hList.length > 0) {
                        setHallId(String(hList[0].hall_id));
                        setPrice(getDefaultPriceByHallType(hList[0].hall_type));
                    }
                }
            } catch (err) {
                if (!cancelled) {
                    setFeedback({ type: 'error', text: 'Не удалось загрузить фильмы и залы' });
                }
            }
        }

        loadDictionaries();
        return () => {
            cancelled = true;
        };
    }, []);

    // Загрузка списка сеансов
    async function fetchSessions(targetDate = filterDate) {
        try {
            setLoadingList(true);
            const params = new URLSearchParams();
            if (targetDate) params.set('date', targetDate);

            const res = await fetch(`${API_URL}/api/sessions?${params.toString()}`);
            const json = await res.json();

            if (!res.ok) {
                throw new Error(json.error || 'Ошибка загрузки сеансов');
            }

            setSessions(Array.isArray(json) ? json : json.data || []);
        } catch (err) {
            setFeedback({ type: 'error', text: err.message });
        } finally {
            setLoadingList(false);
        }
    }

    useEffect(() => {
        fetchSessions(filterDate);
    }, [filterDate]);

    // Подставляем рекомендуемую цену при смене зала
    function handleHallChange(nextHallId) {
        setHallId(nextHallId);
        const found = halls.find((h) => String(h.hall_id) === String(nextHallId));
        if (found) {
            setPrice(getDefaultPriceByHallType(found.hall_type));
        }
    }

    // Предпросмотр времени окончания сеанса
    const estimatedEndPreview = useMemo(() => {
        const selectedMovie = movies.find((m) => String(m.movie_id) === String(movieId));
        if (!selectedMovie || !sessionDate || !sessionTime) return '';

        const start = new Date(`${sessionDate}T${sessionTime}:00`);
        if (Number.isNaN(start.getTime())) return '';

        const duration = Number(selectedMovie.duration) || 120;
        const end = new Date(start.getTime() + (duration + Number(cleanupMinutes || 0)) * 60000);

        return `${formatTimeOnly(end)} (${duration} мин + ${cleanupMinutes} мин уборка)`;
    }, [movies, movieId, sessionDate, sessionTime, cleanupMinutes]);

    async function handleCreateSession(e) {
        e.preventDefault();
        setFeedback({ type: '', text: '' });

        if (!movieId || !hallId || !sessionDate || !sessionTime || !price) {
            setFeedback({ type: 'error', text: 'Заполните все обязательные поля' });
            return;
        }

        const localDateObj = new Date(`${sessionDate}T${sessionTime}:00`);
        if (Number.isNaN(localDateObj.getTime())) {
            setFeedback({ type: 'error', text: 'Некорректные дата или время' });
            return;
        }

        try {
            setSubmitting(true);
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_URL}/api/sessions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({
                    movie_id: Number(movieId),
                    hall_id: Number(hallId),
                    start_time: localDateObj.toISOString(),
                    price: Number(price),
                    cleanup_minutes: Number(cleanupMinutes),
                }),
            });

            const json = await res.json();
            if (!res.ok) {
                throw new Error(json.error || 'Не удалось добавить сеанс');
            }

            setFeedback({ type: 'success', text: 'Сеанс успешно добавлен в расписание!' });
            await fetchSessions(filterDate);
        } catch (err) {
            setFeedback({ type: 'error', text: err.message });
        } finally {
            setSubmitting(false);
        }
    }

    async function handleDeleteSession(sessionId, movieTitle, soldCount) {
        const warningText =
            soldCount > 0
                ? `\nВнимание: на этот сеанс куплено билетов — ${soldCount}. Они также будут удалены.`
                : '';
        const confirmed = window.confirm(
            `Удалить сеанс фильма «${movieTitle}» (ID #${sessionId})?${warningText}`
        );
        if (!confirmed) return;

        setFeedback({ type: '', text: '' });

        try {
            setDeletingId(sessionId);
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_URL}/api/sessions/${sessionId}`, {
                method: 'DELETE',
                headers: {
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
            });
            const json = await res.json();

            if (!res.ok) {
                throw new Error(json.error || 'Не удалось удалить сеанс');
            }

            setSessions((prev) => prev.filter((item) => item.session_id !== sessionId));
            setFeedback({ type: 'success', text: `Сеанс #${sessionId} удалён` });
        } catch (err) {
            setFeedback({ type: 'error', text: err.message });
        } finally {
            setDeletingId(null);
        }
    }

    function handleOpenFilterCalendar() {
        const input = filterCalendarRef.current;
        if (!input) return;
        if (typeof input.showPicker === 'function') {
            input.showPicker();
        } else {
            input.focus();
            input.click();
        }
    }

    const filteredSessions = useMemo(() => {
        if (!searchQuery.trim()) return sessions;
        const needle = searchQuery.trim().toLowerCase();
        return sessions.filter(
            (s) =>
                String(s.movie_title || '').toLowerCase().includes(needle) ||
                String(s.hall_name || '').toLowerCase().includes(needle)
        );
    }, [sessions, searchQuery]);

    return (
        <div className="moderator-container" style={!showHeader ? { padding: 0 } : undefined}>
            {showHeader && (
                <div className="moderator-header">
                    <div>
                        <h1 className="moderator-header__title">Панель модератора</h1>
                        <p className="moderator-header__subtitle">
                            Управление расписанием сеансов кинотеатра
                        </p>
                    </div>
                    <div className="moderator-header__badge">
                        Всего сеансов: <strong>{filteredSessions.length}</strong>
                    </div>
                </div>
            )}

            {feedback.text && (
                <div className={`moderator-alert moderator-alert--${feedback.type}`}>
                    <span>{feedback.text}</span>
                    <button
                        type="button"
                        className="moderator-alert__close"
                        onClick={() => setFeedback({ type: '', text: '' })}
                    >
                        ×
                    </button>
                </div>
            )}

            {/* Карточка добавления нового сеанса */}
            <form className="moderator-card moderator-form" onSubmit={handleCreateSession}>
                <div className="moderator-card__title">Добавить новый сеанс</div>

                <div className="moderator-form__grid">
                    <label className="moderator-field">
                        <span className="moderator-field__label">Фильм</span>
                        <select
                            className="moderator-field__control"
                            value={movieId}
                            onChange={(e) => setMovieId(e.target.value)}
                            required
                        >
                            {movies.map((movie) => (
                                <option key={movie.movie_id} value={movie.movie_id}>
                                    {movie.title} ({movie.duration} мин)
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="moderator-field">
                        <span className="moderator-field__label">Зал</span>
                        <select
                            className="moderator-field__control"
                            value={hallId}
                            onChange={(e) => handleHallChange(e.target.value)}
                            required
                        >
                            {halls.map((hall) => (
                                <option key={hall.hall_id} value={hall.hall_id}>
                                    {hall.name} ({hall.hall_type})
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="moderator-field">
                        <span className="moderator-field__label">Дата</span>
                        <input
                            type="date"
                            className="moderator-field__control"
                            value={sessionDate}
                            onChange={(e) => setSessionDate(e.target.value)}
                            required
                        />
                    </label>

                    <label className="moderator-field">
                        <span className="moderator-field__label">Время начала</span>
                        <input
                            type="time"
                            className="moderator-field__control"
                            value={sessionTime}
                            onChange={(e) => setSessionTime(e.target.value)}
                            required
                        />
                    </label>

                    <label className="moderator-field">
                        <span className="moderator-field__label">Цена билета (₽)</span>
                        <input
                            type="number"
                            min="50"
                            step="10"
                            className="moderator-field__control"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            required
                        />
                    </label>

                    <label className="moderator-field">
                        <span className="moderator-field__label">Буфер на уборку (мин)</span>
                        <input
                            type="number"
                            min="0"
                            max="60"
                            step="5"
                            className="moderator-field__control"
                            value={cleanupMinutes}
                            onChange={(e) => setCleanupMinutes(e.target.value)}
                        />
                    </label>
                </div>

                <div className="moderator-form__footer">
                    <div className="moderator-form__hint">
                        {estimatedEndPreview && (
                            <>
                                Окончание блока в зале: <strong>{estimatedEndPreview}</strong>
                            </>
                        )}
                    </div>

                    <button
                        type="submit"
                        className="moderator-btn moderator-btn--primary"
                        disabled={submitting}
                    >
                        {submitting ? 'Добавляем...' : '+ Добавить сеанс'}
                    </button>
                </div>
            </form>

            {/* Панель фильтрации и список сеансов */}
            <div className="moderator-card">
                <div className="moderator-list-header">
                    <div className="moderator-card__title">
                        Расписание сеансов ({filteredSessions.length})
                    </div>

                    <div className="moderator-filters">
                        <div className="moderator-date-tabs">
                            <button
                                type="button"
                                className={`moderator-chip ${filterDate === '' ? 'is-active' : ''}`}
                                onClick={() => setFilterDate('')}
                            >
                                Все даты
                            </button>
                            <button
                                type="button"
                                className={`moderator-chip ${filterDate === getTodayISO(0) ? 'is-active' : ''}`}
                                onClick={() => setFilterDate(getTodayISO(0))}
                            >
                                Сегодня
                            </button>
                            <button
                                type="button"
                                className={`moderator-chip ${filterDate === getTodayISO(1) ? 'is-active' : ''}`}
                                onClick={() => setFilterDate(getTodayISO(1))}
                            >
                                Завтра
                            </button>

                            <div
                                className={`moderator-calendar-btn ${
                                    filterDate &&
                                    filterDate !== getTodayISO(0) &&
                                    filterDate !== getTodayISO(1)
                                        ? 'is-active'
                                        : ''
                                }`}
                            >
                                <button
                                    type="button"
                                    className="moderator-calendar-btn__icon"
                                    onClick={handleOpenFilterCalendar}
                                    title="Выбрать дату в календаре"
                                    aria-label="Выбрать дату в календаре"
                                >
                                    <svg
                                        width="16"
                                        height="16"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth={2}
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                        <line x1="16" y1="2" x2="16" y2="6" />
                                        <line x1="8" y1="2" x2="8" y2="6" />
                                        <line x1="3" y1="10" x2="21" y2="10" />
                                    </svg>
                                </button>

                                {filterDate &&
                                    filterDate !== getTodayISO(0) &&
                                    filterDate !== getTodayISO(1) && (
                                        <span className="moderator-calendar-btn__value">
                                            {filterDate}
                                        </span>
                                    )}

                                <input
                                    ref={filterCalendarRef}
                                    type="date"
                                    className="moderator-calendar-btn__input"
                                    value={filterDate}
                                    onChange={(e) => setFilterDate(e.target.value)}
                                />
                            </div>
                        </div>

                        <input
                            type="text"
                            className="moderator-search-input"
                            placeholder="Поиск по фильму или залу..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>

                {loadingList && (
                    <div className="moderator-state">Загружаем расписание...</div>
                )}

                {!loadingList && filteredSessions.length === 0 && (
                    <div className="moderator-state">
                        Сеансов по выбранным параметрам не найдено
                    </div>
                )}

                {!loadingList && filteredSessions.length > 0 && (
                    <div className="moderator-sessions-list">
                        {filteredSessions.map((session) => {
                            const soldCount = Number(session.sold_tickets || 0);
                            const hallTypeClass = String(session.hall_type || '2D').toLowerCase();

                            return (
                                <div key={session.session_id} className="moderator-session-row">
                                    <div className="moderator-session-row__main">
                                        <div className="moderator-session-row__top">
                                            <span className="moderator-session-row__id">
                                                #{session.session_id}
                                            </span>
                                            <span className="moderator-session-row__movie">
                                                {session.movie_title}
                                            </span>
                                            <span
                                                className={`moderator-hall-badge moderator-hall-badge--${hallTypeClass}`}
                                            >
                                                {session.hall_name} • {session.hall_type}
                                            </span>
                                        </div>

                                        <div className="moderator-session-row__meta">
                                            <span>
                                                📅 {formatDateOnly(session.start_time)}
                                            </span>
                                            <span>•</span>
                                            <span>
                                                🕒 {formatTimeOnly(session.start_time)} — {formatTimeOnly(session.end_time)}
                                            </span>
                                            <span>•</span>
                                            <span>
                                                🎟 Продано билетов: <strong>{soldCount}</strong>
                                            </span>
                                        </div>
                                    </div>

                                    <div className="moderator-session-row__actions">
                                        <div className="moderator-session-row__price">
                                            {Number(session.price).toFixed(0)} ₽
                                        </div>

                                        <button
                                            type="button"
                                            className="moderator-btn moderator-btn--danger"
                                            disabled={deletingId === session.session_id}
                                            title={
                                                soldCount > 0
                                                    ? `Удалить сеанс и ${soldCount} купленных билетов`
                                                    : 'Удалить сеанс'
                                            }
                                            onClick={() =>
                                                handleDeleteSession(
                                                    session.session_id,
                                                    session.movie_title,
                                                    soldCount
                                                )
                                            }
                                        >
                                            {deletingId === session.session_id
                                                ? 'Удаление...'
                                                : 'Удалить'}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

export default ModeratorPanel;