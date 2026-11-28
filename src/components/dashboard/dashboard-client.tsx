"use client";

import * as React from "react";
import { Lock, HardDrive } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { UploadCard } from "@/components/dashboard/upload-card";
import { StatTiles } from "@/components/dashboard/stat-tiles";
import { AccountsTable } from "@/components/dashboard/accounts-table";
import { SnapshotsPanel } from "@/components/dashboard/snapshots-panel";
import { analyzeRelationships } from "@/lib/instagram/parser";
import type { ParsedExport, Snapshot } from "@/lib/instagram/types";
import {
  deleteLocalSnapshot,
  getLocalSnapshots,
  getLocalWhitelist,
  saveLocalSnapshot,
  saveLocalWhitelist,
} from "@/lib/storage/local-db";

interface DashboardClientProps {
  syncConfigured: boolean;
}

export function DashboardClient({ syncConfigured }: DashboardClientProps) {
  const [parsed, setParsed] = React.useState<ParsedExport | null>(null);
  const [whitelist, setWhitelist] = React.useState<Set<string>>(new Set());
  const [snapshots, setSnapshots] = React.useState<Snapshot[]>([]);
  const [syncEnabled, setSyncEnabled] = React.useState(false);
  const [savingSnapshot, setSavingSnapshot] = React.useState(false);
  const [syncError, setSyncError] = React.useState<string | null>(null);

  React.useEffect(() => {
    void (async () => {
      const [localSnaps, localWl] = await Promise.all([
        getLocalSnapshots(),
        getLocalWhitelist(),
      ]);
      setSnapshots(localSnaps);
      setWhitelist(new Set(localWl.map((u) => u.toLowerCase())));
    })();
  }, []);

  const loadSyncedSnapshots = React.useCallback(async () => {
    try {
      const res = await fetch("/api/snapshots", { method: "GET" });
      if (!res.ok) return;
      const data = (await res.json()) as { snapshots?: Snapshot[] };
      if (data.snapshots) {
        setSnapshots(data.snapshots);
      }
    } catch {
      // Keep existing snapshots if network fails
    }
  }, []);

  const handleToggleSync = async (checked: boolean) => {
    setSyncError(null);
    setSyncEnabled(checked);
    if (checked) {
      await loadSyncedSnapshots();
    } else {
      const localSnaps = await getLocalSnapshots();
      setSnapshots(localSnaps);
    }
  };

  const handleToggleWhitelist = async (username: string) => {
    const key = username.toLowerCase();
    const next = new Set(whitelist);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    setWhitelist(next);
    await saveLocalWhitelist(Array.from(next));
  };

  const handleSaveSnapshot = async (name: string) => {
    if (!parsed) return;
    setSavingSnapshot(true);
    setSyncError(null);
    const snapshot: Snapshot = {
      id: crypto.randomUUID(),
      name,
      createdAt: Date.now(),
      followers: parsed.followers.map((f) => f.username),
      following: parsed.following.map((f) => f.username),
      synced: syncEnabled,
    };

    try {
      if (syncEnabled) {
        const res = await fetch("/api/snapshots", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: snapshot.name,
            followers: snapshot.followers,
            following: snapshot.following,
          }),
        });
        if (!res.ok) {
          const errData = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(errData.error ?? "Failed to sync snapshot.");
        }
        await loadSyncedSnapshots();
      } else {
        await saveLocalSnapshot(snapshot);
        setSnapshots(await getLocalSnapshots());
      }
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : "Failed to save snapshot."
      );
    } finally {
      setSavingSnapshot(false);
    }
  };

  const handleDeleteSnapshot = async (id: string) => {
    setSyncError(null);
    if (syncEnabled) {
      const res = await fetch(`/api/snapshots/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await loadSyncedSnapshots();
      }
    } else {
      await deleteLocalSnapshot(id);
      setSnapshots(await getLocalSnapshots());
    }
  };

  const analysis = React.useMemo(() => {
    if (!parsed) return null;
    return analyzeRelationships(parsed.followers, parsed.following, whitelist);
  }, [parsed, whitelist]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Analyze your Instagram export privately in your browser.
          </p>
        </div>

        <div className="flex items-center gap-2.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/60">
          {syncEnabled ? (
            <Lock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
          ) : (
            <HardDrive className="h-3.5 w-3.5 text-zinc-500" />
          )}
          <span className="font-medium text-zinc-700 dark:text-zinc-300">
            {syncEnabled ? "Sync snapshots (AES-256-GCM)" : "Local only"}
          </span>
          <Switch
            checked={syncEnabled}
            onCheckedChange={(c) => void handleToggleSync(c)}
            disabled={!syncConfigured}
            aria-label="Toggle encrypted snapshot sync"
            title={
              syncConfigured
                ? "Toggle encrypted cloud snapshot sync"
                : "Cloud sync requires DATABASE_URL & ENCRYPTION_MASTER_KEY"
            }
          />
        </div>
      </div>

      {syncError && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          {syncError}
        </p>
      )}

      <UploadCard onParsed={setParsed} hasData={Boolean(parsed)} />

      {analysis && (
        <>
          <StatTiles
            followers={analysis.counts.followers}
            following={analysis.counts.following}
            nonFollowers={analysis.counts.nonFollowers}
            fans={analysis.counts.fans}
          />

          <AccountsTable
            analysis={analysis}
            whitelist={whitelist}
            onToggleWhitelist={(u) => void handleToggleWhitelist(u)}
          />
        </>
      )}

      <SnapshotsPanel
        snapshots={snapshots}
        canSaveCurrent={Boolean(parsed)}
        saving={savingSnapshot}
        onSaveSnapshot={handleSaveSnapshot}
        onDeleteSnapshot={handleDeleteSnapshot}
      />
    </div>
  );
}
