export type WorkItem = {
    id: number;
    title: string;
    isCompleted: boolean;
    createdAt: string;
    assignedUserId?: string | null;
    unit: number; // UnitType enumunuzun sayısal karşılığı
};

export type Paged<T> = {
    items: T[];
    page: number;
    pageSize: number;
    totalCount: number;
};
