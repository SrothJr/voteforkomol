// Create (or reset) a staff account directly in D1. Used once to bootstrap the first admin,
// or to recover a locked-out admin. Prints a generated password ONCE — it is never stored in plain text.
//
//   node scripts/create-admin.mts <email> "<name>" [admin|mod] --local
//   node scripts/create-admin.mts <email> "<name>" [admin|mod] --remote   (production — only when asked)
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { generatePassword, hashPassword } from "../src/features/auth/password.ts";

const args = process.argv.slice(2);
const target = args.includes("--remote") ? "--remote" : args.includes("--local") ? "--local" : null;
const [email, name, role = "admin"] = args.filter((a) => !a.startsWith("--"));
if (!target || !email || !name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !["admin", "mod"].includes(role)) {
  console.error('usage: node scripts/create-admin.mts <email> "<name>" [admin|mod] --local|--remote');
  process.exit(1);
}

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const password = generatePassword();
const h = await hashPassword(password);
const sql = `INSERT INTO staff (email, name, role, pw_hash, pw_salt, pw_iter, active)
VALUES (${q(email.trim().toLowerCase())}, ${q(name.trim())}, ${q(role)}, ${q(h.hash)}, ${q(h.salt)}, ${h.iter}, 1)
ON CONFLICT(email) DO UPDATE SET name = excluded.name, role = excluded.role, pw_hash = excluded.pw_hash,
  pw_salt = excluded.pw_salt, pw_iter = excluded.pw_iter, active = 1;
DELETE FROM sessions WHERE staff_id = (SELECT id FROM staff WHERE email = ${q(email.trim().toLowerCase())});`;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vfk-admin-"));
const file = path.join(dir, "admin.sql");
fs.writeFileSync(file, sql, { mode: 0o600 });
try {
  execFileSync("npx", ["wrangler", "d1", "execute", "voteforkomol", target, "--file", file], {
    stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, CI: "1" },
  });
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`\n✓ ${role} ${email} saved (${target.slice(2)}).\n  Password (shown once): ${password}\n  Log in at /admin and change it under "অ্যাকাউন্ট".\n`);
