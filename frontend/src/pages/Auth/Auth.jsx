import {useState} from 'react'

import "./Auth.scss"

import LoginForm from "../../components/ui/auth/LoginForm";
import RegisterForm from "../../components/ui/auth/RegisterForm";

function Auth () {

    const [isRegister, setIsRegister] = useState(false);

    return (
        <div className="global-pageBG">

            <div className="global-cardBG auth-card">
                <div className="auth-card__logo">
                    cinemaTicket
                </div>
                <div className="auth-card__description">
                    Твои любимые фильмы в одном месте
                </div>

                <div className="auth-card__tab">
                    <div className="auth-card__tabIndicator"></div>
                    <button onClick={() => {setIsRegister(false)}} className={`auth-card__tabBtn auth-card__tabLogin ${isRegister === true ? "hidden" : ""}`}>
                        Вход
                    </button>
                    <button onClick={() => {setIsRegister(true)}} className={`auth-card__tabBtn auth-card__tabRegister ${isRegister === false ? "hidden" : ""}`}>
                        Регистрация
                    </button>
                </div>

                <LoginForm isRegister={isRegister} />

                <RegisterForm isRegister={isRegister} />

            </div>

        </div>
    )
}

export default Auth;