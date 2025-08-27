import { Link, NavLink, useNavigate, useLocation }from "react-router-dom";
import { useEffect, useState } from "react";


export default function Topbar() {

        
    const navigate = useNavigate();
    const location = useLocation(); // route değişince yeniden render tetikler
    const loggedIn = !!localStorage.getItem("token"); // state yok, her render yeniden okunur

    const link = { marginRight: 12, textDecoration: "none" } as const;
    const active: React.CSSProperties = { fontWeight: 700, textDecoration: "underline" };


    return (
        <nav style={{ padding: 12, borderBottom: "1px solid #eee", display: "flex", alignItems: "center" }}>
            <Link to="/" style={{ ...link, marginRight: 24 }}>PersonelTakip</Link>

            {loggedIn ? (
                <>
                    <NavLink to="/profile" style={({ isActive }) => ({ ...link, ...(isActive ? active : {}) })}>Profil</NavLink>
                    <NavLink to="/works" style={({ isActive }) => ({ ...link, ...(isActive ? active : {}) })}>İşler</NavLink>
                    <span style={{ flex: 1 }} />
                    <button
                        type="button"
                        onClick={() => {
                            localStorage.removeItem("token");
                            navigate("/login", { replace: true });
                        }}
                    >
                        Çıkış
                    </button>
                </>
            ) : (
                <>
                    <span style={{ flex: 1 }} />
                         <NavLink to="/login" style={({ isActive }) => ({ ...link, ...(isActive ? active : {}) })}>Giriş</NavLink>
                </>
            )}
        </nav>
    );
}
