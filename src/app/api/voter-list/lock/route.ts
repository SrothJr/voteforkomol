import { clearAccessCookie } from "@/features/voter-list/access";
import { fail, json, sameOrigin } from "@/lib/api";

/** POST → forgets the voter list password on this phone. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("bad_origin", 403);
  return json({ ok: true }, { headers: { "Set-Cookie": clearAccessCookie() } });
}
