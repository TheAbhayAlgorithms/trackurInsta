export const MAX_ZIP_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_JSON_BYTES = 25 * 1024 * 1024; // 25 MB per JSON file
export const MAX_ZIP_ENTRIES = 5000;
export const MAX_UNCOMPRESSED_BYTES = 100 * 1024 * 1024; // 100 MB

const FOLLOWERS_FILE_RE = /(?:^|\/)followers_\d+\.json$/i;
const FOLLOWING_FILE_RE = /(?:^|\/)following\.json$/i;

export function isFollowersFileName(name: string): boolean {
  if (name.startsWith("__MACOSX/") || name.includes("..")) return false;
  return FOLLOWERS_FILE_RE.test(name);
}

export function isFollowingFileName(name: string): boolean {
  if (name.startsWith("__MACOSX/") || name.includes("..")) return false;
  return FOLLOWING_FILE_RE.test(name);
}

export function isRelevantExportEntry(name: string): boolean {
  return isFollowersFileName(name) || isFollowingFileName(name);
}

export function validateUploadFileMeta(file: {
  name: string;
  size: number;
}): { kind: "zip" | "json" } {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".zip")) {
    if (file.size <= 0 || file.size > MAX_ZIP_BYTES) {
      throw new Error(
        `ZIP file must be between 1 byte and ${MAX_ZIP_BYTES / (1024 * 1024)} MB.`
      );
    }
    return { kind: "zip" };
  }
  if (lower.endsWith(".json")) {
    if (file.size <= 0 || file.size > MAX_JSON_BYTES) {
      throw new Error(
        `JSON file must be between 1 byte and ${MAX_JSON_BYTES / (1024 * 1024)} MB.`
      );
    }
    return { kind: "json" };
  }
  throw new Error(
    `Unsupported file "${file.name}". Please upload a .zip export or followers_1.json + following.json.`
  );
}
