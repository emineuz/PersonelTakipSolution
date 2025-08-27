import { Routes, Route, Navigate , Link } from "react-router-dom";
import PrivateRoute from "./routes/PrivateRoute";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import WorkList from "./pages/WorkList"; 
import Topbar from "./components/TopBar";
import AdminUsersPage from "./pages/admin/AdminUsersPage";

export default function App() {
    return (
        <>

         <Topbar/>
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/profile" element={
                <PrivateRoute>
                    <Profile />
                </PrivateRoute>
            } />
            <Route path="/" element={<Navigate to="/profile" replace />} />
            <Route path="/works" element={<PrivateRoute><WorkList /></PrivateRoute>} />
                <Route
                    path="/admin/users"
                    element={
                        <PrivateRoute roles={["Admin"]}>
                            <AdminUsersPage />
                        </PrivateRoute>
                    } />
                </Routes>
            
        </>
    );

}
