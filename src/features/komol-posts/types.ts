// Shared client/server shape of a Komol post as returned by /api/komol-posts and /api/admin/komol-posts.
export type KomolPost = {
  id: number;
  body: string;
  kind: "message" | "speech";
  published: boolean;
  createdAt: number; // unix seconds
  hearts: number;
  photo: { id: string; width: number; height: number } | null;
  /** who wrote it — only sent to admins */
  author?: { name: string; email: string } | null;
};
export type KomolPage = { posts: KomolPost[]; next: number | null };

export const imgUrl = (id: string) => `/api/img/${id}`;

const bnMonths = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const bnDigit = (n: number) => String(n).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

/**
 * "১০ ডিসেম্বর, ২০২৬" / "10 December 2026", in Bangladesh time.
 * Bangla is built by hand: iOS's Intl formats bn-BD with English digits.
 */
export function formatPostDate(unix: number, lang: "bn" | "en") {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "numeric", year: "numeric" })
    .formatToParts(new Date(unix * 1000)).map((p) => [p.type, Number(p.value)]));
  if (lang === "en") return `${parts.day} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][parts.month - 1]} ${parts.year}`;
  return `${bnDigit(parts.day)} ${bnMonths[parts.month - 1]}, ${bnDigit(parts.year)}`;
}
