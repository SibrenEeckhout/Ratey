import { api } from "@/lib/api-client";
import type { Dashboard } from "@/types/api";

export const dashboardService = {
  get: () => api.get<Dashboard>("/dashboard"),
};
