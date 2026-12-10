import { getDb } from "@/db/client";
import { fail, json, sameOrigin } from "@/lib/api";
import { clearSessionCookie, deleteSession } from "@/features/auth/session";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("bad_origin", 403);
  await deleteSession(getDb(), req);
  return json({ ok: true }, { headers: { "Set-Cookie": clearSessionCookie() } });
}
