import { Routes, Route } from "react-router-dom";

import "./styles/main.scss";
import Catalog from "./pages/Catalog/Catalog.jsx";
import Profile from "./pages/Profile/Profile.jsx";
import Auth from "./pages/Auth/Auth.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Moderator from "./pages/Moderator/Moderator.jsx";
import Admin from "./pages/Admin/Admin.jsx";

function App() {
    return (
        <Routes>
            <Route
                path="/"
                element={
                    <ProtectedRoute>
                        <Catalog />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/catalog"
                element={
                    <ProtectedRoute>
                        <Catalog />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/profile"
                element={
                    <ProtectedRoute>
                        <Profile />
                    </ProtectedRoute>
                }
            />


            <Route
                path="/moderator"
                element={
                    <ProtectedRoute requireModerator>
                        <Moderator />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/admin"
                element={
                    <ProtectedRoute requireAdmin>
                        <Admin />
                    </ProtectedRoute>
                }
            />


            <Route path="/auth" element={<Auth />} />
        </Routes>
    );
}

export default App;