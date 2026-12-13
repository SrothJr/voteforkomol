// Shape of a supporter post ("কেন কমল?") as the browser sees it.
export type SupporterPost = {
  id: number;
  name: string;
  ward: number | null;
  bari: string | null;
  village: string | null;
  profession: string | null;
  message: string;
  createdAt: number; // unix seconds
  hearts: number;
  photo: { id: string; width: number; height: number } | null;
  /** pinned by the team → shown above the newest posts */
  pinned?: boolean;
};
/** A team member as shown to admins ("who approved / pinned / wrote this"). */
export type StaffRef = { name: string; email: string };
export type StaffSupporterPost = SupporterPost & {
  status: "pending" | "approved" | "rejected";
  /** admins only (undefined for mods) */
  reviewer?: StaffRef | null;
  pinner?: StaffRef | null;
};
export type SupporterPage<T = SupporterPost> = { posts: T[]; next: number | null };

export const SUPPORTER_LIMITS = { name: 60, field: 60, message: 1000 } as const;
/** Pinned posts all come on the first page, so keep the number small. */
export const MAX_PINNED = 10;
