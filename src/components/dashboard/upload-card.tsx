"use client";

import * as React from "react";
import { FileArchive, ShieldCheck, Upload } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ExportGuide } from "@/components/dashboard/export-guide";
import { parseExportFilesInWorker } from "@/lib/instagram/client-parser";
import type { ParsedExport } from "@/lib/instagram/types";
import { cn } from "@/lib/utils";

interface UploadCardProps {
  onParsed: (data: ParsedExport) => void;
  hasData: boolean;
}

export function UploadCard({ onParsed, hasData }: UploadCardProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setLoading(true);
    try {
      const files = Array.from(fileList);
      const parsed = await parseExportFilesInWorker(files);
      onParsed(parsed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not parse the export."
      );
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <Card>
      <CardContent className="p-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={cn(
            "flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-8 text-center transition-colors",
            dragging
              ? "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20"
              : "border-zinc-300 dark:border-zinc-800"
          )}
        >
          {loading ? (
            <div className="flex w-full max-w-xs flex-col items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-full" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-32" />
            </div>
          ) : (
            <>
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {hasData ? (
                  <FileArchive className="h-5 w-5" />
                ) : (
                  <Upload className="h-5 w-5" />
                )}
              </div>
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                Drop your Instagram export{" "}
                <span className="text-zinc-500 dark:text-zinc-400">
                  (.zip or followers_1.json + following.json)
                </span>
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                <ShieldCheck className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                Parsed 100% locally in a browser Web Worker. Max 50 MB.
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => inputRef.current?.click()}
                >
                  Choose file
                </Button>
                <ExportGuide />
              </div>

              <input
                ref={inputRef}
                type="file"
                accept=".zip,.json,application/zip,application/json"
                multiple
                className="sr-only"
                onChange={(e) => void handleFiles(e.target.files)}
              />
            </>
          )}

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
