import { Star } from "lucide-react";

export default function DashboardPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-8 text-center">
      <Star className="size-10" aria-hidden />
      <h1 className="text-3xl font-semibold tracking-tight">Ratey 2.0</h1>
      <p className="text-muted-foreground">Project setup complete. Authentication comes next.</p>
    </main>
  );
}
