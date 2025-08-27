import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { api } from "../services/http";

export default function Login() {

    const [email, setEmail] = useState("");// email değiştiğinde setEmail ile güncellenir.
    const [password, setPassword] = useState("");
    const [err, setErr] = useState<string | null>(null);

    const navigate = useNavigate();
    const loc = useLocation();
    const expired = new URLSearchParams(loc.search).get("expired");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErr(null);

        try {
            const { data } = await api.post("/Auth/login", { email, password });
            const token = data.token ?? data.accessToken ?? data;
            localStorage.setItem("token", token);
            navigate("/profile");
        } catch (ex: any) {
            setErr(ex?.response?.data?.message || "Giriş başarısız");
        }
    }

        return (
            <div style={{ maxWidth: 380, margin: "40px auto" }}>
                {expired && <div style={{ color: "#b00", marginBottom: 12 }}>Oturum sonlandı, lütfen tekrar giriş yapın.</div>}
                <h2>Giriş</h2>
                <form onSubmit={handleSubmit}>
                    <label style={{ display: "block", marginBottom: 8 }}>
                        E-posta
                        <input value={email} onChange={e => setEmail(e.target.value)} style={{ width: "100%" }} />
                    </label>
                    <label style={{ display: "block", marginBottom: 12 }}>
                        Şifre
                        <input type="password" value={password} onChange={e => setPassword(e.target.value)} style={{ width: "100%" }} />
                    </label>
                    {err && <div style={{ color: "#b00", marginBottom: 12 }}>{err}</div>}
                    <button type="submit">Giriş Yap</button>
                </form>
            </div>
        );

    
}