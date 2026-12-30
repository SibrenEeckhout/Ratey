import { api } from "@/lib/api-client";
import type { Profile } from "@/types/api";

export const usersService = {
  me: () => api.get<Profile>("/users/me"),
  update: (data: { email?: string; username?: string }) => api.patch<Profile>("/users/me", data),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.patch<void>("/users/me/password", { currentPassword, newPassword }),
  deleteAccount: (password: string) => api.delete<void>("/users/me", { body: { password } }),
};
