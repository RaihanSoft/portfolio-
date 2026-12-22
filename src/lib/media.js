import { useSyncExternalStore } from "react";

/**
 * What the media apps (Videos, Spotify) are playing, so Notification Centre and the
 * side indicator can show it and control it while the app's window is minimised.
 * state: { [app]: { app, title, sub, art, playing } }
 */
let state = {};
const subs = new Set();
const controls = {};
const emit = () => subs.forEach((f) => f());

export const media = {
  /** Publish (or update) what an app is playing; pass null when it stops for good. */
  set(app, info) {
    const next = { ...state };
    if (info) next[app] = { ...state[app], ...info, app };
    else delete next[app];
    state = next;
    emit();
  },
  /** Register { toggle, next, prev } for an app. */
  controls(app, c) {
    if (c) controls[app] = c;
    else delete controls[app];
  },
  run(app, cmd) { controls[app]?.[cmd]?.(); },
  has(app, cmd) { return !!controls[app]?.[cmd]; },
};

const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const useNowPlaying = () => useSyncExternalStore(subscribe, () => state);
