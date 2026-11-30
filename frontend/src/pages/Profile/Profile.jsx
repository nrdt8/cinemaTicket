import "./Profile.scss"


import Navigator from '../../components/layout/Navigator/Navigator.jsx'
import UserIcon from "../../components/ui/icons/UserIcon.jsx";
import AdminIcon from "../../components/ui/icons/AdminIcon.jsx";
import DateIcon from "../../components/ui/icons/DateIcon.jsx";
import useAuth from "../../context/useAuth.jsx";
import NavButton from "../../components/ui/buttons/NavButton/NavButton.jsx";
import ExitIcon from "../../components/ui/icons/ExitIcon.jsx";

function Profile () {

    const { user } = useAuth();

    console.log(user);

    const role = {
        1: "Пользователь",
        2: "Админ",
        3: "Модератор"
    }

    return (
        <div className="global-pageBG">
            <Navigator isActive="Profile" />

            <div className="page-container">

                <div className="profile-container">

                    <div className="profile__header">
                        <div className="profile__header__logo">
                            <img src="/images/user/icon.jpg" alt=""/>
                        </div>
                        <div className="profile__header__info">
                            <div className="profile__header__info__name">
                                {user.first_name} {user.last_name}
                            </div>
                            <div className="profile__header__info__login">
                                {user.login}
                            </div>
                            <span className="profile__header__info__role">
                                {role[user.role_id]}
                            </span>

                        </div>
                    </div>

                    <div className="profile__info">
                        <div className="profile__info__header">
                            Информация о аккаунте
                        </div>

                        <div className="profile__info__pannel">
                            <div className="profile__info__pannel__line">
                                <div className="profile__info__pannel__line__title">
                                    <div className="profile__info__pannel__line__title__icon">
                                        <UserIcon></UserIcon>
                                    </div>
                                    <div className="profile__info__pannel__line__title__icon__text">
                                        Логин
                                    </div>
                                </div>
                                <div className="profile__info__pannel__line__hui">
                                    {user.login}
                                </div>
                            </div>

                            <div className="profile__info__pannel__line">
                                <div className="profile__info__pannel__line__title">
                                    <div className="profile__info__pannel__line__title__icon">
                                        <DateIcon></DateIcon>
                                    </div>
                                    <div className="profile__info__pannel__line__title__icon__text">
                                        Дата регистрации
                                    </div>
                                </div>
                                <div className="profile__info__pannel__line__hui">
                                    {new Date(user.created_at).toLocaleDateString("ru-RU")}
                                </div>
                            </div>

                            <div className="profile__info__pannel__line last">
                                <div className="profile__info__pannel__line__title">
                                    <div className="profile__info__pannel__line__title__icon">
                                        <AdminIcon></AdminIcon>
                                    </div>
                                    <div className="profile__info__pannel__line__title__icon__text">
                                        Роль
                                    </div>
                                </div>
                                <div className="profile__info__pannel__line__hui">
                                    {role[user.role_id]}
                                </div>
                            </div>
                        </div>

                    </div>


                </div>
            </div>
        </div>
    )
}

export default Profile;