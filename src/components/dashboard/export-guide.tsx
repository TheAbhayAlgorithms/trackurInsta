"use client";

import { HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function ExportGuide() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5 text-zinc-500">
          <HelpCircle className="h-4 w-4" />
          How to get your export
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>How to download your Instagram data</DialogTitle>
          <DialogDescription>
            Followlens only uses Instagram&apos;s official export. Never enter
            your Instagram password anywhere.
          </DialogDescription>
        </DialogHeader>
        <ol className="mt-4 space-y-2.5 text-sm text-zinc-700 dark:text-zinc-300">
          <li className="flex gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-medium text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
              1
            </span>
            <span>
              Open <strong>Instagram</strong> &rarr;{" "}
              <strong>Accounts Center</strong>.
            </span>
          </li>
          <li className="flex gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-medium text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
              2
            </span>
            <span>
              Go to <strong>Your information and permissions</strong> &rarr;{" "}
              <strong>Download your information</strong>.
            </span>
          </li>
          <li className="flex gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-medium text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
              3
            </span>
            <span>
              Choose <strong>Some of your information</strong> and select{" "}
              <strong>Followers and following</strong> only.
            </span>
          </li>
          <li className="flex gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-medium text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
              4
            </span>
            <span>
              Set format to <strong>JSON</strong> (not HTML), download the ZIP,
              and drop it here.
            </span>
          </li>
        </ol>
      </DialogContent>
    </Dialog>
  );
}
