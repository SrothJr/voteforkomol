/**
 * Poster templates. Each template is two pre-rendered layers (made in the private design/ workspace):
 *   below.webp — everything under the supporter (background, sometimes Komol)
 *   above.webp — everything over the supporter (slogans, banners, sometimes Komol), transparent
 * The supporter photo and the name tag are drawn live in the browser between/over them.
 */

import type { PlateSpec } from "@/features/symbol/symbols";

export type Glow = { color: string; blur: number; dx?: number; dy?: number };

export type TagSpec = {
  x: number; y: number; w: number; h: number;
  rotate?: number; // degrees
  radius: number | [number, number, number, number];
  fill: string | [string, string]; // solid or vertical gradient
  border?: { color: string; width: number };
  inner?: { color: string; width: number }; // inset ring inside the border
  leftBar?: { color: string; width: number };
  shadow?: boolean;
  nameColor: string;
  roleColor: string;
  nameSize?: number; roleSize?: number; roleSoloSize?: number;
  /** "noto": Noto Sans Bengali for the tag text (second set); default: Baloo + Hind like the first set. */
  font?: "noto";
};

export type PosterTemplate = {
  id: string;
  width: number; height: number;
  /** Where the supporter's face goes: centre x, eye-line y, and face-box width (MediaPipe bbox). */
  slot: { cx: number; eyeY: number; faceW: number; fadeFrom: number; fadeTo: number };
  glow: Glow[];
  tag: TagSpec;
  /** The election symbol on its white plate (drawn live, so changing site.symbol needs no re-export). */
  symbol: PlateSpec;
};

const white = (a: number) => `rgba(255,255,255,${a})`;
const dark = (a: number) => `rgba(0,0,0,${a})`;

/** Second set (n1–n6, 2026-12): Noto Sans/Serif Bengali, Anek, Google Sans; ordered best first. */
const modern: PosterTemplate[] = [
  {
    id: "n1", width: 1080, height: 1350, // emerald, shirt photo, gold halo
    slot: { cx: 300, eyeY: 520, faceW: 262, fadeFrom: 860, fadeTo: 970 },
    glow: [{ color: white(0.9), blur: 4 }, { color: dark(0.5), blur: 36, dy: 14 }],
    symbol: { x: 52, y: 134, w: 212, h: 180 },
    tag: { x: 52, y: 858, w: 430, h: 96, radius: 18, fill: "#ffffff", leftBar: { color: "#f0c040", width: 12 }, shadow: true,
      nameColor: "#0a4d2a", roleColor: "#8a6a10", font: "noto" },
  },
  {
    id: "n4", width: 1080, height: 1350, // night, gold spotlight, shirt photo
    slot: { cx: 300, eyeY: 555, faceW: 255, fadeFrom: 870, fadeTo: 990 },
    glow: [{ color: "rgba(255,220,130,0.95)", blur: 4 }, { color: "rgba(255,200,90,0.35)", blur: 26 }],
    symbol: { x: 52, y: 124, w: 224, h: 190, edge: "#e6c46e", strip: "#0b3a22", ink: "#f5d77e" },
    tag: { x: 52, y: 890, w: 420, h: 94, radius: 12, fill: "rgba(6,24,16,0.88)", border: { color: "#e6c46e", width: 2 },
      nameColor: "#f5d77e", roleColor: "#ffffff", font: "noto" },
  },
  {
    id: "n5", width: 1080, height: 1350, // two photo windows side by side, supporter on the right
    slot: { cx: 786, eyeY: 455, faceW: 245, fadeFrom: 905, fadeTo: 940 },
    glow: [{ color: "rgba(0,30,12,0.35)", blur: 30, dy: 14 }],
    symbol: { x: 804, y: 1128, w: 216, h: 180, edge: "#c9a24a" },
    tag: { x: 576, y: 828, w: 420, h: 88, radius: 14, fill: "#ffffff", leftBar: { color: "#c8162b", width: 12 }, shadow: true,
      nameColor: "#0a5c33", roleColor: "#c8162b", font: "noto" },
  },
  {
    id: "n3", width: 1080, height: 1350, // big headline on top, supporter front right
    slot: { cx: 790, eyeY: 760, faceW: 265, fadeFrom: 1150, fadeTo: 1240 },
    glow: [{ color: white(0.9), blur: 4 }, { color: dark(0.45), blur: 34, dy: 14 }],
    symbol: { x: 786, y: 318, w: 236, h: 204 },
    tag: { x: 600, y: 1120, w: 420, h: 94, radius: 16, fill: "#ffffff", leftBar: { color: "#ffd34d", width: 12 }, shadow: true,
      nameColor: "#0a5c33", roleColor: "#9a6b00", font: "noto" },
  },
  {
    id: "n2", width: 1080, height: 1350, // cream editorial, green arch
    slot: { cx: 320, eyeY: 610, faceW: 252, fadeFrom: 930, fadeTo: 1010 },
    glow: [{ color: white(0.95), blur: 4 }, { color: "rgba(0,30,10,0.45)", blur: 32, dy: 12 }],
    symbol: { x: 806, y: 44, w: 214, h: 184, edge: "#c9a24a", strip: "#c8162b" },
    tag: { x: 70, y: 900, w: 420, h: 92, radius: 14, fill: "#fffaf0", leftBar: { color: "#c8162b", width: 12 }, shadow: true,
      nameColor: "#0b4d2a", roleColor: "#8a5a1a", font: "noto" },
  },
  {
    id: "n6", width: 1080, height: 1350, // sunrise over the fields
    slot: { cx: 310, eyeY: 540, faceW: 255, fadeFrom: 860, fadeTo: 975 },
    glow: [{ color: "rgba(255,240,200,0.95)", blur: 5 }, { color: "rgba(30,20,0,0.4)", blur: 34, dy: 14 }],
    symbol: { x: 62, y: 124, w: 244, h: 204, style: "open", ink: "#08431f" },
    tag: { x: 56, y: 872, w: 420, h: 94, radius: 16, fill: ["#ffe48a", "#f6c343"], shadow: true,
      nameColor: "#08431f", roleColor: "#8a2a00", font: "noto" },
  },
];

const classic: PosterTemplate[] = [
  {
    id: "t1", width: 1080, height: 1350,
    slot: { cx: 289, eyeY: 328, faceW: 261, fadeFrom: 630, fadeTo: 777 },
    glow: [{ color: "#fff", blur: 10 }, { color: white(0.9), blur: 26 }, { color: white(0.6), blur: 60 }],
    symbol: { x: 852, y: 1046, w: 200, h: 170, rotate: 3, edge: "#ffd400", strip: "#0d7a35" },
    tag: { x: 60, y: 575, w: 380, h: 104, rotate: -3, radius: 22, fill: ["#ffffff", "#f1f7ee"],
      border: { color: "#ffd400", width: 5 }, inner: { color: "#0d7a35", width: 3 }, shadow: true,
      nameColor: "#0a5a26", roleColor: "#c40d0d" },
  },
  {
    id: "t2", width: 1080, height: 1350,
    slot: { cx: 817, eyeY: 473, faceW: 257, fadeFrom: 785, fadeTo: 937 },
    glow: [{ color: white(0.9), blur: 10 }, { color: dark(0.4), blur: 26, dx: -14, dy: 10 }],
    symbol: { x: 812, y: 50, w: 226, h: 196, edge: "#ffd400", strip: "#04431b" },
    tag: { x: 640, y: 770, w: 400, h: 100, radius: 50, fill: ["#0d7a35", "#04431b"],
      border: { color: "#ffd400", width: 5 }, shadow: true, nameColor: "#ffffff", roleColor: "#ffd400" },
  },
  {
    id: "t3", width: 1080, height: 1350,
    slot: { cx: 809, eyeY: 508, faceW: 246, fadeFrom: 810, fadeTo: 957 },
    glow: [{ color: white(0.9), blur: 10 }, { color: dark(0.35), blur: 24, dx: -12, dy: 10 }],
    symbol: { x: 812, y: 50, w: 226, h: 196, edge: "#ffd400", strip: "#0a3d8f" },
    tag: { x: 600, y: 905, w: 420, h: 96, rotate: -2, radius: 16, fill: "#ffffff",
      leftBar: { color: "#e3141b", width: 14 }, shadow: true, nameColor: "#0a3d8f", roleColor: "#0a7a33" },
  },
  {
    id: "t4", width: 1080, height: 1350,
    slot: { cx: 297, eyeY: 483, faceW: 243, fadeFrom: 795, fadeTo: 947 },
    glow: [{ color: "#ffe58a", blur: 2 }, { color: "rgba(255,214,90,0.45)", blur: 22 }],
    symbol: { x: 60, y: 120, w: 196, h: 168, edge: "#e9c25a", strip: "#032412", ink: "#f6d77a" },
    tag: { x: 60, y: 905, w: 440, h: 92, radius: 6, fill: "rgba(3,36,18,0.85)",
      border: { color: "#e9c25a", width: 2 }, nameColor: "#f6d77a", roleColor: "#ffffff" },
  },
  {
    id: "t5", width: 1080, height: 1350,
    slot: { cx: 821, eyeY: 512, faceW: 235, fadeFrom: 805, fadeTo: 948 },
    glow: [{ color: white(0.9), blur: 10 }, { color: dark(0.4), blur: 24, dx: -12, dy: 10 }],
    symbol: { x: 812, y: 50, w: 226, h: 196, edge: "#ffd400", strip: "#c40d0d" },
    tag: { x: 610, y: 900, w: 410, h: 96, radius: [48, 8, 48, 8], fill: "#ffd400", shadow: true,
      nameColor: "#7a0000", roleColor: "#0a5a26" },
  },
  {
    id: "t6", width: 1080, height: 1080,
    slot: { cx: 540, eyeY: 330, faceW: 330, fadeFrom: 715, fadeTo: 913 },
    glow: [{ color: white(0.85), blur: 12 }, { color: dark(0.35), blur: 30, dy: 14 }],
    symbol: { x: 48, y: 48, w: 236, h: 204, edge: "#ffd400", strip: "#0d7a35" },
    tag: { x: 240, y: 790, w: 600, h: 92, radius: 46, fill: "rgba(255,255,255,0.96)", shadow: true,
      nameColor: "#0a5a26", roleColor: "#c40d0d" },
  },
];

/** Picker rows, each ordered best first: the new set on top, the first set below. */
const classicOrder = ["t1", "t4", "t2", "t5", "t3", "t6"];
export const templateRows: PosterTemplate[][] = [
  modern,
  classicOrder.map((id) => classic.find((t) => t.id === id)!),
];
export const templates: PosterTemplate[] = templateRows.flat();

/** Bump when any file in public/templates changes: browsers keep these files for 7 days (public/_headers). */
const ASSET_VERSION = 2;
export const templateAsset = (id: string, layer: "below" | "above" | "thumb") => `/templates/${id}/${layer}.webp?v=${ASSET_VERSION}`;
