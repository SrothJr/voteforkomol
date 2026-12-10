import "server-only";
import { getEnv } from "@/db/client";

/** Verify a Cloudflare Turnstile token server-side. Fails closed if the secret is missing. */
export async function verifyTurnstile(token: string | null, ip: string): Promise<boolean> {
  const secret = getEnv().TURNSTILE_SECRET;
  if (!secret || !token || token.length > 2048) return false;
  const body = new FormData();
  body.set("secret", secret);
  body.set("response", token);
  if (ip !== "local") body.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
