"use client";

// Photocards (1080×1350, 4:5 — Facebook feed size), drawn on-device on a canvas.
// Own campaign branding only: Komol's photo, his name, the site address.

import { CARD_H, CARD_W } from "./canvas-kit";
import { drawKomolCard, drawSupporterCard } from "./templates";
import type { SupporterTemplateId, TemplateId } from "./template-list";

export type CardStrings = {
  candidateName: string; role: string; union: string; voteDate: string; url: string;
  supporterLabel: string; komolLabel: string; speechLabel: string; kenoTitle: string;
  /** Name under the election symbol, e.g. "মোটরসাইকেল মার্কা" (only drawn when a symbol is set). */
  symbolCaption: string;
};
export type KomolCard = { kind: "komol"; text: string; speech: boolean; date: string; photo: string | null; template: TemplateId };
export type SupporterCard = { kind: "supporter"; text: string; name: string; meta: string; photo: string | null; template: SupporterTemplateId };
export type CardInput = KomolCard | SupporterCard;

/** Draw a photocard. `truncated` = the message didn't fit and was cut with "…". */
export async function composeCard(input: CardInput, strings: CardStrings): Promise<{ canvas: HTMLCanvasElement; truncated: boolean }> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W; canvas.height = CARD_H;
  const ctx = canvas.getContext("2d")!;
  const truncated = input.kind === "komol" ? await drawKomolCard(ctx, input, strings) : await drawSupporterCard(ctx, input, strings);
  return { canvas, truncated };
}
