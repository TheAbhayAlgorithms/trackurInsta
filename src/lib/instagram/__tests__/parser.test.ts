import { describe, expect, it } from "vitest";
import {
  analyzeRelationships,
  buildCsv,
  diffSnapshots,
  escapeCsvCell,
  mergeAccountLists,
  parseFollowersJson,
  parseFollowingJson,
  safeProfileHref,
} from "../parser";
import {
  isFollowersFileName,
  isFollowingFileName,
  MAX_ZIP_BYTES,
  validateUploadFileMeta,
} from "../zip-limits";

const sampleFollowers1 = [
  {
    title: "",
    media_list_data: [],
    string_list_data: [
      {
        href: "https://www.instagram.com/alice_dev",
        value: "alice_dev",
        timestamp: 1700000100,
      },
    ],
  },
  {
    title: "",
    media_list_data: [],
    string_list_data: [
      {
        href: "https://www.instagram.com/bob.photo",
        value: "bob.photo",
        timestamp: 1700000200,
      },
    ],
  },
];

const sampleFollowers2 = [
  {
    string_list_data: [
      {
        href: "https://www.instagram.com/fan_only",
        value: "fan_only",
        timestamp: 1700000300,
      },
    ],
  },
];

const sampleFollowing = {
  relationships_following: [
    {
      title: "",
      media_list_data: [],
      string_list_data: [
        {
          href: "https://www.instagram.com/alice_dev",
          value: "alice_dev",
          timestamp: 1700000050,
        },
      ],
    },
    {
      title: "",
      media_list_data: [],
      string_list_data: [
        {
          href: "https://www.instagram.com/brand_official",
          value: "brand_official",
          timestamp: 1700000060,
        },
      ],
    },
    {
      title: "",
      media_list_data: [],
      string_list_data: [
        {
          href: "https://www.instagram.com/ghost_user",
          value: "ghost_user",
          timestamp: 1700000070,
        },
      ],
    },
  ],
};

describe("Instagram export parser", () => {
  it("parses followers_*.json and following.json shapes", () => {
    const f1 = parseFollowersJson(sampleFollowers1);
    const f2 = parseFollowersJson(sampleFollowers2);
    const followers = mergeAccountLists([f1, f2]);
    const following = parseFollowingJson(sampleFollowing);

    expect(followers).toHaveLength(3);
    expect(following).toHaveLength(3);
    expect(followers.map((a) => a.username)).toEqual([
      "alice_dev",
      "bob.photo",
      "fan_only",
    ]);
  });

  it("parses newer following.json where username is in title and omitted from string_list_data", () => {
    const newerFollowing = {
      relationships_following: [
        {
          title: "newer_account",
          string_list_data: [
            {
              href: "https://www.instagram.com/_u/newer_account",
              timestamp: 1730000000,
            },
          ],
        },
      ],
    };

    const parsed = parseFollowingJson(newerFollowing);
    expect(parsed).toEqual([
      {
        username: "newer_account",
        href: "https://www.instagram.com/_u/newer_account",
        timestamp: 1730000000,
      },
    ]);
  });

  it("rejects malformed JSON structures with Zod", () => {
    expect(() => parseFollowersJson({ wrong: true })).toThrow();
    expect(() =>
      parseFollowingJson([{ string_list_data: [{ value: "a" }] }])
    ).toThrow();
    expect(() =>
      parseFollowersJson([
        { string_list_data: [{ value: "<script>alert(1)</script>" }] },
      ])
    ).toThrow();
  });

  it("sanitizes unsafe href schemes to canonical instagram.com URLs", () => {
    expect(safeProfileHref("alice_dev", "javascript:alert(1)")).toBe(
      "https://www.instagram.com/alice_dev"
    );
    expect(safeProfileHref("alice_dev", "https://evil.example/alice")).toBe(
      "https://www.instagram.com/alice_dev"
    );
    expect(
      safeProfileHref("alice_dev", "https://www.instagram.com/alice_dev")
    ).toBe("https://www.instagram.com/alice_dev");
  });

  it("computes non-followers, fans, mutuals, everyone, and respects whitelist", () => {
    const followers = mergeAccountLists([
      parseFollowersJson(sampleFollowers1),
      parseFollowersJson(sampleFollowers2),
    ]);
    const following = parseFollowingJson(sampleFollowing);

    const withoutWhitelist = analyzeRelationships(followers, following);
    expect(withoutWhitelist.nonFollowers.map((a) => a.username)).toEqual([
      "brand_official",
      "ghost_user",
    ]);
    expect(withoutWhitelist.fans.map((a) => a.username)).toEqual([
      "bob.photo",
      "fan_only",
    ]);
    expect(withoutWhitelist.mutuals.map((a) => a.username)).toEqual([
      "alice_dev",
    ]);
    expect(withoutWhitelist.counts.everyone).toBe(5);

    const withWhitelist = analyzeRelationships(
      followers,
      following,
      new Set(["brand_official"])
    );
    expect(withWhitelist.nonFollowers.map((a) => a.username)).toEqual([
      "ghost_user",
    ]);
    expect(withWhitelist.counts.nonFollowers).toBe(1);
  });

  it("computes snapshot diffs for new and lost followers", () => {
    const older = {
      followers: ["alice_dev", "bob.photo", "old_friend"],
      following: ["alice_dev", "brand_official"],
    };
    const newer = {
      followers: ["alice_dev", "fan_only", "new_follower"],
      following: ["alice_dev", "new_follow"],
    };

    const diff = diffSnapshots(older, newer);
    expect(diff.newFollowers).toEqual(["fan_only", "new_follower"]);
    expect(diff.lostFollowers).toEqual(["bob.photo", "old_friend"]);
    expect(diff.newFollowing).toEqual(["new_follow"]);
    expect(diff.lostFollowing).toEqual(["brand_official"]);
  });

  it("prevents CSV formula injection", () => {
    expect(escapeCsvCell("=CMD()")).toBe(`"'=CMD()"`);
    expect(escapeCsvCell("+1234")).toBe(`"'+1234"`);
    expect(escapeCsvCell("alice_dev")).toBe(`"alice_dev"`);

    const csv = buildCsv([
      {
        username: "alice_dev",
        href: "https://www.instagram.com/alice_dev",
        timestamp: 1700000000,
      },
    ]);
    expect(csv).toContain("username,profile_url,followed_at");
    expect(csv).toContain(`"alice_dev"`);
  });

  it("validates zip entry names and file size limits", () => {
    expect(
      isFollowersFileName(
        "connections/followers_and_following/followers_1.json"
      )
    ).toBe(true);
    expect(
      isFollowersFileName("__MACOSX/followers_and_following/._followers_1.json")
    ).toBe(false);
    expect(
      isFollowingFileName("connections/followers_and_following/following.json")
    ).toBe(true);
    expect(isFollowingFileName("personal_information/profile.json")).toBe(
      false
    );

    expect(() =>
      validateUploadFileMeta({ name: "export.zip", size: MAX_ZIP_BYTES + 1 })
    ).toThrow();
    expect(() =>
      validateUploadFileMeta({ name: "malware.exe", size: 1024 })
    ).toThrow();
  });
});
