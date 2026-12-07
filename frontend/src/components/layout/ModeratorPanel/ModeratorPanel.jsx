import { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import "./ModeratorPanel.scss";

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

function formatShortDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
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

function buildSessionReportRows(list) {
    return list.map((s) => {
        const price = Number(s.price) || 0;
        const sold = Number(s.sold_tickets) || 0;
        return {
            id: s.session_id,
            movie: s.movie_title || '—',
            hall: s.hall_name || '—',
            hallType: s.hall_type || '2D',
            date: formatShortDate(s.start_time),
            time: `${formatTimeOnly(s.start_time)} — ${formatTimeOnly(s.end_time)}`,
            price,
            sold,
            revenue: price * sold,
        };
    });
}

function ModeratorPanel({ showHeader = true }) {
    const [movies, setMovies] = useState([]);
    const [halls, setHalls] = useState([]);
    const [sessions, setSessions] = useState([]);

    // Поля формы добавления фильма
    const [movieTitle, setMovieTitle] = useState('');
    const [movieDuration, setMovieDuration] = useState('120');
    const [movieDirector, setMovieDirector] = useState('');
    const [movieReleaseDate, setMovieReleaseDate] = useState(() => getTodayISO(0));
    const [movieDescription, setMovieDescription] = useState('');
    const [posterFile, setPosterFile] = useState(null);
    const [posterLink, setPosterLink] = useState('');
    const [posterPreview, setPosterPreview] = useState('');
    const [creatingMovie, setCreatingMovie] = useState(false);

    // Удаление фильма по названию
    const [deleteMovieId, setDeleteMovieId] = useState('');
    const [deletingMovie, setDeletingMovie] = useState(false);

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
    const [alertClosing, setAlertClosing] = useState(false);

    const filterCalendarRef = useRef(null);
    const closeTimerRef = useRef(null);

    function showAlert(type, text) {
        if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        setAlertClosing(false);
        setFeedback({ type, text });
    }

    function dismissAlert() {
        if (!feedback.text || alertClosing) return;
        setAlertClosing(true);
        closeTimerRef.current = setTimeout(() => {
            setFeedback({ type: '', text: '' });
            setAlertClosing(false);
        }, 260);
    }

    useEffect(() => {
        if (!feedback.text || alertClosing) return;
        const autoHideTimer = setTimeout(() => {
            dismissAlert();
        }, 3500);

        return () => clearTimeout(autoHideTimer);
    }, [feedback.text, alertClosing]);

    useEffect(() => {
        return () => {
            if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        };
    }, []);

    // Превью постера при выборе файла или вводе ссылки
    useEffect(() => {
        if (posterFile) {
            const url = URL.createObjectURL(posterFile);
            setPosterPreview(url);
            return () => URL.revokeObjectURL(url);
        }
        setPosterPreview(posterLink.trim());
    }, [posterFile, posterLink]);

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

                    if (mList.length > 0) {
                        const firstId = String(mList[0].movie_id);
                        setMovieId(firstId);
                        setDeleteMovieId(firstId);
                    }
                    if (hList.length > 0) {
                        setHallId(String(hList[0].hall_id));
                        setPrice(getDefaultPriceByHallType(hList[0].hall_type));
                    }
                }
            } catch (err) {
                if (!cancelled) {
                    showAlert('error', 'Не удалось загрузить фильмы и залы');
                }
            }
        }

        loadDictionaries();
        return () => {
            cancelled = true;
        };
    }, []);

    // Держим актуальным выбранный фильм в селекте удаления
    useEffect(() => {
        if (movies.length === 0) {
            setDeleteMovieId('');
            return;
        }
        const exists = movies.some((m) => String(m.movie_id) === String(deleteMovieId));
        if (!exists) {
            setDeleteMovieId(String(movies[0].movie_id));
        }
    }, [movies, deleteMovieId]);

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
            showAlert('error', err.message);
        } finally {
            setLoadingList(false);
        }
    }

    useEffect(() => {
        fetchSessions(filterDate);
    }, [filterDate]);

    function handlePosterFileChange(e) {
        const file = e.target.files?.[0];
        if (!file) return;
        setPosterFile(file);
        setPosterLink('');
    }

    function handleClearPoster() {
        setPosterFile(null);
        setPosterLink('');
        setPosterPreview('');
    }

    async function handleCreateMovie(e) {
        e.preventDefault();

        if (!movieTitle.trim() || !movieDuration) {
            showAlert('error', 'Укажите название и длительность фильма');
            return;
        }

        try {
            setCreatingMovie(true);
            const token = localStorage.getItem('token');

            const formData = new FormData();
            formData.append('title', movieTitle.trim());
            formData.append('duration', String(Number(movieDuration)));
            if (movieDirector.trim()) formData.append('director', movieDirector.trim());
            if (movieReleaseDate) formData.append('release_date', movieReleaseDate);
            formData.append('description', movieDescription.trim());

            if (posterFile) {
                formData.append('poster', posterFile);
            } else if (posterLink.trim()) {
                formData.append('poster', posterLink.trim());
            }

            const res = await fetch(`${API_URL}/api/movies`, {
                method: 'POST',
                headers: {
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: formData,
            });

            const json = await res.json();
            if (!res.ok) {
                throw new Error(json.error || 'Не удалось добавить фильм');
            }

            const created = json.data || json;
            setMovies((prev) => [created, ...prev]);
            if (created?.movie_id) {
                const createdId = String(created.movie_id);
                setMovieId(createdId);
                setDeleteMovieId(createdId);
            }

            setMovieTitle('');
            setMovieDuration('120');
            setMovieDirector('');
            setMovieDescription('');
            handleClearPoster();

            showAlert('success', `Фильм «${created.title}» добавлен и выбран для сеанса!`);
        } catch (err) {
            showAlert('error', err.message);
        } finally {
            setCreatingMovie(false);
        }
    }

    const selectedMovieSessionsCount = useMemo(() => {
        if (!deleteMovieId) return 0;
        return sessions.filter((s) => String(s.movie_id) === String(deleteMovieId)).length;
    }, [sessions, deleteMovieId]);

    async function handleDeleteMovie() {
        if (!deleteMovieId) return;

        const targetMovie = movies.find((m) => String(m.movie_id) === String(deleteMovieId));
        const title = targetMovie?.title || `#${deleteMovieId}`;

        const confirmed = window.confirm(
            `Удалить фильм «${title}»?\nВсе его сеансы (в списке сейчас: ${selectedMovieSessionsCount}) и связанные бронирования также будут удалены.`
        );
        if (!confirmed) return;

        try {
            setDeletingMovie(true);
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_URL}/api/movies/${deleteMovieId}`, {
                method: 'DELETE',
                headers: {
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
            });

            const json = await res.json();
            if (!res.ok) {
                throw new Error(json.error || 'Не удалось удалить фильм');
            }

            const removedId = Number(deleteMovieId);
            const nextMovies = movies.filter((m) => Number(m.movie_id) !== removedId);
            setMovies(nextMovies);
            setSessions((prev) => prev.filter((s) => Number(s.movie_id) !== removedId));

            if (Number(movieId) === removedId) {
                setMovieId(nextMovies.length > 0 ? String(nextMovies[0].movie_id) : '');
            }

            showAlert('success', `Фильм «${title}» и все его сеансы удалены`);
        } catch (err) {
            showAlert('error', err.message);
        } finally {
            setDeletingMovie(false);
        }
    }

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

        if (!movieId || !hallId || !sessionDate || !sessionTime || !price) {
            showAlert('error', 'Заполните все обязательные поля');
            return;
        }

        const localDateObj = new Date(`${sessionDate}T${sessionTime}:00`);
        if (Number.isNaN(localDateObj.getTime())) {
            showAlert('error', 'Некорректные дата или время');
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

            showAlert('success', 'Сеанс успешно добавлен в расписание!');
            await fetchSessions(filterDate);
        } catch (err) {
            showAlert('error', err.message);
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
            showAlert('success', `Сеанс #${sessionId} удалён`);
        } catch (err) {
            showAlert('error', err.message);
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

    const activeFilterLabel = useMemo(() => {
        const parts = [];
        if (filterDate) parts.push(`дата: ${filterDate}`);
        if (searchQuery.trim()) parts.push(`поиск: «${searchQuery.trim()}»`);
        return parts.length > 0 ? parts.join(', ') : 'Все даты';
    }, [filterDate, searchQuery]);

    function handleExportExcel() {
        if (filteredSessions.length === 0) {
            showAlert('error', 'Нет данных для выгрузки в Excel');
            return;
        }

        const rows = buildSessionReportRows(filteredSessions);
        const totalSold = rows.reduce((sum, r) => sum + r.sold, 0);
        const totalRevenue = rows.reduce((sum, r) => sum + r.revenue, 0);

        const sheetRows = rows.map((r) => ({
            'ID': r.id,
            'Фильм': r.movie,
            'Зал': r.hall,
            'Формат': r.hallType,
            'Дата': r.date,
            'Время': r.time,
            'Цена (₽)': r.price,
            'Продано билетов': r.sold,
            'Выручка (₽)': r.revenue,
        }));

        sheetRows.push({
            'ID': 'ИТОГО',
            'Фильм': `Сеансов: ${rows.length}`,
            'Зал': '',
            'Формат': '',
            'Дата': activeFilterLabel,
            'Время': '',
            'Цена (₽)': '',
            'Продано билетов': totalSold,
            'Выручка (₽)': totalRevenue,
        });

        const ws = XLSX.utils.json_to_sheet(sheetRows);
        ws['!cols'] = [
            { wch: 10 },
            { wch: 30 },
            { wch: 18 },
            { wch: 10 },
            { wch: 14 },
            { wch: 16 },
            { wch: 14 },
            { wch: 16 },
            { wch: 15 },
        ];

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Отчёт по сеансам');
        XLSX.writeFile(wb, `sessions_report_${getTodayISO(0)}.xlsx`);

        showAlert('success', 'Отчёт в формате Excel (.xlsx) скачан');
    }

    function handleExportPdf() {
        if (filteredSessions.length === 0) {
            showAlert('error', 'Нет данных для выгрузки в PDF');
            return;
        }

        const rows = buildSessionReportRows(filteredSessions);
        const totalSold = rows.reduce((sum, r) => sum + r.sold, 0);
        const totalRevenue = rows.reduce((sum, r) => sum + r.revenue, 0);
        const createdAt = new Date().toLocaleString('ru-RU');

        const htmlRows = rows
            .map(
                (r) => `
                <tr>
                    <td>#${r.id}</td>
                    <td>${r.movie}</td>
                    <td>${r.hall} (${r.hallType})</td>
                    <td>${r.date}</td>
                    <td>${r.time}</td>
                    <td class="num">${r.price} ₽</td>
                    <td class="num">${r.sold}</td>
                    <td class="num">${r.revenue} ₽</td>
                </tr>
            `
            )
            .join('');

        const win = window.open('', '_blank', 'width=960,height=700');
        if (!win) {
            showAlert('error', 'Разрешите всплывающие окна в браузере для сохранения PDF');
            return;
        }

        win.document.write(`
            <!doctype html>
            <html lang="ru">
            <head>
                <meta charset="UTF-8" />
                <title>Отчёт по сеансам</title>
                <style>
                    body { font-family: Arial, sans-serif; color: #0f172a; margin: 24px; }
                    h1 { margin: 0 0 6px; font-size: 20px; }
                    .meta { color: #475569; font-size: 13px; margin-bottom: 16px; }
                    table { width: 100%; border-collapse: collapse; font-size: 12px; }
                    th, td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; }
                    th { background: #f1f5f9; font-weight: 700; }
                    .num { text-align: right; white-space: nowrap; }
                    tfoot td { background: #f8fafc; font-weight: 700; }
                </style>
            </head>
            <body>
                <h1>Отчёт по сеансам кинотеатра</h1>
                <div class="meta">
                    Сформирован: ${createdAt} • Фильтр: ${activeFilterLabel} • Сеансов: ${rows.length}
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Фильм</th>
                            <th>Зал</th>
                            <th>Дата</th>
                            <th>Время</th>
                            <th class="num">Цена</th>
                            <th class="num">Билетов</th>
                            <th class="num">Выручка</th>
                        </tr>
                    </thead>
                    <tbody>${htmlRows}</tbody>
                    <tfoot>
                        <tr>
                            <td colspan="6">Итого</td>
                            <td class="num">${totalSold}</td>
                            <td class="num">${totalRevenue} ₽</td>
                        </tr>
                    </tfoot>
                </table>
                <script>window.onload = function () { window.print(); };</script>
            </body>
            </html>
        `);
        win.document.close();
    }

    return (
        <div className="moderator-container" style={!showHeader ? { padding: 0 } : undefined}>
            {showHeader && (
                <div className="moderator-header">
                    <div>
                        <h1 className="moderator-header__title">Панель модератора</h1>
                        <p className="moderator-header__subtitle">
                            Управление фильмами и расписанием сеансов
                        </p>
                    </div>
                    <div className="moderator-header__badge">
                        Всего сеансов: <strong>{filteredSessions.length}</strong>
                    </div>
                </div>
            )}

            {feedback.text && (
                <div
                    role="alert"
                    className={`moderator-alert moderator-alert--${feedback.type} ${
                        alertClosing ? 'is-closing' : ''
                    }`}
                >
                    <span>{feedback.text}</span>
                    <button
                        type="button"
                        className="moderator-alert__close"
                        onClick={dismissAlert}
                    >
                        ×
                    </button>
                </div>
            )}

            {/* Карточка добавления нового фильма */}
            <form className="moderator-card moderator-form" onSubmit={handleCreateMovie}>
                <div className="moderator-card__title">Добавить новый фильм</div>

                <div className="moderator-movie-layout">
                    <div className="moderator-poster-box">
                        <div className="moderator-poster-box__preview">
                            {posterPreview ? (
                                <img src={posterPreview} alt="Превью постера" />
                            ) : (
                                <span>Нет постера</span>
                            )}
                        </div>

                        <label className="moderator-btn moderator-btn--secondary moderator-poster-box__upload">
                            Загрузить постер
                            <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={handlePosterFileChange}
                                hidden
                            />
                        </label>

                        <input
                            type="url"
                            className="moderator-field__control"
                            placeholder="Или ссылка на постер..."
                            value={posterLink}
                            onChange={(e) => {
                                setPosterFile(null);
                                setPosterLink(e.target.value);
                            }}
                        />

                        {(posterFile || posterLink) && (
                            <button
                                type="button"
                                className="moderator-btn moderator-btn--danger"
                                onClick={handleClearPoster}
                            >
                                Убрать постер
                            </button>
                        )}
                    </div>

                    <div className="moderator-movie-fields">
                        <div className="moderator-form__grid">
                            <label className="moderator-field">
                                <span className="moderator-field__label">Название фильма *</span>
                                <input
                                    type="text"
                                    className="moderator-field__control"
                                    placeholder="Например: Интерстеллар"
                                    value={movieTitle}
                                    onChange={(e) => setMovieTitle(e.target.value)}
                                    required
                                />
                            </label>

                            <label className="moderator-field">
                                <span className="moderator-field__label">Длительность (мин) *</span>
                                <input
                                    type="number"
                                    min="10"
                                    max="400"
                                    className="moderator-field__control"
                                    value={movieDuration}
                                    onChange={(e) => setMovieDuration(e.target.value)}
                                    required
                                />
                            </label>

                            <label className="moderator-field">
                                <span className="moderator-field__label">Режиссёр</span>
                                <input
                                    type="text"
                                    className="moderator-field__control"
                                    placeholder="Кристофер Нолан"
                                    value={movieDirector}
                                    onChange={(e) => setMovieDirector(e.target.value)}
                                />
                            </label>

                            <label className="moderator-field">
                                <span className="moderator-field__label">Дата выхода</span>
                                <input
                                    type="date"
                                    className="moderator-field__control"
                                    value={movieReleaseDate}
                                    onChange={(e) => setMovieReleaseDate(e.target.value)}
                                />
                            </label>
                        </div>

                        <label className="moderator-field" style={{ marginTop: '14px' }}>
                            <span className="moderator-field__label">Описание</span>
                            <textarea
                                className="moderator-field__textarea"
                                rows="3"
                                placeholder="Краткое описание фильма..."
                                value={movieDescription}
                                onChange={(e) => setMovieDescription(e.target.value)}
                            />
                        </label>
                    </div>
                </div>

                <div className="moderator-form__footer">
                    <div className="moderator-form__hint">
                        JPG, PNG или WEBP до 5 МБ (файл сохранится в uploads/posters)
                    </div>

                    <button
                        type="submit"
                        className="moderator-btn moderator-btn--primary"
                        disabled={creatingMovie}
                    >
                        {creatingMovie ? 'Сохраняем...' : '+ Добавить фильм'}
                    </button>
                </div>
            </form>

            {/* Карточка удаления фильма по названию */}
            <div className="moderator-card moderator-form">
                <div className="moderator-card__title">Удалить фильм</div>

                <div className="moderator-form__grid">
                    <label className="moderator-field">
                        <span className="moderator-field__label">Выберите фильм</span>
                        <select
                            className="moderator-field__control"
                            value={deleteMovieId}
                            onChange={(e) => setDeleteMovieId(e.target.value)}
                            disabled={movies.length === 0 || deletingMovie}
                        >
                            {movies.map((movie) => (
                                <option key={movie.movie_id} value={movie.movie_id}>
                                    {movie.title}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>

                <div className="moderator-form__footer">
                    <div className="moderator-form__hint">
                        Вместе с фильмом удалятся все его сеансы (в списке сейчас:{' '}
                        <strong>{selectedMovieSessionsCount}</strong>)
                    </div>

                    <button
                        type="button"
                        className="moderator-btn moderator-btn--danger"
                        disabled={!deleteMovieId || deletingMovie}
                        onClick={handleDeleteMovie}
                    >
                        {deletingMovie ? 'Удаление...' : 'Удалить фильм'}
                    </button>
                </div>
            </div>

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

            {/* Карточка генерации отчёта */}
            <div className="moderator-card moderator-form">
                <div className="moderator-card__title">Генерация отчёта по данным</div>

                <div className="moderator-form__footer" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }}>
                    <div className="moderator-form__hint">
                        Сеансов по фильтру ({activeFilterLabel}):{' '}
                        <strong>{filteredSessions.length}</strong>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <button
                            type="button"
                            className="moderator-btn moderator-btn--secondary"
                            disabled={filteredSessions.length === 0}
                            onClick={handleExportExcel}
                        >
                            Скачать Excel (.xlsx)
                        </button>

                        <button
                            type="button"
                            className="moderator-btn moderator-btn--primary"
                            disabled={filteredSessions.length === 0}
                            onClick={handleExportPdf}
                        >
                            Сохранить PDF
                        </button>
                    </div>
                </div>
            </div>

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