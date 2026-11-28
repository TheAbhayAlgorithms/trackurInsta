import type { ParsedExport } from "./types";
import { validateUploadFileMeta } from "./zip-limits";
import type {
  WorkerRequest,
  WorkerResponse,
} from "@/workers/export-parser.worker";

function runInWorker(
  request: WorkerRequest,
  transfer: Transferable[] = []
): Promise<ParsedExport> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL("../../workers/export-parser.worker.ts", import.meta.url),
      { type: "module" }
    );

    const cleanup = () => {
      worker.terminate();
    };

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      cleanup();
      if (event.data.ok) {
        resolve(event.data.data);
      } else {
        reject(new Error(event.data.error));
      }
    };

    worker.onerror = () => {
      cleanup();
      reject(new Error("Export parser worker failed unexpectedly."));
    };

    worker.postMessage(request, transfer);
  });
}

export async function parseExportFilesInWorker(
  files: File[]
): Promise<ParsedExport> {
  if (files.length === 0) {
    throw new Error("Please select a .zip export or JSON files.");
  }

  if (files.length === 1 && files[0].name.toLowerCase().endsWith(".zip")) {
    const file = files[0];
    validateUploadFileMeta({ name: file.name, size: file.size });
    const buffer = await file.arrayBuffer();
    return runInWorker({ type: "parse-zip", buffer }, [buffer]);
  }

  const jsonPayloads: { name: string; text: string }[] = [];
  for (const file of files) {
    const { kind } = validateUploadFileMeta({
      name: file.name,
      size: file.size,
    });
    if (kind !== "json") {
      throw new Error(
        "Upload either a single .zip export or one or more .json files."
      );
    }
    jsonPayloads.push({
      name: file.name,
      text: await file.text(),
    });
  }

  return runInWorker({ type: "parse-json", files: jsonPayloads });
}
