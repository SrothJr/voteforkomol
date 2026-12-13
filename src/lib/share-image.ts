"use client";

// Save / share a generated image (poster, photocard). Shared by the poster maker and the photocards.
// UI side effects (toast, long-press overlay) go through `ShareUi` so callers keep their own look.

export type ShareTarget = "facebook" | "whatsapp" | "messenger" | "more";
export type ShareUi = {
  toast: (msg: string, ms?: number) => void;
  /** In-app browsers can't download: show the image so the user can long-press → save. */
  manual: (url: string) => void;
};
export type ShareImageLabels = {
  facebook: string; whatsapp: string; messenger: string;
  pickApp: string; captionCopied: string; savedThenPost: string; linkCopied: string;
};

/** Facebook / Instagram / Messenger / LINE in-app browsers. */
export const inAppBrowser = () => /FBAN|FBAV|FB_IAB|FBIOS|Instagram|Messenger|Line\//i.test(navigator.userAgent);

export function canvasToBlob(canvas: HTMLCanvasElement, type = "image/jpeg", quality = 0.92) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), type, quality));
}

/** "poster-with-komol-1.jpg", "-2", … — a per-device counter so files are easy to find in the gallery. */
export function nextFileName(prefix: string, counterKey: string, ext = "jpg") {
  let n = 1;
  try { n = Number(localStorage.getItem(counterKey) ?? 0) + 1; localStorage.setItem(counterKey, String(n)); } catch { /* private mode */ }
  return `${prefix}-${n}.${ext}`;
}

/** Download the image; in in-app browsers show it for long-press instead. Returns false when the user must save by hand. */
export function saveBlob(blob: Blob, fileName: string, ui: ShareUi) {
  const url = URL.createObjectURL(blob);
  if (inAppBrowser()) { ui.manual(url); return false; }
  const a = document.createElement("a");
  a.href = url; a.download = fileName;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

/** Best-effort clipboard write (must run inside the tap gesture, before any long await). */
export function copyText(text: string) {
  try { return navigator.clipboard?.writeText(text).then(() => true, () => false) ?? Promise.resolve(false); }
  catch { return Promise.resolve(false); }
}

/**
 * Share an image to an app.
 * - Phones: the system share sheet hands the image itself to Facebook / WhatsApp / Messenger.
 * - Elsewhere (computer, in-app browser): save the image, then open the app with the site link.
 * Facebook drops any text shared with an image, so `text` is copied to the clipboard for Facebook —
 * or for every app when `copiedNote` is given (e.g. a long message that didn't fit on the card).
 */
export async function shareImage(o: {
  app: ShareTarget; blob: Blob | Promise<Blob>; fileName: string;
  /** caption/full text incl. link; "" = none */ text: string;
  /** used when there is no text but a link must be sent (WhatsApp, copy) */ fallbackText: string;
  link: string; labels: ShareImageLabels; ui: ShareUi; copiedNote?: string;
  /** "More" on devices that can't share files: also save the image and show this message (default: copy the text only) */ savedAndCopied?: string;
}) {
  const { app, text, labels, ui } = o;
  const label = app === "more" ? "" : labels[app];
  const copied = !!text && (app === "facebook" || !!o.copiedNote);
  if (copied) {
    void copyText(text);
    ui.toast((o.copiedNote ?? labels.captionCopied).replace("{app}", label), 7000);
  }

  const blob = await o.blob;
  const file = new File([blob], o.fileName, { type: blob.type || "image/jpeg" });

  if (navigator.canShare?.({ files: [file] })) {
    if (label && !copied) ui.toast(labels.pickApp.replace("{app}", label), 4000);
    try { await navigator.share(app === "facebook" || !text ? { files: [file] } : { files: [file], text }); } catch { /* cancelled */ }
    return;
  }

  const linkText = text || o.fallbackText;
  if (app === "more") {
    if (o.savedAndCopied) {
      const didCopy = await copyText(linkText);
      if (saveBlob(blob, o.fileName, ui) && didCopy && !copied) ui.toast(o.savedAndCopied, 4500);
      return;
    }
    if (await copyText(linkText)) { if (!copied) ui.toast(labels.linkCopied); }
    else saveBlob(blob, o.fileName, ui);
    return;
  }
  const saved = saveBlob(blob, o.fileName, ui);
  if (saved && !copied) ui.toast(labels.savedThenPost.replace("{app}", label), 4500);
  const link = encodeURIComponent(o.link);
  const target = app === "facebook" ? `https://www.facebook.com/sharer/sharer.php?u=${link}`
    : app === "whatsapp" ? `https://wa.me/?text=${encodeURIComponent(linkText)}`
    : `fb-messenger://share/?link=${link}`;
  if (saved) window.open(target, "_blank", "noopener");
}
