import { useEffect, useState } from "react";
import { addWork, updateWork, getWorks, toggleComplete, deleteWork, WorkItem } from "../services/Work";
import { api } from "../services/http";


export default function WorkList() {

    // types
    type unit = "Design" | "Software" | "Test" | "Research";
    type Status = "all" | "active" | "completed";


    const [items, setItems] = useState<WorkItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [err, setErr] = useState<string | null>(null);
    const [title, setTitle] = useState("");
    const [filter, setFilter] = useState<"all" | "active" | "completed">("all");

    const [editingId, setEditingId] = useState<number | null>(null);
    const [editTitle, setEditTitle] = useState("");

    const [isAdmin, setIsAdmin] = useState(false);

    const [status, setStatus] = useState<Status>("all");
    const [unit, setUnit] = useState<"Design" | "Software" | "Test" | "Research" | "">("");
    const [onlyMine, setOnlyMine] = useState(false);

    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const pageSize = 5;




    async function load() {
        try {
            setLoading(true);
            const [meRes, data] = await Promise.all([
                api.get("/Auth/profile"),
                getWorks({ status, unit: unit || undefined, onlyMine, page, pageSize }),
            ]);

            const roles: string[] = meRes.data?.roles ?? []; setIsAdmin(roles.includes("Admin"));

            setItems(Array.isArray(data.items) ? data.items : []); // <- ÖNEMLİ
            setTotal(data.total ?? 0);
        } catch (e: any) {
            setErr(e?.response?.data?.message || e?.message || "Liste alınamadı");

        } finally { setLoading(false); }
    }
    useEffect(() => { setPage(1); }, [status, unit, onlyMine]);
    useEffect(() => { load(); }, [status, unit, onlyMine, page]);




    async function onAdd(e: React.FormEvent) {
        e.preventDefault(); // Sayfa yenilenmesin
        if (!title.trim()) return; // Boş başlık eklenmesin
        try {
            const created = await addWork({ title: title.trim() }); // Yeni işi sunucuya gönder
            setItems((prev) => [created, ...prev]); // en yeni işi listeye en sondan ekle 
            setTitle(""); // Input'u temizle
        } catch (e: any) {
            alert(e?.response?.data?.message || "Eklenemedi");
        }
    }

    async function onToggle(id: number) {
        try {
            const updated = await toggleComplete(id);
            setItems(prev => prev.map(x => x.id === id ? updated : x));
        } catch (e: any) {
            alert(e?.response?.data?.message || "Güncellenemedi (Admin gerekiyor olabilir)");
        }
    }


    function startEdit(it: WorkItem) {
        setEditingId(it.id);
        setEditTitle(it.title);
    }

    async function onSaveEdit() {
        if (editingId == null) return;
        if (!editTitle.trim()) {
            alert("Başlık boş olamaz");
            return;
        }
        try {
            const updated = await updateWork(editingId, editTitle.trim());
            setItems(prev => prev.map(x => (x.id === editingId ? updated : x)));
            setEditingId(null);
            setEditTitle("");
        } catch (e: any) {
            alert(e?.response?.data?.message || "Güncellenemedi");
        }
    }


    async function onDelete(id: number) {
        if (!window.confirm("Silmek istiyor musun?")) return;
        try {
            await deleteWork(id);
            setItems(prev => prev.filter(x => x.id !== id));
        } catch (e: any) {
            alert(e?.response?.data?.message || "Silinemedi");
        }
    }


    if (loading) return <div style={{ padding: 24 }}>Yükleniyor…</div>;
    if (err) return <div style={{ padding: 24, color: "#b00" }}>{err}</div>;

    return (
        <div style={{ padding: 24 }}>
            <h2>İş Listesi</h2>

            {/* Filtre */}
            <div style={{ margin: "8px 0 16px" }}>
                <label>Filtre: </label>
               < select
                value={status}
                onChange={(e) => setStatus(e.target.value as Status)}
               >
                <option value="all">Tümü</option>
                <option value="active">Aktif</option>
                <option value="completed">Tamamlanmış</option>
            </select>
                <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as any)}
                >
                    <option value="">Tüm birimler</option>
                    <option value="Design">Design</option>
                    <option value="Software">Software</option>
                    <option value="Test">Test</option>
                    <option value="Research">Research</option>

                </select>
                <label style={{ marginLeft: 8 }}>
                    <input
                        type="checkbox"
                        checked={onlyMine}
                        onChange={(e) => setOnlyMine(e.target.checked)}
                    />
                    Sadece benimkiler
                </label>

            </div>

            {/* Ekle (sadece Admin) */}
            {isAdmin && (
                <form onSubmit={onAdd} style={{ margin: "12px 0" }}>
                    <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Başlık"
                        style={{ padding: 8, marginRight: 8 }}
                    />
                    <button type="submit">Ekle</button>
                </form>
            )}

                

            <table cellPadding={8}>
                <thead>
                    <tr>
                        <th>ID</th><th>Başlık</th><th>Durum</th><th>Oluşturma</th><th>İşlem</th>
                    </tr>
                </thead>
                <tbody>
                    {items.map(it => (
                        <tr key={it.id}>
                            <td>{it.id}</td>
                            <td>
                                {editingId === it.id ? (
                                    <input value={editTitle} onChange={e => setEditTitle(e.target.value)} />
                                ) : (
                                    it.title
                                )}
                            </td>
                            <td>{it.isCompleted ? "Tamamlandı" : "Açık"}</td>
                            <td>{it.createdAt ? new Date(it.createdAt).toLocaleString() : "-"}</td>
                            <td style={{ display: "flex", gap: 8 }}>
                                {/* Tamamla/Geri al (Admin) */}
                                {isAdmin && (
                                    <button type="button" onClick={() => onToggle(it.id)}>
                                        {it.isCompleted ? "Geri Al" : "Tamamla"}
                                    </button>
                                )}

                                {/* Düzenle */}
                                {isAdmin && (editingId === it.id ? (
                                    <>
                                        <button type="button" onClick={onSaveEdit}>Kaydet</button>
                                        <button type="button" onClick={() => { setEditingId(null); setEditTitle(""); }}>İptal</button>
                                    </>
                                ) : (
                                    <button type="button" onClick={() => startEdit(it)}>Düzenle</button>
                                ))}

                                {/* Sil */}
                                {isAdmin && (
                                    <button type="button" onClick={() => onDelete(it.id)}>Sil</button>
                                )}  
                            </td>
                        </tr>
                    ))}
                    {items.length === 0 && (
                        <tr><td colSpan={5}>Kayıt yok</td></tr>
                    )}
                </tbody>
            </table>
         </div>
        );
}
