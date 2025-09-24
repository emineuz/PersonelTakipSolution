// src/routes/RootRedirect.tsx
import { Navigate } from "react-router-dom";

export default function RootRedirect() {
    const token = localStorage.getItem("token");
    return <Navigate to={token ? "/profile" : "/login"} replace />;
}
