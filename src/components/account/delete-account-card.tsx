"use client";

import * as React from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { clearAllLocalData } from "@/lib/storage/local-db";
import { deleteAccountAction } from "@/app/account/actions";

export function DeleteAccountCard() {
  const [open, setOpen] = React.useState(false);
  const [confirmation, setConfirmation] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      await clearAllLocalData();
      await deleteAccountAction({ confirmation });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete account."
      );
      setPending(false);
    }
  };

  return (
    <Card className="border-red-200 dark:border-red-900/50">
      <CardHeader>
        <CardTitle className="text-red-600 dark:text-red-400">
          Delete account and all data
        </CardTitle>
        <CardDescription>
          Permanently removes your account, wrapped encryption key, synced
          snapshots, and local browser storage. This cannot be undone.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive" size="sm">
              <Trash2 className="h-4 w-4" />
              Delete my account and all data
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm permanent deletion</DialogTitle>
              <DialogDescription>
                Type <strong>DELETE</strong> below to permanently delete your
                account and all stored snapshots.
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={(e) => void handleDelete(e)}
              className="mt-4 space-y-4"
            >
              <Input
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                placeholder="Type DELETE"
                aria-label="Type DELETE to confirm"
                required
              />
              {error && (
                <p className="text-xs text-red-600 dark:text-red-400">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={confirmation !== "DELETE" || pending}
                >
                  {pending ? "Deleting..." : "Confirm delete"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
