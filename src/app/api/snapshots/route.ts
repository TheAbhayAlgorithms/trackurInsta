import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { withUserRls } from "@/lib/db/pool";
import {
  decryptWithKey,
  encryptWithKey,
  generateWrappedUserKey,
  isEncryptionConfigured,
  unwrapUserKey,
} from "@/lib/security/crypto";
import { rateLimitByIp } from "@/lib/security/rate-limit";

const usernameSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9._]+$/);

const createSnapshotSchema = z.object({
  name: z.string().trim().min(1).max(64),
  followers: z.array(usernameSchema).max(200000),
  following: z.array(usernameSchema).max(200000),
});

const payloadSchema = z.object({
  followers: z.array(z.string()),
  following: z.array(z.string()),
});

function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "127.0.0.1"
  );
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const allowed = await rateLimitByIp(
    `sync:get:${session.user.id}:${clientIp(req)}`,
    30,
    "1 m"
  );
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  if (!isEncryptionConfigured()) {
    return NextResponse.json(
      { error: "Cloud sync is not configured." },
      { status: 503 }
    );
  }

  const userId = session.user.id;
  const snapshots = await withUserRls(userId, async (client) => {
    const keyRes = await client.query<{
      wrapped_key: string;
      wrap_iv: string;
      wrap_tag: string;
    }>(
      "SELECT wrapped_key, wrap_iv, wrap_tag FROM user_keys WHERE user_id = $1",
      [userId]
    );

    if (keyRes.rows.length === 0) {
      return [];
    }

    const dek = unwrapUserKey({
      ciphertext: keyRes.rows[0].wrapped_key,
      iv: keyRes.rows[0].wrap_iv,
      tag: keyRes.rows[0].wrap_tag,
    });

    const snapRes = await client.query<{
      id: string;
      name: string;
      ciphertext: string;
      iv: string;
      tag: string;
      created_at: Date;
    }>(
      "SELECT id, name, ciphertext, iv, tag, created_at FROM snapshots WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50",
      [userId]
    );

    return snapRes.rows.map((row) => {
      const plain = decryptWithKey(
        { ciphertext: row.ciphertext, iv: row.iv, tag: row.tag },
        dek
      );
      const parsed = payloadSchema.parse(JSON.parse(plain.toString("utf8")));
      return {
        id: row.id,
        name: row.name,
        createdAt: new Date(row.created_at).getTime(),
        followers: parsed.followers,
        following: parsed.following,
        synced: true,
      };
    });
  });

  return NextResponse.json({ snapshots });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const allowed = await rateLimitByIp(
    `sync:post:${session.user.id}:${clientIp(req)}`,
    15,
    "1 m"
  );
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  if (!isEncryptionConfigured()) {
    return NextResponse.json(
      { error: "Cloud sync is not configured." },
      { status: 503 }
    );
  }

  const body: unknown = await req.json().catch(() => null);
  const parsed = createSnapshotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid snapshot payload." },
      { status: 400 }
    );
  }

  const userId = session.user.id;
  const created = await withUserRls(userId, async (client) => {
    const keyRes = await client.query<{
      wrapped_key: string;
      wrap_iv: string;
      wrap_tag: string;
    }>(
      "SELECT wrapped_key, wrap_iv, wrap_tag FROM user_keys WHERE user_id = $1",
      [userId]
    );

    let dek: Buffer;
    if (keyRes.rows.length === 0) {
      const generated = generateWrappedUserKey();
      dek = generated.plainKey;
      await client.query(
        "INSERT INTO user_keys (user_id, wrapped_key, wrap_iv, wrap_tag) VALUES ($1, $2, $3, $4)",
        [
          userId,
          generated.wrapped.ciphertext,
          generated.wrapped.iv,
          generated.wrapped.tag,
        ]
      );
    } else {
      dek = unwrapUserKey({
        ciphertext: keyRes.rows[0].wrapped_key,
        iv: keyRes.rows[0].wrap_iv,
        tag: keyRes.rows[0].wrap_tag,
      });
    }

    const plaintext = Buffer.from(
      JSON.stringify({
        followers: parsed.data.followers,
        following: parsed.data.following,
      }),
      "utf8"
    );
    const encrypted = encryptWithKey(plaintext, dek);

    const insertRes = await client.query<{ id: string; created_at: Date }>(
      "INSERT INTO snapshots (user_id, name, ciphertext, iv, tag) VALUES ($1, $2, $3, $4, $5) RETURNING id, created_at",
      [
        userId,
        parsed.data.name,
        encrypted.ciphertext,
        encrypted.iv,
        encrypted.tag,
      ]
    );

    return {
      id: insertRes.rows[0].id,
      name: parsed.data.name,
      createdAt: new Date(insertRes.rows[0].created_at).getTime(),
    };
  });

  return NextResponse.json({ snapshot: created }, { status: 201 });
}
