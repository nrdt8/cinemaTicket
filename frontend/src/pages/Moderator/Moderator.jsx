import Navigator from '../../components/layout/Navigator/Navigator.jsx';
import ModeratorPanel from '../../components/layout/ModeratorPanel/ModeratorPanel.jsx';

function Moderator() {
    return (
        <div className="global-pageBG">
            <Navigator isActive="Moderator" />
            <div className="page-container">
                <ModeratorPanel showHeader />
            </div>
        </div>
    );
}

export default Moderator;