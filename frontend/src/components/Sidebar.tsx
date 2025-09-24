// src/components/Sidebar.tsx
import { NavLink } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "../services/http";

export default function Sidebar() {
    const [isAdmin, setIsAdmin] = useState(false);

    useEffect(() => {
        api.get("/Auth/profile")
            .then(res => {
                const roles: string[] = res?.data?.roles ?? [];
                setIsAdmin(roles.includes("Admin"));
            })
            .catch(() => setIsAdmin(false));
    }, []);

    return (
        <aside className="sidebar">
            <nav className="menu">
                <NavLink to="/profile">Profil</NavLink>
                <NavLink to="/works">İşler</NavLink>
                {isAdmin && <NavLink to="/admin/users">Kullanıcılar</NavLink>}
            </nav>
        </aside>
    );
}
