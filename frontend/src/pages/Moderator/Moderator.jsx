import Navigator from '../../components/layout/Navigator/Navigator.jsx';
import ModeratorPanel from '../../components/layout/ModeratorPanel/ModeratorPanel.jsx';

import "./Moderator.scss"

function Moderator() {
    return (
        <div className="global-pageBG">
            <Navigator isActive="Moderator" />
            <div className="page-container">
                <div className="moderator-container">
                    <ModeratorPanel showHeader />
                </div>
            </div>
        </div>
    );
}

export default Moderator;