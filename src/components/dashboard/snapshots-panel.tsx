"use client";

import * as React from "react";
import { BookmarkPlus, GitCompare, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { diffSnapshots } from "@/lib/instagram/parser";
import type { Snapshot } from "@/lib/instagram/types";

interface SnapshotsPanelProps {
  snapshots: Snapshot[];
  canSaveCurrent: boolean;
  saving: boolean;
  onSaveSnapshot: (name: string) => Promise<void>;
  onDeleteSnapshot: (id: string) => Promise<void>;
}

export function SnapshotsPanel({
  snapshots,
  canSaveCurrent,
  saving,
  onSaveSnapshot,
  onDeleteSnapshot,
}: SnapshotsPanelProps) {
  const [name, setName] = React.useState("");
  const [olderId, setOlderId] = React.useState<string>("");
  const [newerId, setNewerId] = React.useState<string>("");

  React.useEffect(() => {
    if (snapshots.length >= 2) {
      if (!newerId || !snapshots.some((s) => s.id === newerId)) {
        setNewerId(snapshots[0].id);
      }
      if (!olderId || !snapshots.some((s) => s.id === olderId)) {
        setOlderId(snapshots[1].id);
      }
    }
  }, [snapshots, olderId, newerId]);

  const older = snapshots.find((s) => s.id === olderId);
  const newer = snapshots.find((s) => s.id === newerId);

  const diff = React.useMemo(() => {
    if (!older || !newer || older.id === newer.id) return null;
    return diffSnapshots(older, newer);
  }, [older, newer]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      name.trim() ||
      `Snapshot ${new Date().toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}`;
    await onSaveSnapshot(label);
    setName("");
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Snapshots &amp; Diff</CardTitle>
            <CardDescription>
              Save snapshots over time to see new and lost followers.
            </CardDescription>
          </div>
          {canSaveCurrent && (
            <form onSubmit={(e) => void handleSave(e)} className="flex gap-2">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Snapshot label (optional)"
                className="w-48"
                maxLength={64}
              />
              <Button type="submit" size="sm" disabled={saving}>
                <BookmarkPlus className="h-4 w-4" />
                {saving ? "Saving..." : "Save snapshot"}
              </Button>
            </form>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {snapshots.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-200 py-8 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            No snapshots saved yet. Upload an export and click &ldquo;Save
            snapshot&rdquo; to track changes.
          </div>
        ) : (
          <>
            <div className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
              {snapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="flex items-center justify-between px-4 py-2.5 text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-medium text-zinc-900 dark:text-zinc-100">
                      {snap.name}
                    </span>
                    <Badge variant="neutral">
                      {snap.followers.length} followers
                    </Badge>
                    {snap.synced && <Badge variant="accent">Synced</Badge>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      {new Date(snap.createdAt).toLocaleDateString()}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete snapshot ${snap.name}`}
                      onClick={() => void onDeleteSnapshot(snap.id)}
                    >
                      <Trash2 className="h-4 w-4 text-zinc-400 hover:text-red-600" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {snapshots.length >= 2 && (
              <div className="space-y-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
                <div className="flex flex-wrap items-center gap-3">
                  <GitCompare className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-sm font-medium">Compare</span>
                  <select
                    aria-label="Older snapshot"
                    value={olderId}
                    onChange={(e) => setOlderId(e.target.value)}
                    className="h-8 rounded-md border border-zinc-200 bg-white px-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                  >
                    {snapshots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({new Date(s.createdAt).toLocaleDateString()})
                      </option>
                    ))}
                  </select>
                  <span className="text-xs text-zinc-400">&rarr;</span>
                  <select
                    aria-label="Newer snapshot"
                    value={newerId}
                    onChange={(e) => setNewerId(e.target.value)}
                    className="h-8 rounded-md border border-zinc-200 bg-white px-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                  >
                    {snapshots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({new Date(s.createdAt).toLocaleDateString()})
                      </option>
                    ))}
                  </select>
                </div>

                {diff ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-md border border-zinc-200 p-3 dark:border-zinc-800">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                          New followers
                        </span>
                        <Badge variant="accent">
                          +{diff.newFollowers.length}
                        </Badge>
                      </div>
                      {diff.newFollowers.length === 0 ? (
                        <p className="mt-2 text-xs text-zinc-400">None</p>
                      ) : (
                        <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-xs">
                          {diff.newFollowers.map((u) => (
                            <li key={u}>@{u}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="rounded-md border border-zinc-200 p-3 dark:border-zinc-800">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                          Lost followers
                        </span>
                        <Badge variant="neutral">
                          -{diff.lostFollowers.length}
                        </Badge>
                      </div>
                      {diff.lostFollowers.length === 0 ? (
                        <p className="mt-2 text-xs text-zinc-400">None</p>
                      ) : (
                        <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-xs">
                          {diff.lostFollowers.map((u) => (
                            <li key={u}>@{u}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500">
                    Select two different snapshots to compare.
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
