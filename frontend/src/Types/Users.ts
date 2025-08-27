export type Role = "Admin" | "User" | "Employee";
export interface UserListItem {
    id: string;            // Identity id → string
    email: string;
    fullName: string;
    unit?: string | null;  // "Frontend" | "Backend" | ...
    isActive: boolean;
    role: Role;
}

export interface Paged<T> {
    items: T[];
    page: number;
    pageSize: number;
    totalCount: number;
}