"use client";

// "Login" for supporters = their details remembered on this phone only (localStorage). Nothing on the server.

export type SavedProfile = {
  name: string; ward: number | null; bari: string; village: string; profession: string;
  photo: string | null; // data: URL of the 400px avatar
};
/** A post sent from this phone, kept locally so the sender can see it while it is being checked. */
export type MyPost = {
  id: number; name: string; ward: number | null; bari: string | null; village: string | null; profession: string | null;
  message: string; createdAt: number; status: "pending" | "approved" | "rejected";
};

const PROFILE = "komol.profile";
const MINE = "komol.myPosts";

function read<T>(key: string): T | null {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : null; } catch { return null; }
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode / storage full: just don't remember */ }
}

export const loadProfile = () => read<SavedProfile>(PROFILE);
export const saveProfile = (p: SavedProfile) => write(PROFILE, p);
export const forgetProfile = () => { try { localStorage.removeItem(PROFILE); localStorage.removeItem(MINE); } catch { /* ignore */ } };

export const loadMyPosts = () => read<MyPost[]>(MINE) ?? [];
export function addMyPost(p: MyPost) {
  write(MINE, [p, ...loadMyPosts().filter((x) => x.id !== p.id)].slice(0, 10));
}
export function updateMyStatuses(statuses: { id: number; status: MyPost["status"] }[]) {
  const map = new Map(statuses.map((s) => [s.id, s.status]));
  const next = loadMyPosts().map((p) => ({ ...p, status: map.get(p.id) ?? p.status }));
  write(MINE, next);
  return next;
}

export function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(b);
  });
}
export async function dataUrlToBlob(url: string): Promise<Blob> {
  return (await fetch(url)).blob();
}
