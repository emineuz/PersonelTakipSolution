// src/pages/Login.tsx
import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { api } from "../services/http";

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState<string | null>(null);

    const navigate = useNavigate();
    const loc = useLocation();
    const expired = new URLSearchParams(loc.search).get("expired");

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setErr(null);

        const em = email.trim();
        if (!em || !password) {
            setErr("E-posta ve şifre zorunludur.");
            return;
        }

        setLoading(true);
        try {
            const r = await api.post("/Auth/login", { email: em, password });

            // Backend token alanı: token | accessToken | jwt | (string)
            const token =
                r.data?.token ??
                r.data?.accessToken ??
                r.data?.jwt ??
                (typeof r.data === "string" ? r.data : undefined);

            if (!token || typeof token !== "string") {
                throw new Error("Token alınamadı.");
            }

            localStorage.setItem("token", token);

            // Başarılı giriş → profil
            navigate("/profile", { replace: true });
        } catch (ex: any) {
            const msg =
                ex?.response?.data?.message ||
                ex?.response?.data?.error ||
                ex?.message ||
                "Giriş başarısız";
            setErr(msg);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div style={{ maxWidth: 380, margin: "40px auto" }}>
            {expired && (
                <div style={{ color: "#b00", marginBottom: 12 }}>
                    Oturum sonlandı, lütfen tekrar giriş yapın.
                </div>
            )}

            <h2>Giriş</h2>

            <form onSubmit={handleSubmit}>
                <label style={{ display: "block", marginBottom: 8 }}>
                    E-posta
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        style={{ width: "100%" }}
                        required
                        autoFocus
                    />
                </label>

                <label style={{ display: "block", marginBottom: 12 }}>
                    Şifre
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        style={{ width: "100%" }}
                        required
                    />
                </label>

                {err && (
                    <div style={{ color: "#b00", marginBottom: 12 }}>
                        {err}
                    </div>
                )}

                <button type="submit" disabled={loading}>
                    {loading ? "Gönderiliyor…" : "Giriş Yap"}
                </button>
            </form>
        </div>
    );
}
