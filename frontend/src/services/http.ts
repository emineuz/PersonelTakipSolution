import axios from "axios";

const BASE_URL =
    (import.meta as any)?.env?.VITE_API_URL ??
    (process.env as any)?.REACT_APP_API_BASE_URL ??
    "/api";

export const api = axios.create({
    baseURL: BASE_URL,
    headers: { "Content-Type": "application/json" },
});

// İstek öncesi: login hariç Authorization ekle
api.interceptors.request.use((config) => {
    const url = (config.url || "").toLowerCase();
    const isLogin = url.includes("/auth/login");
    if (!isLogin) {
        const t = localStorage.getItem("token");
        if (t) {
            const h = config.headers as any;
            if (h && typeof h.set === "function") h.set("Authorization", `Bearer ${t}`);
            else config.headers = { ...(config.headers || {}), Authorization: `Bearer ${t}` } as any;
        }
    }
    return config;
});

// Yanıt: SADECE 401'de (ve login dışındaysa) token'ı sil + login'e git

api.interceptors.response.use(
    r => r,
    e => {
        // 401'de global redirect YAPMA
        return Promise.reject(e);
    }
);
