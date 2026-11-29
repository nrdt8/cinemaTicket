import AuthInput from "../inputs/AuthInput/AuthInput.jsx";
import UserIcon from "../icons/UserIcon.jsx";
import {useState} from "react";
import LockIcon from "../icons/LockIcon.jsx";
import AuthButton from "../buttons/AuthButton/AuthButton.jsx";
import {useNavigate} from "react-router-dom";
import useAuth from "../../../context/useAuth.jsx";

const RegisterForm = ({isRegister}) => {
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [login, setLogin] = useState("");
    const [password, setPassword] = useState("");

    const [message, setMessage] = useState("");

    const { setUser } = useAuth();

    const errors = {
        INVALID_FIELD_TYPE: "Некорректные данные",
        FIELDS_REQUIRED: "Заполните все поля",
        INVALID_LOGIN: "Логин должен содержать 3–20 символов (латинские буквы, цифры, _ или -)",
        INVALID_NAME: "Имя и фамилия должны содержать от 2 до 50 букв",
        INVALID_PASSWORD: "Пароль должен содержать от 8 до 72 символов",
        LOGIN_ALREADY_EXISTS: "Этот логин уже занят",
        INTERNAL_SERVER_ERROR: "Ошибка сервера. Попробуйте позже",
        INVALID_CREDENTIALS: "Неверный логин или пароль",
    };

    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const response = await fetch(
                "http://localhost:3000/api/auth/register",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        first_name: firstName,
                        last_name: lastName,
                        login: login,
                        password: password,
                    })
                })

            const data = await response.json();

            if (!response.ok) {
                setMessage(errors[data.error] || "Произошла неизвестная ошибка")
                return;
            }

            const responseLogin = await fetch(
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

            const dataLogin = await responseLogin.json();

            if (!responseLogin.ok) {
                setMessage(errors[dataLogin.error] || "Произошла неизвестная ошибка")
                return
            }

            localStorage.setItem("token", dataLogin.token);

            const profileResponse = await fetch(
                "http://localhost:3000/api/auth/profile",
                {
                    headers: {
                        Authorization: `Bearer ${dataLogin.token}`,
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
            setMessage(err.message);
        }

    };

    return (
        <form onSubmit={handleSubmit} className={`auth-register ${isRegister === false ? "hidden" : ""}`}>
            <AuthInput
                icon={UserIcon}
                label="First Name"
                name="firstName"
                placeholder="First Name"
                autoComplete="given-name"
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
                required
                className="auth-card__inputs"
            />

            <AuthInput
                icon={UserIcon}
                label="Last Name"
                name="lastName"
                placeholder="Last Name"
                autoComplete="family-name"
                value={lastName}
                onChange={e => setLastName(e.target.value)}
                required
                className="auth-card__inputs"
            />

            <AuthInput
                icon={UserIcon}
                label="Login"
                name="login"
                placeholder="Login"
                autoComplete="username"
                value={login}
                onChange={e => setLogin(e.target.value)}
                required
                className="auth-card__inputs"
            />

            <AuthInput
                icon={LockIcon}
                label="Пароль"
                type="password"
                name="password"
                placeholder="Пароль"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="auth-card__inputs"
            />

            <AuthButton className="auth-card__buttons" type="submit">
                Зарегистрироваться
            </AuthButton>

            <label className="auth-card__label">{message}</label>

        </form>
    )
}

export default RegisterForm