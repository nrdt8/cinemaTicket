import "./NavButton.scss"

function NavButton({icon: Icon, isActive, forButton, children, onClick, exit}) {
    return (

        <button
            className={`navigator__button ${forButton && isActive === forButton ? "active" : ""} ${exit ? "exit" : ""}`}
            onClick={onClick}
        >

            {
                Icon && (
                    <span className="navigator__button__icon">
                        <Icon></Icon>
                    </span>

                )
            }

            <span>{children}</span>
        </button>

    )

}

export default NavButton;