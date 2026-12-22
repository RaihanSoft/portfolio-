import { useEffect, useRef } from "react";
import { useWin } from "../../os/Window";
import { STORE_ICONS } from "./icons";
import "./store.css";

/** HTML for a store app's icon (for os.toast). */
export function storeIconHTML(id) {
  const ic = STORE_ICONS[id];
  return ic ? `<div class="app-icon" style="background:${ic.bg}">${ic.svg}</div>` : "";
}

/** Is this window the active one? (true outside a window, e.g. in tests). */
export function useActiveRef() {
  const win = useWin();
  const ref = useRef(true);
  ref.current = win ? win.active : true;
  return ref;
}

const typing = (t) => t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);

/** Window-level keydown that only fires while this window is active and the user isn't typing in a field. */
export function useKeys(handler, { allowInFields = false } = {}) {
  const active = useActiveRef();
  const h = useRef(handler);
  h.current = handler;
  useEffect(() => {
    const f = (e) => {
      if (!active.current) return;
      if (!allowInFields && typing(e.target)) return;
      h.current(e);
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, [active, allowInFields]);
}

/** fetch → JSON with a timeout; no cookies or referrer. Keeps the HTTP status on errors. */
export async function getJSON(url, { ms = 12000, signal } = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  const stop = () => ctl.abort();
  signal?.addEventListener("abort", stop);
  try {
    const r = await fetch(url, { signal: ctl.signal, credentials: "omit", referrerPolicy: "no-referrer" });
    const body = await r.json().catch(() => null);
    if (!r.ok) { const e = new Error(`The server answered with an error (${r.status}).`); e.status = r.status; e.body = body; throw e; }
    return body;
  } catch (e) {
    if (e.name === "AbortError") { const a = new Error(signal?.aborted ? "aborted" : "The server took too long to answer."); a.aborted = !!signal?.aborted; throw a; }
    if (e instanceof TypeError) throw new Error("Couldn't reach the server. Check your connection.");
    throw e;
  } finally {
    clearTimeout(t);
    signal?.removeEventListener("abort", stop);
  }
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function timeAgo(t) {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  const mo = Math.round(d / 30);
  return mo < 12 ? `${mo}mo ago` : `${Math.round(mo / 12)}y ago`;
}

/** Local date ↔ "YYYY-MM-DD" key. */
export const dateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const fromKey = (k) => { const [y, m, d] = String(k).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };

/** Segmented control. */
export function Seg({ value, onChange, options, label }) {
  return (
    <div className="st-seg" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} role="radio" aria-checked={value === v} className={value === v ? "st-on" : ""} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}

/** Small inline icons (stroke = currentColor). */
const P = {
  plus: "M12 5v14M5 12h14",
  x: "M6 6l12 12M18 6L6 18",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20",
  refresh: "M20 11a8 8 0 1 0-2.3 5.6M20 4v7h-7",
  loc: "M12 3l7 18-7-4-7 4z",
  swap: "M7 4v16M3.5 7.5L7 4l3.5 3.5M17 20V4M13.5 16.5L17 20l3.5-3.5",
  trash: "M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13",
  undo: "M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",
  redo: "M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3",
  down: "M12 4v12M6.5 10.5L12 16l5.5-5.5M5 20h14",
  pen: "M4 20l1-5L16 4l4 4L9 19zM14 6l4 4",
  eraser: "M8 20h12M4.5 14.5l9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L11 18H8z",
  speaker: "M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11",
  ext: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  minus: "M5 12h14",
  check: "M5 12.5l4.5 4.5L19 7.5",
  chat: "M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z",
  up: "M12 19V6M6 11l6-6 6 6",
  flag: "M5 21V4M5 4h11l-2 4 2 4H5",
};
export function Ico({ n, size = 16, sw = 1.9 }) {
  return (
    <svg className="st-ico" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[n]} />
    </svg>
  );
}
