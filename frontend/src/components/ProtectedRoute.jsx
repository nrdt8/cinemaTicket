import { Navigate } from "react-router-dom";
import useAuth from "../context/useAuth.jsx";

const ADMIN_ROLE_ID = 2;
const MODERATOR_ROLE_ID = 3;

function ProtectedRoute({ children, requireModerator = false, requireAdmin = false }) {
    const { user, loading } = useAuth();

    if (loading) {
        return <p className="global-pageBG">Загрузка...</p>;
    }

    if (!user) {
        return <Navigate to="/auth" replace />;
    }

    const roleId = Number(user.role_id);

    if (requireAdmin && roleId !== ADMIN_ROLE_ID) {
        return <Navigate to="/catalog" replace />;
    }

    if (requireModerator && roleId !== MODERATOR_ROLE_ID && roleId !== ADMIN_ROLE_ID) {
        return <Navigate to="/catalog" replace />;
    }

    return children;
}

export default ProtectedRoute;