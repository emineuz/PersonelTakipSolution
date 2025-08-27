import { api } from "./http";
import type { Paged, UserListItem } from "../Types/Users";

export interface GetUsersQuery { query?: string; page?: number; pageSize?: number; }
export async function getUsers(q: GetUsersQuery = {}): Promise<Paged<UserListItem>> {
    const p = new URLSearchParams();
    if (q.query) p.set("query", q.query);
    p.set("page", String(q.page ?? 1));
    p.set("pageSize", String(q.pageSize ?? 10));
    const r = await api.get(`/Users?${p.toString()}`);
    return r.data as Paged<UserListItem>;
}
export async function createUser(body: {
    email: string; fullName: string; unit?: string; password: string; role?: string;
}): Promise<{ id: string }> {
    const r = await api.post("/Users", body);
    return r.data;
}
export async function updateUser(id: string, body: {
    fullName: string; unit?: string; isActive: boolean; newPassword?: string; role: string;
}): Promise<void> {
    await api.put(`/Users/${id}`, body);
}
export async function deleteUser(id: string): Promise<void> {
    await api.delete(`/Users/${id}`);
}