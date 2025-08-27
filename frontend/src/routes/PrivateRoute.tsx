import { ReactNode } from "react";
import { Navigate } from "react-router-dom";

type Props = { children: ReactNode; roles?: string[]; role?: string[] };

export default function PrivateRoute({ children, roles, role }: Props) {
    const token = localStorage.getItem("token");
    if (!token) return <Navigate to="/login" replace />;

    const required = roles ?? role;
    if (required?.length) {
        const current = localStorage.getItem("role"); // "Admin" | "User"
        if (!current || !required.includes(current)) return <Navigate to="/" replace />;
    }
    return <>{children}</>;
}
