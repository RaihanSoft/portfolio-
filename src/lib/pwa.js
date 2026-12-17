import { useSyncExternalStore } from "react";

/*
 * Installing the site as an app (PWA).
 * - Chrome, Edge, Samsung Internet… fire `beforeinstallprompt`: we keep it and show our own
 *   "Install" message; pressing Install opens the browser's real install dialog.
 * - Safari (iPhone, iPad, Mac) has no such event, so we explain the Share → Add to Home Screen /
 *   File → Add to Dock steps instead.
 * - Nothing is shown when the site is already running as an installed app.
 */

let deferred = null; // the saved beforeinstallprompt event
let state = { canPrompt: false, installed: false };
const subs = new Set();
const set = (patch) => { state = { ...state, ...patch }; subs.forEach((f) => f()); };

const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
export const isIOS = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && typeof navigator !== "undefined" && navigator.maxTouchPoints > 1);
export const isSafari = /^((?!chrome|chromium|crios|fxios|edg|opr|android).)*safari/i.test(ua);
export const isStandalone = () =>
  typeof window !== "undefined" && (matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: minimal-ui)").matches || navigator.standalone === true);

if (typeof window !== "undefined") {
  state = { ...state, installed: isStandalone() };
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // stop the browser's mini-bar; we show our own message
    deferred = e;
    set({ canPrompt: true });
  });
  addEventListener("appinstalled", () => { deferred = null; set({ canPrompt: false, installed: true }); });

  // The service worker is only used in the built site; in development it would cache stale files.
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {});
    });
  }
}

export function usePWA() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);
}

/** How this browser installs the site: "prompt" (one click), "ios", "mac-safari" or null (can't / already installed). */
export function installMode(s = state) {
  if (s.installed) return null;
  if (s.canPrompt) return "prompt";
  if (isIOS && isSafari) return "ios";
  if (isSafari) return "mac-safari";
  return null;
}

/** Opens the browser's install dialog. Resolves to "accepted", "dismissed" or "unavailable". */
export async function promptInstall() {
  if (!deferred) return "unavailable";
  const e = deferred;
  deferred = null;
  set({ canPrompt: false });
  e.prompt();
  const { outcome } = await e.userChoice;
  if (outcome === "accepted") set({ installed: true });
  return outcome;
}
