import { useEffect, useState } from "react";
import { getUsers, createUser, updateUser, deleteUser } from "../../services/users";
import type { UserListItem } from "../../Types/Users";

type Paged<T> = { items: T[]; page: number; pageSize: number; totalCount: number };

export default function PersonnelPage() {
    // liste durumu
    const [items, setItems] = useState<UserListItem[]>([]);
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [total, setTotal] = useState(0);
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(false);

    // ekleme formu
    const [addOpen, setAddOpen] = useState(false);
    const [add, setAdd] = useState({ email: "", fullName: "", unit: "", password: "", role: "Employee" });

    // düzenlenen satır
    const [editId, setEditId] = useState<string | null>(null);
    const [edit, setEdit] = useState<{ fullName: string; unit?: string; isActive: boolean; role: string; newPassword?: string }>({
        fullName: "",
        unit: "",
        isActive: true,
        role: "Employee",
        newPassword: ""
    });

    useEffect(() => { fetchData(1); }, []);

    async function fetchData(p: number) {
        setLoading(true);
        try {
            const r = await getUsers({ query, page: p, pageSize });
            setItems(r.items);
            setTotal(r.totalCount);
            setPage(p);
        } finally {
            setLoading(false);
        }
    }

    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    // CREATE
    async function handleCreate() {
        // Ön kontrol – form alanları boşsa uyarı ver
        if (!add.email || !add.fullName || !add.password) {
            alert("E-posta, ad soyad ve şifre zorunlu.");
            return;
        }

        // Gönderilecek JSON'u tek yerde hazırla
        const payload = {
            email: add.email.trim().toLowerCase(),    // email'i normalize et
            fullName: add.fullName.trim(),
            unit: add.unit?.trim() || undefined,
            password: add.password,
            role: add.role
        };

        console.log("CREATE PAYLOAD >>", payload);    // 🔎 Chrome DevTools Console'da kontrol et

        setLoading(true);
        try {
            await createUser(payload);

            // Başarılı olursa formu temizle ve pencereyi kapat
            setAdd({ email: "", fullName: "", unit: "", password: "", role: "Employee" });
            setAddOpen(false);
            fetchData(1);
        } catch (e: any) {
            // Hata yakalama ve mesaj gösterme
            const data = e?.response?.data;
            const msg =
                data?.message ||
                (Array.isArray(data?.errors)
                    ? data.errors
                        .map((x: any) => x.description || String(x))
                        .join("\n")
                    : null) ||
                (typeof data === "string" ? data : null) ||
                e.message ||
                "Kayıt hatası";
            alert(msg);
        } finally {
            setLoading(false);
        }
    }

    // EDIT başlat
    function startEdit(u: UserListItem) {
        setEditId(u.id);
        setEdit({ fullName: u.fullName, unit: u.unit ?? "", isActive: u.isActive, role: u.role, newPassword: "" });
    }

    // EDIT kaydet
    async function saveEdit() {
        if (!editId) return;
        setLoading(true);
        try {
            await updateUser(editId, {
                fullName: edit.fullName.trim(),
                unit: edit.unit || undefined,
                isActive: edit.isActive,
                role: edit.role,
                newPassword: edit.newPassword ? edit.newPassword : undefined
            });
            setEditId(null);
            fetchData(page);
        } catch (e: any) {
            alert(e?.response?.data || e.message || "Güncelleme hatası");
        } finally { setLoading(false); }
    }

    // DELETE
    async function remove(id: string) {
        if (!window.confirm("Bu personeli silmek istiyor musunuz?")) return;
        setLoading(true);
        try {
            await deleteUser(id);
            fetchData(page);
        } catch (e: any) {
            alert(e?.response?.data || e.message || "Silme hatası");
        } finally { setLoading(false); }
    }

    return (
        <div style={{ maxWidth: 1000, margin: "0 auto", padding: "2rem 1rem" }}>
            <h1>Personeller</h1>

            {/* Arama çubuğu */}
            <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>
                <input
                    placeholder="Ara (ad/e-posta)"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    style={{ flex: 1, padding: 8 }}
                />
                <button onClick={() => fetchData(1)} disabled={loading}>Ara</button>
                <button onClick={() => { setQuery(""); fetchData(1); }} disabled={loading}>Temizle</button>
                <div style={{ flex: 1 }} />
                <button onClick={() => setAddOpen(true)} disabled={loading}>+ Personel Ekle</button>
            </div>

            {/* Tablo */}
            <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                        <tr>
                            <th style={th}>Ad Soyad</th>
                            <th style={th}>E-posta</th>
                            <th style={th}>Birim</th>
                            <th style={th}>Aktif</th>
                            <th style={th}>Rol</th>
                            <th style={th}>İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map(u => (
                            editId === u.id ? (
                                <tr key={u.id}>
                                    <td style={td}><input value={edit.fullName} onChange={e => setEdit(s => ({ ...s, fullName: e.target.value }))} /></td>
                                    <td style={td}>{u.email}</td>
                                    <td style={td}><input value={edit.unit ?? ""} onChange={e => setEdit(s => ({ ...s, unit: e.target.value }))} /></td>
                                    <td style={td}>
                                        <label>
                                            <input type="checkbox" checked={edit.isActive} onChange={e => setEdit(s => ({ ...s, isActive: e.target.checked }))} />
                                            <span style={{ marginLeft: 6 }}>{edit.isActive ? "Evet" : "Hayır"}</span>
                                        </label>
                                    </td>
                                    <td style={td}>
                                        <select value={edit.role} onChange={e => setEdit(s => ({ ...s, role: e.target.value }))}>
                                            <option value="Employee">Employee</option>
                                            <option value="Admin">Admin</option>
                                        </select>
                                        <div style={{ marginTop: 6 }}>
                                            <input
                                                type="password"
                                                placeholder="Yeni şifre (opsiyonel)"
                                                value={edit.newPassword ?? ""}
                                                onChange={e => setEdit(s => ({ ...s, newPassword: e.target.value }))}
                                            />
                                        </div>
                                    </td>
                                    <td style={td}>
                                        <button onClick={saveEdit} disabled={loading}>Kaydet</button>{" "}
                                        <button onClick={() => setEditId(null)} disabled={loading}>Vazgeç</button>
                                    </td>
                                </tr>
                            ) : (
                                <tr key={u.id}>
                                    <td style={td}>{u.fullName}</td>
                                    <td style={td}>{u.email}</td>
                                    <td style={td}>{u.unit ?? "-"}</td>
                                    <td style={td}>{u.isActive ? "Evet" : "Hayır"}</td>
                                    <td style={td}>{u.role}</td>
                                    <td style={td}>
                                        <button onClick={() => startEdit(u)} disabled={loading}>Düzenle</button>{" "}
                                        <button onClick={() => remove(u.id)} disabled={loading} style={{ color: "#b00020" }}>Sil</button>
                                    </td>
                                </tr>
                            )
                        ))}
                        {items.length === 0 && !loading && (
                            <tr><td style={td} colSpan={6}><em>Kayıt bulunamadı</em></td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Sayfalama */}
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12 }}>
                <span>Toplam: {total}</span>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <button onClick={() => fetchData(page - 1)} disabled={loading || page <= 1}>Önceki</button>
                    <span>Sayfa {page}/{totalPages}</span>
                    <button onClick={() => fetchData(page + 1)} disabled={loading || page >= totalPages}>Sonraki</button>
                </div>
            </div>

            {/* Ekle paneli */}
            {addOpen && (
                <div style={sheet}>
                    <div style={card}>
                        <h3>Yeni Personel</h3>
                        <div style={row}><label style={lbl}>E-posta*</label><input value={add.email} onChange={e => setAdd(s => ({ ...s, email: e.target.value }))} /></div>
                        <div style={row}><label style={lbl}>Ad Soyad*</label><input value={add.fullName} onChange={e => setAdd(s => ({ ...s, fullName: e.target.value }))} /></div>
                        <div style={row}><label style={lbl}>Birim</label><input value={add.unit} onChange={e => setAdd(s => ({ ...s, unit: e.target.value }))} /></div>
                        <div style={row}><label style={lbl}>Rol</label>
                            <select value={add.role} onChange={e => setAdd(s => ({ ...s, role: e.target.value }))}>
                                <option value="Employee">Employee</option>
                                <option value="Admin">Admin</option>
                            </select>
                        </div>
                        <div style={row}><label style={lbl}>Geçici Şifre*</label><input type="password" value={add.password} onChange={e => setAdd(s => ({ ...s, password: e.target.value }))} /></div>
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
                            <button onClick={() => setAddOpen(false)} disabled={loading}>Vazgeç</button>
                            <button onClick={handleCreate} disabled={loading}>Kaydet</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

const th: React.CSSProperties = { borderBottom: "1px solid #e5e5e5", textAlign: "left", padding: "8px" };
const td: React.CSSProperties = { borderBottom: "1px solid #f0f0f0", padding: "8px", verticalAlign: "middle" };
const sheet: React.CSSProperties = { position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", display: "flex", alignItems: "center", justifyContent: "center" };
const card: React.CSSProperties = { background: "#fff", borderRadius: 12, padding: 16, width: 480, maxWidth: "95vw", boxShadow: "0 10px 30px rgba(0,0,0,.15)" };
const row: React.CSSProperties = { display: "flex", alignItems: "center", gap: 8, marginTop: 8 };
const lbl: React.CSSProperties = { width: 140 };
