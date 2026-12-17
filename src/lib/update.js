/* global __BUILD__ */
/**
 * Software Update (Settings > General).
 * - Running locally (npm run dev): asks the dev server to `git fetch`, lists new commits on
 *   GitHub and can `git pull` them; Vite then reloads the page with the new code.
 * - The live site: compares this build with the latest commit on GitHub, and "Update" clears
 *   the offline cache and reloads to get the newest deployed version.
 */
export const BUILD = typeof __BUILD__ !== "undefined" ? __BUILD__ : { sha: "", date: "", msg: "", branch: "main", repo: "" };
export const LOCAL = import.meta.env.DEV;
const H = { "x-portfolio-os": "1" };

export const shortSha = (s) => (s || "").slice(0, 7);

/** Returns { state: "current" | "available" | "error", … } */
export async function checkForUpdate() {
  if (LOCAL) {
    const r = await fetch("/__git/status", { headers: H }).then((x) => x.json()).catch(() => null);
    if (!r) return { state: "error", error: "The dev server didn't answer. Is npm run dev still running?" };
    if (!r.ok) return { state: "error", error: r.error };
    if (!r.behind) return { state: "current", head: r.head, ahead: r.ahead, dirty: r.dirty };
    return { state: "available", head: r.head, behind: r.behind, commits: r.incoming, dirty: r.dirty };
  }
  // 1. Has a newer version been deployed since this page loaded? (no GitHub limits involved)
  const live = await fetch("./version.json?t=" + Date.now(), { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (live?.sha && BUILD.sha && live.sha !== BUILD.sha) {
    return { state: "available", head: shortSha(BUILD.sha), commits: [{ sha: shortSha(live.sha), date: live.date, msg: live.msg }] };
  }
  // 2. Is there newer code on GitHub that hasn't been deployed yet? (best effort: GitHub limits anonymous requests)
  if (BUILD.repo) {
    const res = await fetch(`https://api.github.com/repos/${BUILD.repo}/commits/${encodeURIComponent(BUILD.branch)}`, { headers: { accept: "application/vnd.github+json" } }).catch(() => null);
    if (res?.ok) {
      const c = await res.json();
      if (BUILD.sha && c.sha !== BUILD.sha) {
        return { state: "pending", head: shortSha(BUILD.sha), commits: [{ sha: shortSha(c.sha), date: c.commit?.committer?.date, msg: (c.commit?.message || "").split("\n")[0] }] };
      }
    }
    if (!live && !res) return { state: "error", error: "Couldn't reach the site or GitHub. Check your connection." };
  }
  return { state: "current", head: shortSha(BUILD.sha) };
}

/** Pulls (locally) or reloads into the newest deployed version. Resolves with a result for the UI. */
export async function installUpdate() {
  if (LOCAL) {
    const r = await fetch("/__git/pull", { method: "POST", headers: H }).then((x) => x.json()).catch(() => null);
    if (!r) return { ok: false, error: "The dev server didn't answer." };
    if (!r.ok) return { ok: false, error: r.out || "git pull failed." };
    return { ok: true, changed: r.changed, needsInstall: r.needsInstall, head: r.head };
  }
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    await reg?.update();
    if (window.caches) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
  } catch { /* reload anyway */ }
  location.reload();
  return { ok: true };
}
