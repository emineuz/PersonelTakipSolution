import { useEffect, useState } from "react";
import { api } from "../services/http";
import { useNavigate } from "react-router-dom"; 

type ProfileDto = {
    id: string;
    email: string;
    userName?: string;
    fullName?: string;
    unit?: string | null;
    role?: "Admin" | "User" | "Employee";
};

export default function Profile() {
    const [me, setMe] = useState<any>(null);//profil bilgilerini me değişkeninde tut
    const [err, setErr] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    <button onClick={() => navigate("/works")}>İş listesine git</button>


    useEffect(() => {
        let cancelled = false;

        api
            .get("/Auth/profile", { timeout: 10000 })
            .then((r) => {
                if (cancelled) return;

                const data: ProfileDto = r.data;
                setMe(data);

                // 👉 Role bilgisini localStorage’a yaz (Admin route koruması için)
                if (data?.role && data.role.length > 0) {
                    localStorage.setItem("role", data.role[0]);
                
                } else {
                    // backend role göndermiyorsa en azından boş bırakma
                    localStorage.setItem("role", "User");
                }
            })
            .catch((e) => {
                if (cancelled) return;
                console.log("profile err:", e?.message, e?.response?.status, e?.response?.data);

                const status = e?.response?.status;
                if (status === 401 || status === 403) {
                    setErr("Oturum gerekli veya süresi doldu. Lütfen tekrar giriş yap.");
                } else {
                    setErr(e?.response?.data?.message || e?.message || "Profil yüklenemedi");
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    if (err) return <div style={{ padding: 24, color: "#b00" }}>{err}</div>;
    if (loading) return <div style={{ padding: 24 }}>Yükleniyor…</div>;
    if (!me) return <div style={{ padding: 24 }}>Veri bulunamadı.</div>;

    return (
        <div style={{ padding: 24 }}>
            <h2>Merhaba, {me.fullName ?? me.userName}</h2> {/*tam isim varsa onu göster yoksa kullanıcı adını göster (?? bu anlamı sağlar) */} 
            <pre>{JSON.stringify(me, null, 2)}</pre> {/*buradaki null herşeyi göster hiçbir şeyi gizleme demektir, 2 ise 2 boşluk satır başı girintileme için kullanılır*/}
           {/*JSON.stringify bilgileri okunabilir şekilde yazıya döneüştürür*/}
            <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => navigate("/works")}>İş listesine git</button>
                {/* Admin menüsüne hızlı geçiş istersen */}
                {me.role?.includes("Admin") && (
                    <button onClick={() => navigate("/admin/users")}>Personelleri Yönet</button>
                )}
            </div>
            
        </div>
    );
}