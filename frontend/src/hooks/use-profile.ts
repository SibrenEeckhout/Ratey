"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { queryKeys } from "@/lib/query-keys";
import { usersService } from "@/services/users";

export function useProfile() {
  return useQuery({ queryKey: queryKeys.profile, queryFn: usersService.me });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usersService.update,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.profile });
      void qc.invalidateQueries({ queryKey: queryKeys.auth });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) =>
      usersService.changePassword(currentPassword, newPassword),
  });
}

export function useDeleteAccount() {
  const qc = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: (password: string) => usersService.deleteAccount(password),
    onSuccess: () => {
      qc.clear();
      router.replace("/login");
      router.refresh();
    },
  });
}
