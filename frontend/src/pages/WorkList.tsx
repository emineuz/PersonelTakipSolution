// src/pages/WorkList.tsx
import { useEffect, useState } from "react";
import {
    addWork, updateWork, getWorks, toggleComplete, deleteWork,
    unassign, type WorkItem                       // ← assignMe kaldırıldı
} from "../services/Work";
import { api } from "../services/http";
import { getUsers } from "../services/users";
import type { UserListItem } from "../Types/Users";

type Unit = "Design" | "Software" | "Test" | "Research";
type Status = "all" | "active" | "completed";

export default function WorkList() {
    const [items, setItems] = useState<WorkItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [err, setErr] = useState<string | null>(null);

    const [title, setTitle] = useState("");
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editTitle, setEditTitle] = useState("");

    const [isAdmin, setIsAdmin] = useState(false);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);

    const [status, setStatus] = useState<Status>("all");
    const [unit, setUnit] = useState<Unit | "">("");

    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const pageSize = 5;

    // admin iş eklerken atama yapabilsin diye
    const [users, setUsers] = useState<UserListItem[]>([]);
    const [assignee, setAssignee] = useState<string>("");

    async function load() {
        try {
            setLoading(true);
            const [meRes, data] = await Promise.all([
                api.get("/Auth/profile"),
                getWorks({ status, unit: unit || undefined, page, pageSize }), // onlyMine yok
            ]);

            const me = meRes.data ?? {};
            const roles: string[] = me.roles ?? [];
            setIsAdmin(roles.includes("Admin"));
            const uid: string | undefined = me.id || me.userId || me.user?.id || me.sub;
            setCurrentUserId(uid ?? null);

            setItems(Array.isArray(data.items) ? data.items : []);
            setTotal(data.total ?? 0);
        } catch (e: any) {
            setErr(e?.response?.data?.message || e?.message || "Liste alınamadı");
        } finally {
            setLoading(false);
        }
    }
    useEffect(() => { setPage(1); }, [status, unit]);
    useEffect(() => { load(); }, [status, unit, page]);

    // admin için kullanıcı listesi (ekleme formunda atama yapmak için)
    useEffect(() => {
        if (!isAdmin) return;
        (async () => {
            try {
                const r = await getUsers({ page: 1, pageSize: 100 });
                setUsers(r.items ?? []);
            } catch { }
        })();
    }, [isAdmin]);

    async function onAdd(e: React.FormEvent) {
        e.preventDefault();
        if (!title.trim()) return;
        try {
            const created = await addWork({
                title: title.trim(),
                assignedUserId: assignee || undefined,
            });
            setItems(prev => [created, ...prev]);
            setTitle("");
            setAssignee("");
        } catch (e: any) {
            alert(e?.response?.data?.message || "Eklenemedi");
        }
    }

    async function handleToggleComplete(id: number, next: boolean) {
        try {
            const updated = await toggleComplete(id, next);
            setItems(prev => prev.map(x => x.id === id ? updated : x));
        } catch (e: any) {
            const msg = e?.response?.status === 403
                ? "Bu işi yalnızca sahibi (atanan kullanıcı) tamamlayabilir."
                : (e?.response?.data?.message || e.message || "Güncellenemedi");
            alert(msg);
        }
    }

    function startEdit(it: WorkItem) { setEditingId(it.id); setEditTitle(it.title); }
    async function onSaveEdit() {
        if (editingId == null || !editTitle.trim()) { alert("Başlık boş olamaz"); return; }
        try {
            const updated = await updateWork(editingId, { title: editTitle.trim() });
            setItems(prev => prev.map(x => x.id === editingId ? updated : x));
            setEditingId(null); setEditTitle("");
        } catch (e: any) { alert(e?.response?.data?.message || "Güncellenemedi"); }
    }

    async function onDelete(id: number) {
        if (!window.confirm("Silmek istiyor musun?")) return;
        try {
            await deleteWork(id);
            setItems(prev => prev.filter(x => x.id !== id));
        } catch (e: any) { alert(e?.response?.data?.message || "Silinemedi"); }
    }

    async function onUnassign(id: number) {
        try {
            const updated = await unassign(id);
            setItems(prev => prev.map(x => x.id === id ? updated : x));
        } catch (e: any) { alert(e?.response?.data?.message || "Atama kaldırılamadı"); }
    }

    if (loading) return <div style={{ padding: 24 }}>Yükleniyor…</div>;
    if (err) return <div style={{ padding: 24, color: "#b00" }}>{err}</div>;

    return (
        <div style={{ padding: 24 }}>
            <h2>İş Listesi</h2>

            {/* Filtreler */}
            <div style={{ margin: "8px 0 16px", display: "flex", gap: 8 }}>
                <select value={status} onChange={e => setStatus(e.target.value as Status)}>
                    <option value="all">Tümü</option>
                    <option value="active">Aktif</option>
                    <option value="completed">Tamamlanmış</option>
                </select>
                <select value={unit} onChange={e => setUnit(e.target.value as Unit | "")}>
                    <option value="">Tüm birimler</option>
                    <option value="Design">Design</option>
                    <option value="Software">Software</option>
                    <option value="Test">Test</option>
                    <option value="Research">Research</option>
                </select>
            </div>

            {/* Ekle (Admin) */}
            {isAdmin && (
                <form onSubmit={onAdd} style={{ margin: "12px 0", display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Başlık" />
                    <select value={assignee} onChange={e => setAssignee(e.target.value)}>
                        <option value="">Atama yok</option>
                        {users.map(u => (
                            <option key={u.id} value={u.id}>
                                {u.fullName} ({u.email})
                            </option>
                        ))}
                    </select>
                    <button type="submit">Ekle</button>
                </form>
            )}

            <table cellPadding={8}>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Başlık</th>
                        <th>Tamamlandı</th>
                        <th>Oluşturma</th>
                        <th>İşlem</th>
                    </tr>
                </thead>
                <tbody>
                    {items.map(it => {
                        const canToggle = isAdmin || it.assignedUserId === currentUserId;
                        return (
                            <tr key={it.id}>
                                <td>{it.id}</td>
                                <td>
                                    {editingId === it.id ? (
                                        <input value={editTitle} onChange={e => setEditTitle(e.target.value)} />
                                    ) : it.title}
                                </td>
                                <td>
                                    <input
                                        type="checkbox"
                                        checked={!!it.isCompleted}
                                        disabled={!canToggle}
                                        onChange={e => handleToggleComplete(it.id, e.target.checked)}
                                    />
                                </td>
                                <td>{it.createdAt ? new Date(it.createdAt).toLocaleString() : "-"}</td>
                                <td style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                    {/* "Kendime Ata" kaldırıldı */}
                                    <button type="button" onClick={() => onUnassign(it.id)}>Atamayı Kaldır</button>

                                    {isAdmin && (editingId === it.id ? (
                                        <>
                                            <button type="button" onClick={onSaveEdit}>Kaydet</button>
                                            <button type="button" onClick={() => { setEditingId(null); setEditTitle(""); }}>İptal</button>
                                        </>
                                    ) : (
                                        <>
                                            <button type="button" onClick={() => { setEditingId(it.id); setEditTitle(it.title); }}>Düzenle</button>
                                            <button type="button" onClick={() => onDelete(it.id)}>Sil</button>
                                        </>
                                    ))}
                                </td>
                            </tr>
                        );
                    })}
                    {items.length === 0 && (
                        <tr><td colSpan={5}>Kayıt yok</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}
