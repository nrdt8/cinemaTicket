import "./SessionCard.scss"

function formatTime(value) {
    if (!value) return '19:20';
    if (typeof value === 'string' && /^\d{1,2}:\d{2}$/.test(value.trim())) {
        return value.trim();
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatHallType(hallType) {
    if (!hallType) return '2D';
    const normalized = String(hallType).trim().toLowerCase();
    if (normalized === 'imax') return 'IMAX';
    if (normalized === '3d') return '3D';
    if (normalized === 'vip') return 'VIP';
    if (normalized === 'standard' || normalized === '2d') return '2D';
    return String(hallType).toUpperCase();
}

function formatPrice(price) {
    if (price === undefined || price === null || price === '') return '';
    if (typeof price === 'number') return `${price} ₽`;
    const str = String(price).trim();
    return str.includes('₽') || str.toLowerCase().includes('руб') ? str : `${str} ₽`;
}

function SessionCard({
                         session,
                         time,
                         hallType,
                         price,
                         hallName,
                         isSelected = false,
                         onSelect,
                     }) {
    const displayTime = formatTime(time ?? session?.time ?? session?.session_date);
    const displayFormat = formatHallType(
        hallType ?? session?.hallType ?? session?.hall_type ?? session?.format
    );
    const displayPrice = formatPrice(price ?? session?.price);
    const displayHall =
        hallName ??
        session?.hallName ??
        session?.hall_name ??
        session?.name ??
        (session?.number_hall ? `Зал №${session.number_hall}` : 'Зал 1');

    const handleClick = () => {
        if (onSelect) {
            onSelect(session || {
                time: displayTime,
                hallType: displayFormat,
                price,
                hallName: displayHall,
            });
        }
    };

    return (
        <button
            type="button"
            className={`session-item ${isSelected ? 'is-selected' : ''} session-item--${displayFormat.toLowerCase()}`}
            onClick={handleClick}
        >
            <div className="session-item__top">
                <span className="session-item__time">{displayTime}</span>
                <span className="session-item__format">{displayFormat}</span>
            </div>

            <div className="session-item__bottom">
                {displayPrice && <span className="session-item__price">{displayPrice}</span>}
                {displayPrice && displayHall && (
                    <span className="session-item__dot">•</span>
                )}
                {displayHall && <span className="session-item__hall">{displayHall}</span>}
            </div>
        </button>
    );
}

export default SessionCard;