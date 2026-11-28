export interface InstagramAccount {
  username: string;
  href: string;
  timestamp: number;
}

export interface ParsedExport {
  followers: InstagramAccount[];
  following: InstagramAccount[];
  parsedAt: number;
  source: "zip" | "json";
}

export type AnalysisTab = "non_followers" | "fans" | "mutuals" | "everyone";

export interface AnalysisResult {
  nonFollowers: InstagramAccount[];
  fans: InstagramAccount[];
  mutuals: InstagramAccount[];
  everyone: InstagramAccount[];
  counts: {
    followers: number;
    following: number;
    nonFollowers: number;
    fans: number;
    mutuals: number;
    everyone: number;
  };
}

export interface Snapshot {
  id: string;
  name: string;
  createdAt: number;
  followers: string[];
  following: string[];
  synced?: boolean;
}

export interface SnapshotDiff {
  newFollowers: string[];
  lostFollowers: string[];
  newFollowing: string[];
  lostFollowing: string[];
}
