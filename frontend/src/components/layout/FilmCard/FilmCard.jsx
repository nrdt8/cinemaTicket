import "./FilmCard.scss";
import fallbackPoster from "../../../../../backend/uploads/posters/kolobok.jpg";
import SessionCard from "../../ui/cards/SessionCard/SessionCard.jsx";

const API_URL = "http://localhost:3000";

function formatDuration(minutes) {
    if (!minutes && minutes !== 0) return "";
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}мин`;
    if (mins === 0) return `${hours}ч`;
    return `${hours}ч ${mins}мин`;
}

function formatYear(releaseDate) {
    if (!releaseDate) return "";
    const date = new Date(releaseDate);
    if (Number.isNaN(date.getTime())) return String(releaseDate);
    return date.getFullYear();
}

function formatSessionTime(startTime) {
    if (!startTime) return "";
    const date = new Date(startTime);
    if (Number.isNaN(date.getTime())) return String(startTime);
    return date.toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

function resolvePosterSrc(poster) {
    if (!poster) return fallbackPoster;
    if (poster.startsWith("http://") || poster.startsWith("https://")) return poster;

    // Убираем ведущий слеш, если есть
    const cleanPath = poster.replace(/^\/+/, "");

    // Если в БД уже лежит путь вида "uploads/..."
    if (cleanPath.startsWith("uploads/")) {
        return `${API_URL}/${cleanPath}`;
    }

    // Если в БД лежит просто имя файла (например, "kolobok.jpg")
    return `${API_URL}/uploads/posters/${cleanPath}`;
}

function FilmCard({ movie, sessions = [], onSelectSession }) {
    if (!movie) return null;

    const year = formatYear(movie.release_date);
    const durationText = formatDuration(movie.duration);
    const posterSrc = resolvePosterSrc(movie.poster);

    return (
        <div className="filmCard">
            <div className="filmCard-container">
                <div className="filmCard__content">
                    <img
                        className="filmCard__images"
                        src={posterSrc}
                        alt={movie.title || "Постер фильма"}
                        onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = fallbackPoster;
                        }}
                    />

                    <div className="filmCard__block">
                        <div className="filmCard__title">
                            {movie.title}
                        </div>

                        <div className="filmCard__about">
                            {year && <span>{year}</span>}
                            {year && durationText && <span>•</span>}
                            {durationText && <span>{durationText}</span>}
                            {movie.director && (
                                <>
                                    <span>•</span>
                                    <span>{movie.director}</span>
                                </>
                            )}
                        </div>

                        {movie.description && (
                            <div className="filmCard__description">
                                {movie.description}
                            </div>
                        )}

                        <div className="filmCard__sessions">
                            <div className="filmCard__sessions__header">
                                <div className="filmCard__sessions__header__spans">
                                    <span>СЕАНСЫ</span>
                                </div>

                                <div className="filmCard__sessions__header__buttons">
                                    Нажмите на время для выбора мест
                                </div>
                            </div>

                            <div className="filmCard__sessions__cards">
                                {sessions.map((session) => (
                                    <SessionCard
                                        key={session.session_id}
                                        time={formatSessionTime(session.start_time)}
                                        hallType={session.hall_type}
                                        price={Number(session.price)}
                                        hallName={session.hall_name}
                                        onSelect={() => {
                                            if (onSelectSession) {
                                                onSelectSession(session);
                                            } else {
                                                console.log("Выбран сеанс:", session);
                                            }
                                        }}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default FilmCard;