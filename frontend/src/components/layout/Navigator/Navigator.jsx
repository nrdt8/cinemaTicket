import useAuth from "../../../context/useAuth.jsx";
import {useNavigate} from "react-router-dom";
import "./Navigator.scss"
import NavButton from "../../ui/buttons/NavButton/NavButton.jsx";


import UserIcon from "../../ui/icons/UserIcon.jsx";
import CatalogIcon from "../../ui/icons/CatalogIcon.jsx";
import AdminIcon from "../../ui/icons/AdminIcon.jsx";
import ExitIcon from "../../ui/icons/ExitIcon.jsx";

function Navigator({ isActive }) {

    const navigate = useNavigate();

    const { user, setUser } = useAuth();

    const handleExit = () => {
        localStorage.removeItem("token");
        setUser(null);
        navigate("/auth");
    };


    if (!user) {
        return <div className="global-pageBG">Загрузка профиля...</div>;
    }

    return (
        <div className="navigator">
            <div className="navigator__top">
                <div className="navigator__logo">
                    <button onClick={() => {navigate('/catalog')}}>
                        CinemaTicket
                    </button>
                </div>

                <nav className="navigator__nav">

                    <ul className="navigator__nav__list">
                        <li className="navigator__nav__list__item">

                            <NavButton icon={UserIcon} onClick={() => {navigate('/profile')}} isActive={isActive} forButton="Profile">
                                Профиль
                            </NavButton>

                        </li>

                        <li className="navigator__nav__list__item">

                            <NavButton icon={CatalogIcon} onClick={() => {navigate('/catalog')}} isActive={isActive} forButton="Catalog">
                                Каталог
                            </NavButton>

                        </li>


                        {user?.role_id === 3 && (
                                <li className="navigator__nav__list__item">

                                    <NavButton icon={AdminIcon} onClick={() => {navigate('/moderator')}} isActive={isActive} forButton="Moderator">
                                        Модератор
                                    </NavButton>

                                </li>
                            )

                        }

                        {user?.role_id === 2 && (
                                <li className="navigator__nav__list__item">

                                    <NavButton icon={AdminIcon} onClick={() => {navigate('/admin')}} isActive={isActive} forButton="Admin">
                                        Админ
                                    </NavButton>

                                </li>
                            )
                        }

                    </ul>




                </nav>
            </div>

            <div className="navigator__bottom">
                <div className="navigator__exit">
                    <NavButton icon={ExitIcon} onClick={handleExit} exit={true}>
                        Выйти
                    </NavButton>


                </div>
            </div>
        </div>
    )
}

export default Navigator;