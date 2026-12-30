"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useChangePassword } from "@/hooks/use-profile";
import { ApiError } from "@/lib/api-client";
import { changePasswordSchema, type ChangePasswordValues } from "@/lib/schemas";

export function PasswordForm() {
  const change = useChangePassword();
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    try {
      await change.mutateAsync({ currentPassword, newPassword });
      toast.success("Password changed");
      reset();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setError("currentPassword", { message: "Incorrect password" });
      else toast.error((e as Error).message);
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormField id="pw-current" label="Current password" error={errors.currentPassword?.message}>
        <Input id="pw-current" type="password" autoComplete="current-password" aria-invalid={!!errors.currentPassword} {...register("currentPassword")} />
      </FormField>
      <FormField id="pw-new" label="New password" error={errors.newPassword?.message} hint="At least 8 characters">
        <Input id="pw-new" type="password" autoComplete="new-password" aria-invalid={!!errors.newPassword} {...register("newPassword")} />
      </FormField>
      <FormField id="pw-confirm" label="Confirm new password" error={errors.confirmPassword?.message}>
        <Input id="pw-confirm" type="password" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} {...register("confirmPassword")} />
      </FormField>
      <div className="flex justify-end">
        <Button type="submit" disabled={change.isPending}>
          {change.isPending && <Loader2 className="animate-spin" data-icon="inline-start" />}
          Change password
        </Button>
      </div>
    </form>
  );
}
