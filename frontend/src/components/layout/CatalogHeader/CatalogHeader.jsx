import "./CatalogHeader.scss"

const FORMATS = ['Все', 'IMAX', '2D', '3D / Atmos'];

const WEEKDAYS_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const MONTHS_SHORT = [
    'янв', 'фев', 'мар', 'апр', 'май', 'июн',
    'июл', 'авг', 'сен', 'окт', 'ноя', 'дек',
];
const MONTHS_GENITIVE = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

function buildDays(count = 14) {
    const base = new Date();
    base.setHours(0, 0, 0, 0);

    return Array.from({ length: count }, (_, idx) => {
        const d = new Date(base);
        d.setDate(base.getDate() + idx);

        const dayNum = d.getDate();
        const weekday = WEEKDAYS_SHORT[d.getDay()];
        const monthShort = MONTHS_SHORT[d.getMonth()];
        const monthGenitive = MONTHS_GENITIVE[d.getMonth()];

        let topLabel = weekday;
        if (idx === 0) topLabel = `Сегодня • ${weekday}`;
        else if (idx === 1) topLabel = `Завтра • ${weekday}`;

        const headingDate =
            idx === 0
                ? `сегодня, ${dayNum} ${monthGenitive}`
                : idx === 1
                    ? `завтра, ${dayNum} ${monthGenitive}`
                    : `${weekday.toLowerCase()}, ${dayNum} ${monthGenitive}`;

        return {
            key: d.toISOString().slice(0, 10),
            topLabel,
            dayNum,
            monthShort,
            headingDate,
        };
    });
}

function getMoviesCountText(count) {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return `${count} фильм`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} фильма`;
    return `${count} фильмов`;
}

function CatalogHeader({
                           selectedDayIndex = 0,
                           onSelectDay,
                           selectedFormat = 'Все',
                           onSelectFormat,
                           moviesCount = 0,
                       }) {
    const days = buildDays(14);
    const currentDay = days[selectedDayIndex] || days[0];

    const shiftDay = (delta) => {
        if (!onSelectDay) return;
        const next = Math.min(days.length - 1, Math.max(0, selectedDayIndex + delta));
        onSelectDay(next);
    };

    return (
        <header className="catalog-header-block">
            <div className="days-bar">
                <button
                    type="button"
                    className="days-icon-btn"
                    aria-label="Календарь"
                    onClick={() => onSelectDay && onSelectDay(0)}
                >
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <rect x="3" y="5" width="18" height="16" rx="3" />
                        <path d="M16 3v4M8 3v4M3 10h18" />
                    </svg>
                </button>

                <div className="days-list" role="tablist" aria-label="Выбор дня">
                    {days.slice(0, 7).map((day, idx) => {
                        const isActive = idx === selectedDayIndex;
                        return (
                            <button
                                key={day.key}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                className={`day-card ${isActive ? 'is-active' : ''}`}
                                onClick={() => onSelectDay && onSelectDay(idx)}
                            >
                                <span className="day-card__top">{day.topLabel}</span>
                                <span className="day-card__bottom">
                                    <strong>{day.dayNum}</strong> {day.monthShort}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div className="days-arrows">
                    <button
                        type="button"
                        className="days-arrow-btn"
                        aria-label="Следующий день"
                        onClick={() => shiftDay(1)}
                    >
                        ›
                    </button>
                    <button
                        type="button"
                        className="days-arrow-btn"
                        aria-label="Предыдущий день"
                        onClick={() => shiftDay(-1)}
                    >
                        ‹
                    </button>
                </div>
            </div>

            <div className="catalog-subbar">
                <div className="catalog-subbar__left">
                    <h1 className="catalog-heading-title">
                        Сеансы на {currentDay.headingDate}
                    </h1>
                    <span className="catalog-movies-pill">
                        {getMoviesCountText(moviesCount)}
                    </span>
                </div>

                <div className="format-filters" role="group" aria-label="Фильтр по формату">
                    {FORMATS.map((fmt) => {
                        const isActive = selectedFormat === fmt;
                        return (
                            <button
                                key={fmt}
                                type="button"
                                className={`format-btn ${isActive ? 'is-active' : ''}`}
                                onClick={() => onSelectFormat && onSelectFormat(fmt)}
                            >
                                {fmt}
                            </button>
                        );
                    })}
                </div>
            </div>
        </header>
    );
}

export default CatalogHeader;