import { unzipSync } from "fflate";
import { ZodError } from "zod";
import {
  mergeAccountLists,
  parseFollowersJson,
  parseFollowingJson,
} from "../lib/instagram/parser";
import {
  isFollowersFileName,
  isFollowingFileName,
  isRelevantExportEntry,
  MAX_UNCOMPRESSED_BYTES,
  MAX_ZIP_BYTES,
  MAX_ZIP_ENTRIES,
} from "../lib/instagram/zip-limits";
import type { InstagramAccount, ParsedExport } from "../lib/instagram/types";

export type WorkerRequest =
  | { type: "parse-zip"; buffer: ArrayBuffer }
  | { type: "parse-json"; files: { name: string; text: string }[] };

export type WorkerResponse =
  | { ok: true; data: ParsedExport }
  | { ok: false; error: string };

const textDecoder = new TextDecoder("utf-8", { fatal: true });

function parseZipBuffer(buffer: ArrayBuffer): ParsedExport {
  if (buffer.byteLength <= 0 || buffer.byteLength > MAX_ZIP_BYTES) {
    throw new Error(
      `ZIP exceeds the ${MAX_ZIP_BYTES / (1024 * 1024)} MB limit.`
    );
  }

  let entryCount = 0;
  let declaredUncompressedBytes = 0;

  const extracted = unzipSync(new Uint8Array(buffer), {
    filter(file) {
      entryCount += 1;
      if (entryCount > MAX_ZIP_ENTRIES) {
        throw new Error(
          `ZIP contains more than ${MAX_ZIP_ENTRIES} entries and was rejected.`
        );
      }

      if (!isRelevantExportEntry(file.name)) {
        return false;
      }

      declaredUncompressedBytes += file.originalSize;
      if (declaredUncompressedBytes > MAX_UNCOMPRESSED_BYTES) {
        throw new Error(
          "Extracted export data exceeds the uncompressed size limit."
        );
      }
      return true;
    },
  });

  let actualBytes = 0;
  const followerArrays: InstagramAccount[][] = [];
  let followingList: InstagramAccount[] | null = null;

  for (const [entryName, bytes] of Object.entries(extracted)) {
    actualBytes += bytes.byteLength;
    if (actualBytes > MAX_UNCOMPRESSED_BYTES) {
      throw new Error(
        "Extracted export data exceeds the uncompressed size limit."
      );
    }

    const jsonText = textDecoder.decode(bytes);
    const parsedJson: unknown = JSON.parse(jsonText);

    if (isFollowersFileName(entryName)) {
      followerArrays.push(parseFollowersJson(parsedJson));
    } else if (isFollowingFileName(entryName)) {
      followingList = parseFollowingJson(parsedJson);
    }
  }

  if (followerArrays.length === 0 && !followingList) {
    throw new Error(
      "No followers_*.json or following.json found in the ZIP. Make sure you exported JSON format."
    );
  }

  return {
    followers: mergeAccountLists(followerArrays),
    following: followingList ?? [],
    parsedAt: Date.now(),
    source: "zip",
  };
}

function parseJsonFiles(
  files: { name: string; text: string }[]
): ParsedExport {
  const followerArrays: InstagramAccount[][] = [];
  let followingList: InstagramAccount[] | null = null;

  for (const file of files) {
    const parsedJson: unknown = JSON.parse(file.text);
    if (isFollowersFileName(file.name)) {
      followerArrays.push(parseFollowersJson(parsedJson));
    } else if (isFollowingFileName(file.name)) {
      followingList = parseFollowingJson(parsedJson);
    } else {
      // Fallback: detect by JSON structure if filename was renamed
      if (Array.isArray(parsedJson)) {
        followerArrays.push(parseFollowersJson(parsedJson));
      } else if (
        typeof parsedJson === "object" &&
        parsedJson !== null &&
        "relationships_following" in parsedJson
      ) {
        followingList = parseFollowingJson(parsedJson);
      } else {
        throw new Error(
          `Unrecognized JSON file "${file.name}". Expected followers_1.json or following.json.`
        );
      }
    }
  }

  if (followerArrays.length === 0 && !followingList) {
    throw new Error("No valid follower or following data found.");
  }

  return {
    followers: mergeAccountLists(followerArrays),
    following: followingList ?? [],
    parsedAt: Date.now(),
    source: "json",
  };
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  try {
    const req = event.data;
    const data =
      req.type === "parse-zip"
        ? parseZipBuffer(req.buffer)
        : parseJsonFiles(req.files);

    const response: WorkerResponse = { ok: true, data };
    self.postMessage(response);
  } catch (err) {
    let message = "Failed to parse export.";
    if (err instanceof ZodError) {
      message =
        "Invalid Instagram export JSON structure. Make sure you selected JSON format and uploaded followers_1.json / following.json.";
    } else if (err instanceof Error) {
      message = err.message;
    }
    const response: WorkerResponse = { ok: false, error: message };
    self.postMessage(response);
  }
};
