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
  photo: { id: string; width: number; height: number } | null;
};
export type StaffSupporterPost = SupporterPost & { status: "pending" | "approved" | "rejected" };
export type SupporterPage<T = SupporterPost> = { posts: T[]; next: number | null };

export const SUPPORTER_LIMITS = { name: 60, field: 60, message: 1000 } as const;
