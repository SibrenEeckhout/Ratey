"use client";

import { Download, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { MobileHeader } from "@/components/layout/mobile-header";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLogout } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { DeleteAccountDialog } from "./delete-account-dialog";
import { PasswordForm } from "./password-form";
import { ProfileForm } from "./profile-form";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

function Card({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-4 md:p-5">
      <h2 className="font-semibold">{title}</h2>
      {description && <p className="mt-0.5 mb-4 text-sm text-muted-foreground">{description}</p>}
      {!description && <div className="mb-4" />}
      {children}
    </section>
  );
}

export function SettingsView() {
  const query = useProfile();
  const logout = useLogout();
  const [deleting, setDeleting] = useState(false);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const profile = query.data;

  return (
    <>
      <MobileHeader title="Account" />
      <PageContainer className="space-y-6">
        <PageHeader title="Account" description="Manage your profile and security." className="max-md:hidden" />

        {query.isPending ? (
          <div className="space-y-4">
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
          </div>
        ) : query.isError || !profile ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <>
            <section className="flex items-center gap-4 rounded-2xl border bg-card p-4 md:p-5">
              <Avatar size="lg" className="size-14">
                <AvatarFallback className="text-lg">{profile.username.slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-semibold">{profile.username}</p>
                <p className="truncate text-sm text-muted-foreground">{profile.email}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Member since {new Date(profile.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long" })}
                </p>
              </div>
              <div className="hidden gap-4 text-center sm:flex">
                {[
                  ["Categories", profile.counts.categories],
                  ["Items", profile.counts.items],
                  ["Reviews", profile.counts.reviews],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-xl font-semibold tabular-nums">{value}</p>
                    <p className="text-xs text-muted-foreground">{label}</p>
                  </div>
                ))}
              </div>
            </section>
            <div className="grid grid-cols-3 gap-2 sm:hidden">
              {[
                ["Categories", profile.counts.categories],
                ["Items", profile.counts.items],
                ["Reviews", profile.counts.reviews],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border bg-card px-3 py-2 text-center">
                  <p className="text-lg font-semibold tabular-nums">{value}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-2 md:items-start">
              <Card title="Profile" description="Your public-facing name and login email.">
                <ProfileForm profile={profile} />
              </Card>
              <Card title="Password" description="Use a long, unique password.">
                <PasswordForm />
              </Card>
            </div>

            {installEvent && (
              <Card title="Install Ratey" description="Add Ratey to your home screen for a full-screen, app-like experience.">
                <Button variant="outline" onClick={() => void installEvent.prompt()}>
                  <Download data-icon="inline-start" /> Install app
                </Button>
              </Card>
            )}

            <Card title="Session">
              <Button variant="outline" onClick={() => logout.mutate()} disabled={logout.isPending}>
                <LogOut data-icon="inline-start" /> Log out
              </Button>
            </Card>

            <Card title="Danger zone" description="Deleting your account removes all of your data permanently.">
              <Button variant="destructive" onClick={() => setDeleting(true)}>
                Delete account
              </Button>
            </Card>
          </>
        )}
      </PageContainer>
      <DeleteAccountDialog open={deleting} onOpenChange={setDeleting} />
    </>
  );
}
