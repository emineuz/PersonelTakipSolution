import { api } from "./http";

export interface ProfileDto {
    id: string;
    email: string;
    userName?: string;
    fullName?: string;
    unit?: string | null;
    role?: string;
    roles?: string[];
}

export async function getProfile(): Promise<ProfileDto> {
    const r = await api.get("/Auth/profile"); // doğru endpoint
    return r.data as ProfileDto;
}

export async function changePassword(body: {
    currentPassword: string;
    newPassword: string;
    newPasswordConfirm?: string;
}): Promise<void> {
    await api.put("/Auth/change-password", body);
}
