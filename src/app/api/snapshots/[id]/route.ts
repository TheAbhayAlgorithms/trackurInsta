import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { withUserRls } from "@/lib/db/pool";
import { isEncryptionConfigured } from "@/lib/security/crypto";
import { rateLimitByIp } from "@/lib/security/rate-limit";

const idSchema = z.string().uuid();

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "127.0.0.1";
  const allowed = await rateLimitByIp(
    `sync:del:${session.user.id}:${ip}`,
    20,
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

  const { id } = await context.params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid snapshot ID." }, { status: 400 });
  }

  await withUserRls(session.user.id, async (client) => {
    await client.query(
      "DELETE FROM snapshots WHERE id = $1 AND user_id = $2",
      [parsedId.data, session.user!.id]
    );
  });

  return NextResponse.json({ ok: true });
}
