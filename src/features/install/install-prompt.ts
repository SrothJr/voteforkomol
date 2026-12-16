/** Chrome/Edge/Samsung hand the page this event when the site can be installed; calling prompt() opens the system dialog. */
export type InstallEvent = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
declare global { interface Window { __installEvent?: InstallEvent | null } }

/** Inline script for <head>: the event can fire before React has loaded, so keep it on window until the button needs it. */
export const captureInstallEvent =
  "addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__installEvent=e});" +
  "addEventListener('appinstalled',function(){window.__installEvent=null;" +
  // anonymous install counter (same as track("app_install"), inline because this runs before React)
  "try{navigator.sendBeacon('/api/stats',new Blob(['{\"event\":\"app_install\"}'],{type:'application/json'}))}catch(_){}});";

/** Wait a moment for the event (it may come late on slow phones). Short, because prompt() needs a recent tap. */
export async function getInstallEvent(maxMs: number): Promise<InstallEvent | null> {
  for (let waited = 0; !window.__installEvent && waited < maxMs; waited += 100) await new Promise((done) => setTimeout(done, 100));
  return window.__installEvent ?? null;
}

/** How to install when the browser gives no install dialog. */
export type InstallGuide = "ios" | "iosInApp" | "android" | "androidInApp" | "desktop";

export function installGuide(inApp: boolean): InstallGuide {
  const ua = navigator.userAgent;
  // iPads call themselves Macs; only they have a touch screen.
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return inApp ? "iosInApp" : "ios";
  if (/Android/i.test(ua)) return inApp || /; wv\)/.test(ua) ? "androidInApp" : "android";
  return "desktop";
}
