import axios from "axios";

const BASE_URL =
    (process.env as any).REACT_APP_API_BASE_URL ||
    (import.meta as any)?.env?.VITE_API_URL ||
    "/api";

export const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use((config) => {
    const url = (config.url || "").toLowerCase();
    const isLogin = url.includes("/auth/login"); // login'e token ekleme
    if (!isLogin) {
        const t = localStorage.getItem("token");
        if (t) {
            // Axios v1: headers, AxiosHeaders olabilir (set/get metodları var)
            const h = config.headers as any;
            if (h && typeof h.set === "function") {
                // AxiosHeaders durumu
                h.set("Authorization", `Bearer ${t}`);
            } else {
                // Plain object durumu
                config.headers = { ...(config.headers || {}), Authorization: `Bearer ${t}` } as any;
            }
        }
    }
    return config;
});



// Her yanıtı kontrol et, 401 ise oturumu sonlandır
api.interceptors.response.use(
    (r) => r,
    (err) => {
        const s = err?.response?.status;
        if (s === 401 || s === 403) {
            localStorage.removeItem("token");
            // oturumu düşürüp login'e gönder
            if (window.location.pathname !== "/login") {
                window.location.href = "/login";
            }
        }
        return Promise.reject(err);
    }
);

