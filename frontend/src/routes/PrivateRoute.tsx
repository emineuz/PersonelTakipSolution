import { useEffect, useRef, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { api } from "../services/http";

type Props = { children: ReactNode; roles?: string[] };

export default function PrivateRoute({ children, roles }: Props) {
    const [status, setStatus] =
        useState<"checking" | "ok" | "noauth" | "forbid">("checking");
    const mounted = useRef(true);

    useEffect(() => {
        mounted.current = true;

        const t = localStorage.getItem("token");
        if (!t) { setStatus("noauth"); return; }

        const ac = new AbortController();

        (async () => {
            try {
                const res = await api.get("/Auth/profile", { signal: ac.signal });
                const myRoles: string[] = res?.data?.roles ?? [];
                const allowed = !roles?.length || roles.some(r => myRoles.includes(r));
                if (mounted.current) setStatus(allowed ? "ok" : "forbid");
            } catch (err: any) {
                // ❗ İptal edilmiş istekleri hata gibi işlemeyelim
                if (
                    err?.name === "CanceledError" ||
                    err?.code === "ERR_CANCELED" ||
                    String(err?.message || "").toLowerCase().includes("canceled")
                ) {
                    return; // state'e dokunma
                }

                const code = err?.response?.status;

                if (code === 401) {
                    localStorage.removeItem("token");
                    if (mounted.current) setStatus("noauth");
                } else if (code === 403) {
                    if (mounted.current) setStatus("forbid");
                } else {
                    // ağ/diğer hata: paniğe gerek yok, checking'te bırak (yeniden deneme şansı)
                    if (mounted.current) setStatus("checking");
                }
            }
        })();

        return () => {
            mounted.current = false;
            ac.abort();
        };
    }, [roles]);

    if (status === "checking") return <div style={{ padding: 24 }}>Yükleniyor…</div>;
    if (status === "noauth") return <Navigate to="/login" replace />;
    if (status === "forbid") return <Navigate to="/profile" replace />; // istersen /forbidden
    return <>{children}</>;
}
