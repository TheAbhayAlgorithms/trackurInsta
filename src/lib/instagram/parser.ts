import { z } from "zod";
import type {
  AnalysisResult,
  InstagramAccount,
  SnapshotDiff,
} from "./types";

const USERNAME_REGEX = /^[a-zA-Z0-9._]{1,64}$/;

const stringListEntrySchema = z.object({
  value: z.string().trim().optional(),
  href: z.string().optional().default(""),
  timestamp: z.number().int().nonnegative().optional().default(0),
});

const relationshipItemSchema = z.object({
  title: z.string().trim().optional(),
  media_list_data: z.array(z.unknown()).optional(),
  string_list_data: z.array(stringListEntrySchema).min(1),
});

export const followersFileSchema = z.array(relationshipItemSchema);

export const followingFileSchema = z.object({
  relationships_following: z.array(relationshipItemSchema),
});

function extractUsernameFromHref(rawHref?: string): string | null {
  if (!rawHref) return null;
  try {
    const parsed = new URL(rawHref);
    if (
      parsed.protocol === "https:" &&
      (parsed.hostname === "www.instagram.com" ||
        parsed.hostname === "instagram.com")
    ) {
      const parts = parsed.pathname.split("/").filter(Boolean);
      const candidate = parts[0] === "_u" ? parts[1] : parts[0];
      if (candidate && USERNAME_REGEX.test(candidate)) {
        return candidate;
      }
    }
  } catch {
    // Ignore invalid URLs
  }
  return null;
}

/**
 * Builds a safe canonical Instagram profile URL, ignoring any untrusted href scheme.
 */
export function safeProfileHref(username: string, rawHref?: string): string {
  const canonical = `https://www.instagram.com/${encodeURIComponent(username)}`;
  if (!rawHref) return canonical;
  try {
    const parsed = new URL(rawHref);
    if (
      parsed.protocol === "https:" &&
      (parsed.hostname === "www.instagram.com" ||
        parsed.hostname === "instagram.com")
    ) {
      return parsed.toString();
    }
  } catch {
    // Fall back to canonical profile URL
  }
  return canonical;
}

function normalizeItems(
  items: z.infer<typeof relationshipItemSchema>[]
): InstagramAccount[] {
  const byUsername = new Map<string, InstagramAccount>();

  for (const item of items) {
    const entry = item.string_list_data[0];
    if (!entry) continue;

    const rawUsername =
      (entry.value && entry.value.length > 0 ? entry.value : null) ??
      (item.title && item.title.length > 0 ? item.title : null) ??
      extractUsernameFromHref(entry.href);

    if (!rawUsername || !USERNAME_REGEX.test(rawUsername)) {
      throw new Error(
        "Invalid or missing Instagram username in export item."
      );
    }

    const key = rawUsername.toLowerCase();
    const existing = byUsername.get(key);
    const account: InstagramAccount = {
      username: rawUsername,
      href: safeProfileHref(rawUsername, entry.href),
      timestamp: entry.timestamp ?? 0,
    };

    if (!existing || account.timestamp > existing.timestamp) {
      byUsername.set(key, account);
    }
  }

  return Array.from(byUsername.values());
}

export function parseFollowersJson(raw: unknown): InstagramAccount[] {
  const parsed = followersFileSchema.parse(raw);
  return normalizeItems(parsed);
}

export function parseFollowingJson(raw: unknown): InstagramAccount[] {
  const parsed = followingFileSchema.parse(raw);
  return normalizeItems(parsed.relationships_following);
}

export function mergeAccountLists(
  lists: InstagramAccount[][]
): InstagramAccount[] {
  const merged = new Map<string, InstagramAccount>();
  for (const list of lists) {
    for (const acc of list) {
      const key = acc.username.toLowerCase();
      const existing = merged.get(key);
      if (!existing || acc.timestamp > existing.timestamp) {
        merged.set(key, acc);
      }
    }
  }
  return Array.from(merged.values());
}

export function analyzeRelationships(
  followers: InstagramAccount[],
  following: InstagramAccount[],
  whitelist: Set<string> = new Set()
): AnalysisResult {
  const normalizedWhitelist = new Set(
    Array.from(whitelist, (u) => u.trim().toLowerCase())
  );

  const followerMap = new Map<string, InstagramAccount>();
  for (const f of followers) {
    followerMap.set(f.username.toLowerCase(), f);
  }

  const followingMap = new Map<string, InstagramAccount>();
  for (const f of following) {
    followingMap.set(f.username.toLowerCase(), f);
  }

  const nonFollowers: InstagramAccount[] = [];
  const mutuals: InstagramAccount[] = [];
  const fans: InstagramAccount[] = [];
  const everyoneMap = new Map<string, InstagramAccount>();

  for (const [key, acc] of followingMap) {
    everyoneMap.set(key, acc);
    if (followerMap.has(key)) {
      mutuals.push(acc);
    } else if (!normalizedWhitelist.has(key)) {
      nonFollowers.push(acc);
    }
  }

  for (const [key, acc] of followerMap) {
    if (!everyoneMap.has(key)) {
      everyoneMap.set(key, acc);
    }
    if (!followingMap.has(key)) {
      fans.push(acc);
    }
  }

  const everyone = Array.from(everyoneMap.values());

  return {
    nonFollowers,
    fans,
    mutuals,
    everyone,
    counts: {
      followers: followerMap.size,
      following: followingMap.size,
      nonFollowers: nonFollowers.length,
      fans: fans.length,
      mutuals: mutuals.length,
      everyone: everyone.length,
    },
  };
}

export function diffSnapshots(
  older: { followers: string[]; following?: string[] },
  newer: { followers: string[]; following?: string[] }
): SnapshotDiff {
  const diffArrays = (prev: string[], next: string[]) => {
    const prevSet = new Map<string, string>();
    for (const u of prev) prevSet.set(u.toLowerCase(), u);

    const nextSet = new Map<string, string>();
    for (const u of next) nextSet.set(u.toLowerCase(), u);

    const added: string[] = [];
    for (const [key, val] of nextSet) {
      if (!prevSet.has(key)) added.push(val);
    }

    const removed: string[] = [];
    for (const [key, val] of prevSet) {
      if (!nextSet.has(key)) removed.push(val);
    }

    added.sort((a, b) => a.localeCompare(b));
    removed.sort((a, b) => a.localeCompare(b));
    return { added, removed };
  };

  const followerDiff = diffArrays(older.followers, newer.followers);
  const followingDiff = diffArrays(
    older.following ?? [],
    newer.following ?? []
  );

  return {
    newFollowers: followerDiff.added,
    lostFollowers: followerDiff.removed,
    newFollowing: followingDiff.added,
    lostFollowing: followingDiff.removed,
  };
}

/**
 * Escapes CSV cell values to prevent spreadsheet formula injection (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(value: string): string {
  const needsPrefix = /^[=+\-@\t\r]/.test(value);
  const safe = needsPrefix ? `'${value}` : value;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildCsv(accounts: InstagramAccount[]): string {
  const header = "username,profile_url,followed_at";
  const rows = accounts.map((acc) => {
    const isoDate =
      acc.timestamp > 0 ? new Date(acc.timestamp * 1000).toISOString() : "";
    return [
      escapeCsvCell(acc.username),
      escapeCsvCell(acc.href),
      escapeCsvCell(isoDate),
    ].join(",");
  });
  return [header, ...rows].join("\n");
}
