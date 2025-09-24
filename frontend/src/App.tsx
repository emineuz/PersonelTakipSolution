// src/App.tsx
import { Routes, Route, useLocation } from "react-router-dom";
import PrivateRoute from "./routes/PrivateRoute";
import RootRedirect from "./routes/RootRedirect";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import WorkList from "./pages/WorkList";
import Topbar from "./components/TopBar";
import Personnel from "./pages/admin/Personnel";
import "./App.css";

export default function App() {
    const { pathname } = useLocation();
    const isAuthPage = pathname === "/login" || pathname === "/";

    return (
        <div className="app-shell">
            {isAuthPage ? (
                <main
                    className="main"
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        minHeight: "100vh"
                    }}
                >
                    <AppRoutes />
                </main>
            ) : (
                <>
                    <Topbar />
                    <main className="main">
                        <AppRoutes />
                    </main>
                </>
            )}
        </div>
    );
}

function AppRoutes() {
    return (
        <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<Login />} />
            <Route
                path="/profile"
                element={
                    <PrivateRoute>
                        <Profile />
                    </PrivateRoute>
                }
            />
            <Route
                path="/works"
                element={
                    <PrivateRoute>
                        <WorkList />
                    </PrivateRoute>
                }
            />
            <Route
                path="/admin/users"
                element={
                    <PrivateRoute roles={["Admin"]}>
                        <Personnel />
                    </PrivateRoute>
                }
            />
            <Route path="*" element={<RootRedirect />} />
        </Routes>
    );
}
