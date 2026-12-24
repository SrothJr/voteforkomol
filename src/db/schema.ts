import { sql } from "drizzle-orm";
import { blob, index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

// Standard SQLite only (portable: D1 today, better-sqlite3 on a VPS later).
// Timestamps are unix epoch seconds.
const createdAt = () => integer("created_at").notNull().default(sql`(unixepoch())`);

/** Campaign team: one admin (manages team) + a few mods (moderate, post Komol's messages). No self-signup. */
export const staff = sqliteTable("staff", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull(),
  name: text("name").notNull(),
  role: text("role", { enum: ["admin", "mod"] }).notNull(),
  pwHash: text("pw_hash").notNull(), // base64 PBKDF2-SHA256
  pwSalt: text("pw_salt").notNull(), // base64, 16 bytes
  pwIter: integer("pw_iter").notNull(), // stored per hash so it can be raised later
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("staff_email_uq").on(t.email)]);

/** Login sessions. Only the SHA-256 of the cookie token is stored. */
export const sessions = sqliteTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  staffId: integer("staff_id").notNull().references(() => staff.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),
  createdAt: createdAt(),
}, (t) => [index("sessions_staff_idx").on(t.staffId)]);

/** Photos as small WebP blobs (no R2 on the free plan). Separate table so lists never read the bytes. */
export const images = sqliteTable("images", {
  id: text("id").primaryKey(), // random, URL-safe; never reused → immutable caching
  mime: text("mime").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  bytes: blob("bytes", { mode: "buffer" }).notNull(),
  /** false while the owning supporter post is pending → only staff may load it. */
  isPublic: integer("is_public", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

/** "কেন কমল?" — supporters' messages, published only after a mod/admin approves. */
export const supporterPosts = sqliteTable("supporter_posts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  ward: integer("ward"), // 1–9, optional
  bari: text("bari"),
  village: text("village"),
  profession: text("profession"),
  message: text("message").notNull(),
  photoId: text("photo_id").references(() => images.id, { onDelete: "set null" }),
  status: text("status", { enum: ["pending", "approved", "rejected"] }).notNull().default("pending"),
  ipHash: text("ip_hash"), // salted hash, for abuse handling only
  createdAt: createdAt(),
  reviewedBy: integer("reviewed_by").references(() => staff.id, { onDelete: "set null" }),
  reviewedAt: integer("reviewed_at"),
  /** Total of supporter_hearts, kept here so the wall never counts rows. */
  hearts: integer("hearts").notNull().default(0),
  /** Pinned by staff → shown above the newest posts on the wall (latest pin first). null = not pinned. */
  pinnedAt: integer("pinned_at"),
  pinnedBy: integer("pinned_by").references(() => staff.id, { onDelete: "set null" }),
}, (t) => [
  index("supporter_posts_status_id_idx").on(t.status, t.id),
  index("supporter_posts_status_pinned_idx").on(t.status, t.pinnedAt),
]);

/**
 * Signatures of Rajganj people living abroad (/probashi-form). Public only after staff approve;
 * a refused or removed signature is deleted together with its photo.
 */
export const probashiSignatures = sqliteTable("probashi_signatures", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  country: text("country").notNull(), // ISO 3166-1 alpha-2, see features/probashi/countries.ts
  ward: integer("ward").notNull(), // 1–9
  bari: text("bari").notNull(),
  message: text("message").notNull(), // at most 30 words, so it fits in the list pictures
  photoId: text("photo_id").references(() => images.id, { onDelete: "set null" }),
  status: text("status", { enum: ["pending", "approved"] }).notNull().default("pending"),
  ipHash: text("ip_hash"), // salted hash, for abuse handling only
  createdAt: createdAt(),
  reviewedBy: integer("reviewed_by").references(() => staff.id, { onDelete: "set null" }),
  reviewedAt: integer("reviewed_at"),
}, (t) => [index("probashi_signatures_status_id_idx").on(t.status, t.id)]);

/** Komol's own messages / speeches, posted by staff. */
export const komolPosts = sqliteTable("komol_posts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  body: text("body").notNull(),
  photoId: text("photo_id").references(() => images.id, { onDelete: "set null" }),
  kind: text("kind", { enum: ["message", "speech"] }).notNull().default("message"),
  published: integer("published", { mode: "boolean" }).notNull().default(true),
  createdBy: integer("created_by").references(() => staff.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: integer("updated_at"),
  /** Total of komol_hearts, kept here so the feed never counts rows. */
  hearts: integer("hearts").notNull().default(0),
}, (t) => [index("komol_posts_published_id_idx").on(t.published, t.id)]);

/** One heart per browser (random code from the visitor's browser, no personal data). Deleted with the post. */
export const komolHearts = sqliteTable("komol_hearts", {
  postId: integer("post_id").notNull().references(() => komolPosts.id, { onDelete: "cascade" }),
  device: text("device").notNull(),
}, (t) => [primaryKey({ columns: [t.postId, t.device] })]);
export const supporterHearts = sqliteTable("supporter_hearts", {
  postId: integer("post_id").notNull().references(() => supporterPosts.id, { onDelete: "cascade" }),
  device: text("device").notNull(),
}, (t) => [primaryKey({ columns: [t.postId, t.device] })]);

/** Fixed-window counters for rate limiting (key already includes the window). */
export const rateLimits = sqliteTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  expiresAt: integer("expires_at").notNull(),
}, (t) => [index("rate_limits_expires_idx").on(t.expiresAt)]);

/** Anonymous usage totals per Bangladesh day and event (e.g. "poster_save"): no person, device or IP. */
export const usageDaily = sqliteTable("usage_daily", {
  day: text("day").notNull(), // YYYY-MM-DD, Asia/Dhaka
  event: text("event").notNull(),
  count: integer("count").notNull(),
}, (t) => [primaryKey({ columns: [t.day, t.event] })]);

/**
 * Voter areas (ভোটার এলাকা) of Rajganj union, from the headers of the EC voter list (চূড়ান্ত, 9/12/2026).
 * Loaded by scripts/import-voters (never from the site). Polling centres get added when the list arrives.
 */
export const voterAreas = sqliteTable("voter_areas", {
  code: text("code").primaryKey(), // "0289" (EC voter area number)
  name: text("name").notNull(), // as printed, e.g. "দক্ষিণ কেশব পুর"
  ward: integer("ward").notNull(), // 1–9
  maleCount: integer("male_count").notNull(),
  femaleCount: integer("female_count").notNull(),
  postOffice: text("post_office"),
  postCode: text("post_code"),
});

/**
 * Voters from the EC "ছবি ছাড়া" voter list — personal data: only reachable through the rate-limited
 * name + father's name search, never listed. voter_no is the rowid (no extra index → fewer D1 row writes).
 * Text is exactly as printed in the list (including its spelling mistakes); *_key = nameKey() of it.
 */
export const voters = sqliteTable("voters", {
  voterNo: integer("voter_no").primaryKey(), // 12 digits, e.g. 750289629528
  areaCode: text("area_code").notNull().references(() => voterAreas.code),
  gender: text("gender", { enum: ["male", "female"] }).notNull(),
  serial: integer("serial").notNull(), // ক্রমিক নং within the area's male/female list
  name: text("name").notNull(),
  father: text("father").notNull(),
  mother: text("mother").notNull(),
  occupation: text("occupation").notNull(),
  dob: text("dob").notNull(), // YYYY-MM-DD
  address: text("address").notNull(),
  nameKey: text("name_key").notNull(),
  fatherKey: text("father_key").notNull(),
}, (t) => [
  index("voters_search_idx").on(t.nameKey, t.fatherKey),
  // voter list dashboard (/voter-list): one area's male or female list in EC order, read page by page
  index("voters_area_idx").on(t.areaCode, t.gender, t.serial),
]);

/**
 * Bari (homestead) names per voter area for the voter list dashboard, built offline by
 * scripts/import-voters/baris.mts from the voters' addresses. Spellings that fold to the same key are one row;
 * `spellings` = JSON array of the exact address parts, used to find the bari's voters.
 */
export const voterBaris = sqliteTable("voter_baris", {
  areaCode: text("area_code").notNull().references(() => voterAreas.code),
  bariKey: text("bari_key").notNull(),
  label: text("label").notNull(), // the most common spelling
  spellings: text("spellings").notNull(),
  maleCount: integer("male_count").notNull(),
  femaleCount: integer("female_count").notNull(),
}, (t) => [primaryKey({ columns: [t.areaCode, t.bariKey] })]);

export type Staff = typeof staff.$inferSelect;
export type SupporterPost = typeof supporterPosts.$inferSelect;
export type KomolPost = typeof komolPosts.$inferSelect;
