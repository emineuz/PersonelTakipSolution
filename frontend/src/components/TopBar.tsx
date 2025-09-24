// src/components/TopBar.tsx
import { Link, NavLink, useNavigate } from "react-router-dom";
import "./../App.css";

export default function Topbar() {
    const navigate = useNavigate();

    const loggedIn = !!localStorage.getItem("token");
    const isAdmin =
        (localStorage.getItem("role") || "").toLowerCase() === "admin";

    const linkClass = ({ isActive }: { isActive: boolean }) =>
        `navlink ${isActive ? "active" : ""}`;

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        navigate("/login", { replace: true });
    };

    return (
        <header className="topbar">
            {/* Brand → "/" (RootRedirect akıllı yönlendiriyor) */}
            <Link to="/" className="logo">PersonelTakip</Link>

            {/* Üst sekmeler (sadece girişliyken) */}
            {loggedIn && (
                <>
                    <NavLink to="/profile" className={linkClass}>Profil</NavLink>
                    <NavLink to="/works" className={linkClass}>İşler</NavLink>
                    {isAdmin && (
                        <NavLink to="/admin/users" className={linkClass}>Kullanıcılar</NavLink>
                    )}
                </>
            )}

            <div className="spacer" />

            {/* Sağ taraf (Giriş/Çıkış) */}
            {loggedIn ? (
                <button className="btn ghost" onClick={handleLogout}>
                    Çıkış
                </button>
            ) : (
                <NavLink to="/login" className={linkClass}>
                    Giriş
                </NavLink>
            )}
        </header>
    );
}
