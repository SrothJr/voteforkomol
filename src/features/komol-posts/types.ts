// Shared client/server shape of a Komol post as returned by /api/komol-posts and /api/admin/komol-posts.
export type KomolPost = {
  id: number;
  body: string;
  kind: "message" | "speech";
  published: boolean;
  createdAt: number; // unix seconds
  photo: { id: string; width: number; height: number } | null;
  /** who wrote it — only sent to admins */
  author?: { name: string; email: string } | null;
};
export type KomolPage = { posts: KomolPost[]; next: number | null };

export const imgUrl = (id: string) => `/api/img/${id}`;

/** "১০ ডিসেম্বর, ২০২৬" / "10 December 2026". */
export function formatPostDate(unix: number, lang: "bn" | "en") {
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "long", year: "numeric" })
    .format(new Date(unix * 1000));
}
