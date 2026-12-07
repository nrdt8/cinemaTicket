import { useEffect, useMemo, useRef, useState } from 'react';
import './Catalog.scss';

import Navigator from '../../components/layout/Navigator/Navigator.jsx';
import FilmCard from '../../components/layout/FilmCard/FilmCard.jsx';
import SeatModal from '../../components/layout/SeatModal/SeatModal.jsx';

const API_URL = 'http://localhost:3000';
const DAYS_COUNT = 5;
const FORMAT_FILTERS = ['Все', 'IMAX', 'VIP'];

function formatDateISO(dayOffset = 0) {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatDayLabel(dayOffset) {
    if (dayOffset === 0) return 'Сегодня';
    if (dayOffset === 1) return 'Завтра';

    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    return d.toLocaleDateString('ru-RU', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    });
}

function formatCustomDateLabel(isoDate) {
    if (!isoDate) return '';
    const [year, month, day] = isoDate.split('-').map(Number);
    const d = new Date(year, (month || 1) - 1, day || 1);
    if (Number.isNaN(d.getTime())) return isoDate;

    const todayISO = formatDateISO(0);
    const tomorrowISO = formatDateISO(1);
    if (isoDate === todayISO) return 'Сегодня';
    if (isoDate === tomorrowISO) return 'Завтра';

    return d.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'short',
        year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
    });
}

export function isSessionStartedOrPast(session) {
    if (!session?.start_time) return false;
    const start = new Date(session.start_time);
    return !Number.isNaN(start.getTime()) && start <= new Date();
}

function Catalog() {
    const [movies, setMovies] = useState([]);
    const [selectedDate, setSelectedDate] = useState(() => formatDateISO(0));
    const [selectedFormat, setSelectedFormat] = useState('Все');
    const [searchInput, setSearchInput] = useState('');
    const [activeSearch, setActiveSearch] = useState('');
    const [activeSessionId, setActiveSessionId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [toastMessage, setToastMessage] = useState('');

    const dateInputRef = useRef(null);

    useEffect(() => {
        if (!toastMessage) return;
        const timer = setTimeout(() => setToastMessage(''), 3200);
        return () => clearTimeout(timer);
    }, [toastMessage]);

    const dayTabs = Array.from({ length: DAYS_COUNT }, (_, idx) => ({
        offset: idx,
        iso: formatDateISO(idx),
        label: formatDayLabel(idx),
    }));

    const matchedTab = dayTabs.find((tab) => tab.iso === selectedDate);
    const selectedDayLabel = matchedTab
        ? matchedTab.label
        : formatCustomDateLabel(selectedDate);

    const isCustomDate = !matchedTab && Boolean(selectedDate);

    function handleOpenCalendar() {
        const input = dateInputRef.current;
        if (!input) return;

        if (typeof input.showPicker === 'function') {
            input.showPicker();
        } else {
            input.focus();
            input.click();
        }
    }

    useEffect(() => {
        if (!selectedDate) return;
        let cancelled = false;

        async function fetchSchedule() {
            try {
                setLoading(true);
                setError('');

                const params = new URLSearchParams({ date: selectedDate });
                if (selectedFormat && selectedFormat !== 'Все') {
                    params.set('hallType', selectedFormat);
                }

                const res = await fetch(`${API_URL}/api/movies/schedule?${params.toString()}`);
                const json = await res.json();

                if (!res.ok) {
                    throw new Error(json.error || 'Не удалось загрузить расписание');
                }

                if (!cancelled) {
                    const list = Array.isArray(json) ? json : json.data || [];
                    setMovies(list);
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

        fetchSchedule();
        return () => {
            cancelled = true;
        };
    }, [selectedDate, selectedFormat]);

    function handleSearchSubmit(e) {
        e.preventDefault();
        const trimmed = searchInput.trim();
        setSelectedFormat('Все');
        setActiveSearch(trimmed);
    }

    function handleClearSearch() {
        setSearchInput('');
        setActiveSearch('');
    }

    function handleSelectSession(session) {
        if (isSessionStartedOrPast(session)) {
            setToastMessage('Этот сеанс уже начался или прошёл — бронирование закрыто');
            return;
        }
        setActiveSessionId(session.session_id);
    }

    const visibleMovies = useMemo(() => {
        if (!activeSearch) return movies;
        const needle = activeSearch.toLowerCase();
        return movies.filter((movie) =>
            String(movie.title || '').toLowerCase().includes(needle)
        );
    }, [movies, activeSearch]);

    return (
        <div className="global-pageBG">
            <Navigator isActive="Catalog" />

            <div className="page-container">
                <div className="catalog-container">
                    {toastMessage && (
                        <div className="catalog-toast" role="alert">
                            <span>{toastMessage}</span>
                            <button
                                type="button"
                                className="catalog-toast__close"
                                onClick={() => setToastMessage('')}
                            >
                                ×
                            </button>
                        </div>
                    )}

                    {/* Отдельный верхний блок поиска */}
                    <form className="catalog-search-bar" onSubmit={handleSearchSubmit}>
                        <input
                            type="text"
                            className="catalog-search-bar__input"
                            placeholder={`Поиск фильма на дату: ${selectedDayLabel}...`}
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                        />
                        <button type="submit" className="catalog-search-bar__btn">
                            Поиск
                        </button>
                        {activeSearch && (
                            <button
                                type="button"
                                className="catalog-search-bar__reset"
                                onClick={handleClearSearch}
                            >
                                Сбросить
                            </button>
                        )}
                    </form>

                    {/* Панель выбора даты и формата зала */}
                    <div className="catalog-filters">
                        <div className="catalog-dates">
                            {dayTabs.map((tab) => (
                                <button
                                    key={tab.iso}
                                    type="button"
                                    className={`catalog-date-btn ${selectedDate === tab.iso ? 'is-active' : ''}`}
                                    onClick={() => setSelectedDate(tab.iso)}
                                >
                                    {tab.label}
                                </button>
                            ))}

                            <div className={`catalog-date-picker ${isCustomDate ? 'is-active' : ''}`}>
                                <button
                                    type="button"
                                    className="catalog-date-picker__icon-btn"
                                    onClick={handleOpenCalendar}
                                    aria-label="Выбрать дату в календаре"
                                    title="Выбрать дату в календаре"
                                >
                                    <svg
                                        width="16"
                                        height="16"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                        <line x1="16" y1="2" x2="16" y2="6" />
                                        <line x1="8" y1="2" x2="8" y2="6" />
                                        <line x1="3" y1="10" x2="21" y2="10" />
                                    </svg>
                                </button>

                                {isCustomDate && (
                                    <span className="catalog-date-picker__value">
                                        {selectedDayLabel}
                                    </span>
                                )}

                                <input
                                    ref={dateInputRef}
                                    type="date"
                                    className="catalog-date-picker__input"
                                    value={selectedDate}
                                    onChange={(e) => {
                                        if (e.target.value) {
                                            setSelectedDate(e.target.value);
                                        }
                                    }}
                                />
                            </div>
                        </div>

                        <div className="catalog-formats">
                            {FORMAT_FILTERS.map((fmt) => (
                                <button
                                    key={fmt}
                                    type="button"
                                    className={`catalog-format-btn ${selectedFormat === fmt ? 'is-active' : ''}`}
                                    onClick={() => setSelectedFormat(fmt)}
                                >
                                    {fmt}
                                </button>
                            ))}
                        </div>
                    </div>

                    {activeSearch && !loading && !error && (
                        <div className="catalog-search-info">
                            На дату «{selectedDayLabel}» по запросу «{activeSearch}» найдено фильмов: {visibleMovies.length}
                        </div>
                    )}

                    {loading && <div className="catalog-state">Загружаем сеансы...</div>}
                    {!loading && error && <div className="catalog-state catalog-state--error">{error}</div>}
                    {!loading && !error && visibleMovies.length === 0 && (
                        <div className="catalog-state">
                            {activeSearch
                                ? `На дату «${selectedDayLabel}» фильм «${activeSearch}» не найден`
                                : 'На выбранную дату и формат сеансов нет'}
                        </div>
                    )}

                    {!loading &&
                        !error &&
                        visibleMovies.map((movie) => (
                            <FilmCard
                                key={movie.movie_id}
                                movie={movie}
                                sessions={Array.isArray(movie.sessions) ? movie.sessions : []}
                                onSelectSession={handleSelectSession}
                            />
                        ))}
                </div>
            </div>

            <SeatModal
                sessionId={activeSessionId}
                onClose={() => setActiveSessionId(null)}
            />
        </div>
    );
}

export default Catalog;