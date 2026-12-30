import { api } from "@/lib/api-client";
import type { AuthUser } from "@/types/api";

export const authService = {
  me: () => api.get<{ user: AuthUser }>("/auth/me").then((r) => r.user),
  login: (identifier: string, password: string) =>
    api.post<{ user: AuthUser }>("/auth/login", { identifier, password }).then((r) => r.user),
  register: (email: string, username: string, password: string) =>
    api.post<{ user: AuthUser }>("/auth/register", { email, username, password }).then((r) => r.user),
  logout: () => api.post<void>("/auth/logout"),
};
