"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useDeleteAccount } from "@/hooks/use-profile";
import { ApiError } from "@/lib/api-client";

export function DeleteAccountDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const del = useDeleteAccount();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();

  const onConfirm = async () => {
    setError(undefined);
    try {
      await del.mutateAsync(password);
      toast.success("Your account has been deleted");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setError("Incorrect password");
      else toast.error((e as Error).message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { setPassword(""); setError(undefined); } onOpenChange(o); }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete your account?</DialogTitle>
          <DialogDescription>
            All your categories, items and ratings will be permanently removed. Enter your password to confirm.
          </DialogDescription>
        </DialogHeader>
        <FormField id="del-pw" label="Password" error={error}>
          <Input id="del-pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error} />
        </FormField>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={del.isPending}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={!password || del.isPending}>
            {del.isPending && <Loader2 className="animate-spin" data-icon="inline-start" />}
            Delete account
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
