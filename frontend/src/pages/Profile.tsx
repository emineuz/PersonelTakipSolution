import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getProfile, changePassword, type ProfileDto } from "../services/auth";

function decodeRoleFromToken(): string | null {
    const token = localStorage.getItem("token");
    if (!token) return null;
    try {
        const json = JSON.parse(atob(token.split(".")[1]));
        const raw = json["role"] ?? json["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];
        return Array.isArray(raw) ? (raw[0] ?? null) : (raw ?? null);
    } catch { return null; }
}

export default function Profile() {
    const [me, setMe] = useState<ProfileDto | null>(null);
    const [loading, setLoading] = useState(true);
    const [err, setErr] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [newPasswordConfirm, setNewPasswordConfirm] = useState("");
    const [changingPass, setChangingPass] = useState(false);

    const navigate = useNavigate();

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        getProfile()
            .then((d) => {
                if (cancelled) return;
                setMe(d);
                const normalized = (d.role ?? d.roles?.[0] ?? decodeRoleFromToken() ?? "User") as string;
                localStorage.setItem("role", normalized);
            })
            .catch((e) => {
                if (cancelled) return;
                const status = e?.response?.status;
                if (status === 401 || status === 403) {
                    console.log("girdik");

                    setErr("Oturum gerekli veya süresi doldu. Lütfen tekrar giriş yapın.");
                }
                else
                    setErr(e?.response?.data?.message || e?.message || "Profil yüklenemedi.");
            })
            .finally(() => !cancelled && setLoading(false));
        return () => { cancelled = true; };
    }, []);

    async function onChangePassword(e: React.FormEvent) {
        e.preventDefault();
        setErr(null); setSuccessMsg(null);
        if (newPassword !== newPasswordConfirm) { setErr("Yeni şifre ile tekrarı uyuşmuyor."); return; }
        setChangingPass(true);
        try {
            await changePassword({ currentPassword, newPassword, newPasswordConfirm });
            setSuccessMsg("Şifreniz güncellendi.");
            setCurrentPassword(""); setNewPassword(""); setNewPasswordConfirm("");
        } catch (e: any) {
            const data = e?.response?.data;
            const msg =
                data?.message ||
                (Array.isArray(data?.errors) ? data.errors.join(", ") : null) ||
                e?.message ||
                "Şifre değiştirilemedi.";
            setErr(msg);
        } finally {
            setChangingPass(false);
        }
    }

    if (err) return <div style={{ padding: 24, color: "#b00" }}>{err}</div>;
    if (loading) return <div style={{ padding: 24 }}>Yükleniyor…</div>;
    if (!me) return <div style={{ padding: 24 }}>Veri bulunamadı.</div>;

    const isAdmin = localStorage.getItem("role") === "Admin";

    return (
        <div style={{ padding: 24, maxWidth: 720 }}>
            <h2>Profil</h2>
            {successMsg && <div className="alert alert-success">{successMsg}</div>}

            <div className="card mb-3">
                <div className="card-header">Kişisel Bilgiler</div>
                <div className="card-body">
                    <div className="mb-2"><b>Ad Soyad:</b> {me.fullName || "-"}</div>
                    <div className="mb-2"><b>Kullanıcı Adı:</b> {me.userName || "-"}</div>
                    <div className="mb-2"><b>E-posta:</b> {me.email}</div>
                    <div className="mb-2"><b>Birim:</b> {me.unit ?? "-"}</div>
                    <div className="mb-2"><b>Rol(ler):</b> {me.roles?.join(", ") || me.role || "-"}</div>
                </div>
            </div>

            <div className="card">
                <div className="card-header">Şifre Değiştir</div>
                <div className="card-body">
                    <form onSubmit={onChangePassword}>
                        <div className="mb-3">
                            <label className="form-label">Mevcut Şifre</label>
                            <input type="password" className="form-control" required
                                value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)}
                                autoComplete="current-password" />
                        </div>
                        <div className="mb-3">
                            <label className="form-label">Yeni Şifre</label>
                            <input type="password" className="form-control" required
                                value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                                autoComplete="new-password" />
                        </div>
                        <div className="mb-3">
                            <label className="form-label">Yeni Şifre (Tekrar)</label>
                            <input type="password" className="form-control" required
                                value={newPasswordConfirm} onChange={(e) => setNewPasswordConfirm(e.target.value)}
                                autoComplete="new-password" />
                        </div>

                        <button className="btn btn-warning" type="submit" disabled={changingPass}>
                            {changingPass ? "Güncelleniyor…" : "Şifreyi Güncelle"}
                        </button>
                    </form>
                </div>
            </div>

            <div className="mt-3 d-flex gap-2">
                <button className="btn btn-outline-secondary" onClick={() => navigate("/works")}>İş listesine git</button>
                {isAdmin && (
                    <button className="btn btn-outline-primary" onClick={() => navigate("/admin/users")}>
                        Personelleri Yönet
                    </button>
                )}
            </div>
        </div>
    );
}
