import NextAuth from "next-auth";
import PostgresAdapter from "@auth/pg-adapter";
import { getPool } from "@/lib/db/pool";
import { authConfig } from "@/auth.config";

const pool = getPool();

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: pool ? PostgresAdapter(pool) : undefined,
});
