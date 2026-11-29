import {useState} from 'react'
import {useNavigate} from "react-router-dom";
import useAuth from '../../../context/useAuth.jsx';

import AuthInput from "../inputs/AuthInput/AuthInput.jsx";
import UserIcon from "../icons/UserIcon.jsx";
import LockIcon from "../icons/LockIcon.jsx";
import AuthButton from "../buttons/AuthButton/AuthButton.jsx";

const LoginForm = ({isRegister}) => {
    const [login, setLogin] = useState("");
    const [password, setPassword] = useState("");

    const [message, setMessage] = useState("");

    const { setUser } = useAuth();

    const errors = {
        INVALID_FIELD_TYPE: "Некорректные данные",
        FIELDS_REQUIRED: "Заполните все поля",
        INVALID_CREDENTIALS: "Неверный логин или пароль",
        INTERNAL_SERVER_ERROR: "Ошибка сервера. Попробуйте позже"
    };

    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault()

        try {
            const response = await fetch(
                "http://localhost:3000/api/auth/login",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        login: login,
                        password: password,
                    })
                }
            )

            const data = await response.json();

            if (!response.ok) {
                setMessage(errors[data.error] || "Произошла неизвестная ошибка")
                return
            }

            localStorage.setItem("token", data.token);

            const profileResponse = await fetch(
                "http://localhost:3000/api/auth/profile",
                {
                    headers: {
                        Authorization: `Bearer ${data.token}`,
                    },
                }
            );

            const profileData = await profileResponse.json();

            if (!profileResponse.ok) {
                throw new Error("Не удалось получить профиль");
            }

            setUser(profileData.data);

            navigate("/catalog");


        } catch (err) {
            setMessage(err.message)
        }
    }

    return (
        <form onSubmit={handleSubmit} className={`auth-login ${isRegister === true ? "hidden" : ""}`}>
            <AuthInput
                icon={UserIcon}
                label="Login"
                name="Login"
                placeholder="Login"
                autoComplete="Login"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                required
                className="auth-card__inputs"
            />

            <AuthInput
                icon={LockIcon}
                label="Пароль"
                type="password"
                name="password"
                placeholder="Пароль"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="auth-card__inputs"
            />

            <AuthButton className="auth-card__buttons" type="submit">
                Войти
            </AuthButton>

            <label className="auth-card__label">{message}</label>

        </form>
    )
}

export default LoginForm