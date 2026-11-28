import { handlers } from "@/auth";
import { rateLimitByIp } from "@/lib/security/rate-limit";
import type { NextRequest } from "next/server";

export const GET = handlers.GET;

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "127.0.0.1";
  const allowed = await rateLimitByIp(`auth:${ip}`, 20, "1 m");
  if (!allowed) {
    return new Response(JSON.stringify({ error: "Too many requests" }), {
      status: 429,
      headers: { "Content-Type": "application/json" },
    });
  }
  return handlers.POST(req);
}
