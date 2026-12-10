// Password hashing with WebCrypto PBKDF2-SHA256. No imports, so scripts/create-admin.mts can use it with plain Node.
//
// Iterations: 20k ≈ 3 ms CPU — fits the Workers free plan (10 ms/request). Passwords are machine-generated
// (~79 bits, see generatePassword) so brute force is hopeless anyway. The count is stored per hash; raise
// PBKDF2_ITER (e.g. 100k on Workers Paid) and old hashes are upgraded on the next successful login.
export const PBKDF2_ITER = 20_000;
export const MIN_PASSWORD_LENGTH = 10;

const enc = new TextEncoder();

function b64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
function unb64(s: string): Uint8Array {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", enc.encode(password.normalize("NFC")), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations }, key, 256);
  return new Uint8Array(bits);
}

export type PasswordHash = { hash: string; salt: string; iter: number };

export async function hashPassword(password: string, iter = PBKDF2_ITER): Promise<PasswordHash> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { hash: b64(await derive(password, salt, iter)), salt: b64(salt), iter };
}

export async function verifyPassword(password: string, stored: PasswordHash): Promise<boolean> {
  const got = await derive(password, unb64(stored.salt), stored.iter);
  const want = unb64(stored.hash);
  if (got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got[i] ^ want[i]; // constant time
  return diff === 0;
}

// No look-alikes (0/o, 1/l/i) — easy to read out over the phone and type on a phone keyboard.
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** e.g. "k7mp-q2xr-a9td-hw4e" — 16 random chars from 31 ≈ 79 bits. */
export function generatePassword(): string {
  const out: string[] = [];
  while (out.length < 16) {
    for (const b of crypto.getRandomValues(new Uint8Array(32))) {
      if (b < 248 && out.length < 16) out.push(ALPHABET[b % 31]); // 248 = 8·31 → no modulo bias
    }
  }
  return [0, 4, 8, 12].map((i) => out.slice(i, i + 4).join("")).join("-");
}
