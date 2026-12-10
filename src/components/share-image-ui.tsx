"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CircleCheck, X } from "lucide-react";
import type { ShareUi } from "@/lib/share-image";

/**
 * Toast + "long-press to save" overlay used with `src/lib/share-image.ts`.
 * Returns the `ui` callbacks and the element to render once.
 */
export function useShareUi(labels: { longPress: string; ready: string }) {
  const [toast, setToast] = useState<string | null>(null);
  const [manualUrl, setManualUrl] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []); // eslint-disable-line react-hooks/set-state-in-effect -- portal needs the DOM
  useEffect(() => () => clearTimeout(timer.current), []);

  const showToast = useCallback((msg: string, ms = 2800) => {
    clearTimeout(timer.current);
    setToast(msg);
    timer.current = setTimeout(() => setToast(null), ms);
  }, []);
  const ui = useMemo<ShareUi>(() => ({ toast: showToast, manual: setManualUrl }), [showToast]);

  const overlay = mounted ? createPortal(
    <>
      {toast && (
        <div role="status" className="fixed inset-x-4 top-16 z-[60] mx-auto w-fit max-w-md rounded-2xl bg-ink px-5 py-3 text-center font-semibold text-white shadow-lg">
          <CircleCheck className="mr-1 inline size-5 text-gold" aria-hidden /> {toast}
        </div>
      )}
      {/* In-app browsers (Facebook/Messenger) can't download — show the image to long-press. */}
      {manualUrl && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/90 p-4" role="dialog" aria-modal="true">
          <button type="button" onClick={() => setManualUrl(null)} aria-label="Close"
            className="ml-auto flex size-11 items-center justify-center rounded-full bg-white/15 text-white"><X className="size-6" /></button>
          <p className="my-3 text-center text-lg font-bold text-white">{labels.longPress}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={manualUrl} alt={labels.ready} className="mx-auto max-h-[75dvh] w-auto rounded-lg" />
        </div>
      )}
    </>,
    document.body,
  ) : null;

  return { ui, toast: showToast, overlay };
}
