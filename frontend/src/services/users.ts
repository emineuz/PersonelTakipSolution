import { api } from "./http";
import type { Paged, UserListItem } from "../Types/Users";

const BASE = "/User";

// LIST
export interface GetUsersQuery { query?: string; page?: number; pageSize?: number; }
export async function getUsers(q: GetUsersQuery = {}): Promise<Paged<UserListItem>> {
    const p = new URLSearchParams();
    if (q.query) p.set("query", q.query);
    p.set("page", String(q.page ?? 1));
    p.set("pageSize", String(q.pageSize ?? 10));
    const r = await api.get(`${BASE}?${p.toString()}`);
    return r.data as Paged<UserListItem>;
}

// CREATE
export async function createUser(body: {
    email: string; fullName: string; unit?: string; password: string; role?: string;
}): Promise<{ id: string }> {
    const payload = {
        email: body.email.trim().toLowerCase(),
        fullName: body.fullName.trim(),
        unit: body.unit?.trim() || undefined,
        password: body.password,
        role: body.role || "Employee",
    };
    const r = await api.post("/User", payload);
    return r.data;
}


// UPDATE
export async function updateUser(
    id: string,
    body: { fullName: string; unit?: string; isActive: boolean; newPassword?: string; role: string; }
): Promise<void> {
    const payload = {
        fullName: body.fullName.trim(),
        unit: body.unit?.trim() || undefined,
        isActive: body.isActive,
        role: body.role,
        newPassword: body.newPassword || undefined,
    };
    await api.put(`${BASE}/${id}`, payload);
}

// DELETE
export async function deleteUser(id: string): Promise<void> {
    await api.delete(`${BASE}/${id}`);
}
