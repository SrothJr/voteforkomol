import { defineConfig } from "drizzle-kit";

// Generates plain SQLite migrations into drizzle/; they are applied with
// `wrangler d1 migrations apply voteforkomol --local|--remote` (see wrangler.jsonc migrations_dir).
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
});
