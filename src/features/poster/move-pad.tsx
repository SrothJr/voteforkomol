import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ZoomIn, ZoomOut } from "lucide-react";
import type { Dictionary } from "@/i18n/get-dictionary";

type PadT = Pick<Dictionary["poster"], "smaller" | "bigger" | "moveUp" | "moveDown" | "moveLeft" | "moveRight">;
const STEP = 24; // canvas pixels per tap

/** Big buttons to move and zoom the photo (poster and profile frame); arrows sit like a keypad: up over down, left and right beside it. */
export function MovePad({ t, onMove, onZoom }: { t: PadT; onMove: (dx: number, dy: number) => void; onZoom: (dir: 1 | -1) => void }) {
  const buttons = [
    { label: t.smaller, Icon: ZoomOut, on: () => onZoom(-1) },
    { label: t.moveUp, Icon: ArrowUp, on: () => onMove(0, -STEP) },
    { label: t.bigger, Icon: ZoomIn, on: () => onZoom(1) },
    { label: t.moveLeft, Icon: ArrowLeft, on: () => onMove(-STEP, 0) },
    { label: t.moveDown, Icon: ArrowDown, on: () => onMove(0, STEP) },
    { label: t.moveRight, Icon: ArrowRight, on: () => onMove(STEP, 0) },
  ];
  return (
    <div className="mt-3 grid grid-cols-3 gap-2">
      {buttons.map(({ label, Icon, on }) => (
        <button key={label} type="button" onClick={on}
          className="flex h-[56px] flex-col items-center justify-center gap-0.5 rounded-xl bg-chip text-[14px] font-semibold transition active:scale-95 active:bg-chip-hover">
          <Icon className="size-5" aria-hidden /> {label}
        </button>
      ))}
    </div>
  );
}
