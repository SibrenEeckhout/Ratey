"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUpdateProfile } from "@/hooks/use-profile";
import { ApiError } from "@/lib/api-client";
import { profileSchema, type ProfileValues } from "@/lib/schemas";
import type { Profile } from "@/types/api";

export function ProfileForm({ profile }: { profile: Profile }) {
  const update = useUpdateProfile();
  const { register, handleSubmit, reset, setError, formState: { errors, isDirty } } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { email: profile.email, username: profile.username },
  });

  useEffect(() => {
    reset({ email: profile.email, username: profile.username });
  }, [profile.email, profile.username, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await update.mutateAsync(values);
      toast.success("Profile updated");
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setError(/username/i.test(e.message) ? "username" : "email", { message: e.message });
      } else toast.error((e as Error).message);
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormField id="p-username" label="Username" error={errors.username?.message}>
        <Input id="p-username" autoComplete="username" aria-invalid={!!errors.username} {...register("username")} />
      </FormField>
      <FormField id="p-email" label="Email" error={errors.email?.message}>
        <Input id="p-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")} />
      </FormField>
      <div className="flex justify-end">
        <Button type="submit" disabled={!isDirty || update.isPending}>
          {update.isPending && <Loader2 className="animate-spin" data-icon="inline-start" />}
          Save changes
        </Button>
      </div>
    </form>
  );
}
