"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { queryKeys } from "@/lib/query-keys";
import { authService } from "@/services/auth";

export function useCurrentUser() {
  return useQuery({
    queryKey: queryKeys.auth,
    queryFn: authService.me,
    staleTime: 5 * 60_000,
  });
}

export function useLogin() {
  const qc = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: ({ identifier, password }: { identifier: string; password: string }) =>
      authService.login(identifier, password),
    onSuccess: (user) => {
      qc.setQueryData(queryKeys.auth, user);
      router.refresh();
    },
  });
}

export function useRegister() {
  const qc = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: ({ email, username, password }: { email: string; username: string; password: string }) =>
      authService.register(email, username, password),
    onSuccess: (user) => {
      qc.setQueryData(queryKeys.auth, user);
      router.refresh();
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: authService.logout,
    onSettled: () => {
      qc.clear();
      router.replace("/login");
      router.refresh();
    },
  });
}
