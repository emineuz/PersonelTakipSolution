// services/work.ts
import { api } from "./http";

export type Unit = "Design" | "Software" | "Test" | "Research";
export type Status = "all" | "active" | "completed";

export type WorkItem = {
    id: number;
    title: string;
    description?: string;
    isCompleted: boolean;
    createdAt: string;
    unit?: Unit;
    assignedUserId?: string | null;
};
export type Paged<T> = { total: number; page: number; pageSize: number; items: T[] };

export async function getWorks(opts: {
    status?: Status; unit?: Unit; onlyMine?: boolean; page?: number; pageSize?: number;
}): Promise<Paged<WorkItem>> {
    const params = new URLSearchParams();
    if (opts.status) params.set("status", opts.status);
    if (opts.unit) params.set("unit", opts.unit);
    if (opts.onlyMine) params.set("onlyMine", "true");
    params.set("page", String(opts.page ?? 1));
    params.set("pageSize", String(opts.pageSize ?? 10));

    const r = await api.get(`/Work?${params.toString()}`);
    return r.data as Paged<WorkItem>;
}

export async function assignMe(id: number) {
    const r = await api.patch(`/Work/${id}/assign/me`);
    return r.data as WorkItem;

}


export async function addWork(input: { title: string; description?: string }) {
    const r = await api.post("/Work", input);
    return r.data as WorkItem;
}

export async function toggleComplete(id: number) {
    const r = await api.patch(`/Work/${id}/toggle`);
    return r.data as WorkItem;
}


export async function updateWork(id: number, title: string) {
    const r = await api.put(`/Work/${id}`, { title });
    return r.data as WorkItem;
}

export async function deleteWork(id: number) {
    await api.delete(`/Work/${id}`);
}
