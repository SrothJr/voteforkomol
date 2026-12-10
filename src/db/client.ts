import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

/** Worker bindings + secrets (DB, IP_SALT, …). Only call inside a request (route handler / dynamic code). */
export function getEnv(): CloudflareEnv {
  return getCloudflareContext().env;
}

/** Drizzle over D1. Keep queries standard SQLite so a move to better-sqlite3 is a one-file change. */
export function getDb() {
  return drizzle(getEnv().DB, { schema });
}

export type Db = ReturnType<typeof getDb>;
