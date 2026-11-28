"use client";

import * as React from "react";
import {
  ArrowUpDown,
  Check,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  RotateCcw,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { buildCsv } from "@/lib/instagram/parser";
import type {
  AnalysisResult,
  AnalysisTab,
  InstagramAccount,
} from "@/lib/instagram/types";

interface AccountsTableProps {
  analysis: AnalysisResult;
  whitelist: Set<string>;
  onToggleWhitelist: (username: string) => void;
}

type SortField = "username" | "date";
type SortDir = "asc" | "desc";

function formatTimestamp(ts: number): string {
  if (!ts) return "—";
  return new Date(ts * 1000).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function AccountsTable({
  analysis,
  whitelist,
  onToggleWhitelist,
}: AccountsTableProps) {
  const [activeTab, setActiveTab] =
    React.useState<AnalysisTab>("non_followers");
  const [query, setQuery] = React.useState("");
  const [sortField, setSortField] = React.useState<SortField>("username");
  const [sortDir, setSortDir] = React.useState<SortDir>("asc");
  const [copied, setCopied] = React.useState(false);

  const rawList: InstagramAccount[] = React.useMemo(() => {
    switch (activeTab) {
      case "non_followers":
        return analysis.nonFollowers;
      case "fans":
        return analysis.fans;
      case "mutuals":
        return analysis.mutuals;
      case "everyone":
        return analysis.everyone;
    }
  }, [activeTab, analysis]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? rawList.filter((a) => a.username.toLowerCase().includes(q))
      : [...rawList];

    list.sort((a, b) => {
      if (sortField === "username") {
        const cmp = a.username.localeCompare(b.username);
        return sortDir === "asc" ? cmp : -cmp;
      }
      const cmp = a.timestamp - b.timestamp;
      return sortDir === "asc" ? cmp : -cmp;
    });

    return list;
  }, [rawList, query, sortField, sortDir]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir(field === "date" ? "desc" : "asc");
    }
  };

  const handleCopy = async () => {
    const text = filtered.map((a) => a.username).join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleExportCsv = () => {
    const csv = buildCsv(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `followlens-${activeTab}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const tabs: { id: AnalysisTab; label: string; count: number }[] = [
    {
      id: "non_followers",
      label: "Non-followers",
      count: analysis.counts.nonFollowers,
    },
    { id: "fans", label: "Fans", count: analysis.counts.fans },
    { id: "mutuals", label: "Mutuals", count: analysis.counts.mutuals },
    { id: "everyone", label: "Everyone", count: analysis.counts.everyone },
  ];

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as AnalysisTab)}
            >
              <TabsList>
                {tabs.map((tab) => (
                  <TabsTrigger key={tab.id} value={tab.id}>
                    <span>{tab.label}</span>
                    <Badge
                      variant={activeTab === tab.id ? "accent" : "neutral"}
                    >
                      {tab.count}
                    </Badge>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleCopy()}
                disabled={filtered.length === 0}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? "Copied" : "Copy list"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCsv}
                disabled={filtered.length === 0}
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search username..."
                aria-label="Search username"
                className="pl-9"
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleSort("username")}
                className="gap-1.5"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                Username{" "}
                {sortField === "username"
                  ? sortDir === "asc"
                    ? "(A–Z)"
                    : "(Z–A)"
                  : ""}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleSort("date")}
                className="gap-1.5"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                Date{" "}
                {sortField === "date"
                  ? sortDir === "desc"
                    ? "(Newest)"
                    : "(Oldest)"
                  : ""}
              </Button>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-200 py-12 text-center dark:border-zinc-800">
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                No accounts match this view
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {query
                  ? "Try clearing your search filter."
                  : "Nothing to show in this category."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                  <tr>
                    <th className="px-4 py-2.5">Username</th>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {filtered.map((account) => {
                    const isWhitelisted = whitelist.has(
                      account.username.toLowerCase()
                    );
                    return (
                      <tr
                        key={account.username}
                        className="hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40"
                      >
                        <td className="px-4 py-2.5 font-medium text-zinc-900 dark:text-zinc-100">
                          @{account.username}
                          {isWhitelisted && (
                            <Badge variant="outline" className="ml-2">
                              Whitelisted
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                          {formatTimestamp(account.timestamp)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {(activeTab === "non_followers" ||
                              isWhitelisted) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  onToggleWhitelist(account.username)
                                }
                                title={
                                  isWhitelisted
                                    ? "Remove from whitelist"
                                    : "Whitelist (hide from Non-followers)"
                                }
                              >
                                {isWhitelisted ? (
                                  <>
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">
                                      Unwhitelist
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">
                                      Whitelist
                                    </span>
                                  </>
                                )}
                              </Button>
                            )}
                            <Button asChild variant="outline" size="sm">
                              <a
                                href={`https://www.instagram.com/${encodeURIComponent(account.username)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Open profile
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
