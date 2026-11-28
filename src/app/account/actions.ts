"use server";

import { z } from "zod";
import { auth, signOut } from "@/auth";
import { getPool, withUserRls } from "@/lib/db/pool";

const deleteSchema = z.object({
  confirmation: z.literal("DELETE"),
});

export async function deleteAccountAction(input: { confirmation: string }) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }

  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error("Please type DELETE to confirm.");
  }

  const userId = session.user.id;
  const pool = getPool();

  if (pool) {
    await withUserRls(userId, async (client) => {
      await client.query("DELETE FROM snapshots WHERE user_id = $1", [userId]);
      await client.query("DELETE FROM user_keys WHERE user_id = $1", [userId]);
      await client.query('DELETE FROM sessions WHERE "userId" = $1', [userId]);
      await client.query('DELETE FROM accounts WHERE "userId" = $1', [userId]);
      await client.query("DELETE FROM users WHERE id = $1", [userId]);
    });
  }

  await signOut({ redirectTo: "/" });
}
