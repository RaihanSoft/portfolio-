import { useEffect, useState } from "react";

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** Turns note HTML into plain text (for previews, search and the Terminal). */
export function htmlToText(html) {
  const s = String(html || "")
    .replace(/<li[^>]*>/gi, "  • ")
    .replace(/<\/(p|li|h1|h2|h3|ul)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n\s*\n\s*\n+/g, "\n\n");
  const t = document.createElement("textarea");
  t.innerHTML = s;
  return t.value.split("\n").map((l) => l.replace(/^\s{3,}•/, "  •").trimEnd()).join("\n").trim();
}

export const store = {
  get(k, d) {
    try { const v = localStorage.getItem("pos." + k); return v == null ? d : JSON.parse(v); } catch { return d; }
  },
  set(k, v) {
    try { localStorage.setItem("pos." + k, JSON.stringify(v)); } catch { /* private mode */ }
  },
};

export function useMedia(query) {
  const [match, setMatch] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query);
    const f = () => setMatch(mq.matches);
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, [query]);
  return match;
}
export const useIsPhone = () => useMedia("(max-width: 760px)");

export function useClock(ms = 5000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}
export const shortTime = (d) => d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M$/i, "");

let lastPointer = "mouse";
addEventListener("pointerdown", (e) => { lastPointer = e.pointerType; }, true);

/** Finder-style item: click selects, double-click (or a tap on touch) opens. */
export function openProps(onOpen, onSelect) {
  return {
    onClick: (e) => { e.stopPropagation(); if (lastPointer === "touch") onOpen(); else onSelect && onSelect(); },
    onDoubleClick: (e) => { e.stopPropagation(); onOpen(); },
    onKeyDown: (e) => { if (e.key === "Enter") onOpen(); },
  };
}

/**
 * Context menus should open only for a real right-click (or Ctrl+click), never for a left press.
 * Touchpads, pens and touch screens can turn a press into a "contextmenu" event; remember the
 * last press with notePress(e) on pointerdown and check with isRealRightClick() in oncontextmenu.
 */
let lastPress = { type: "mouse", button: 2, ctrl: false, t: 0 };
export const notePress = (e) => { lastPress = { type: e.pointerType, button: e.button, ctrl: e.ctrlKey, t: Date.now() }; };
export const isRealRightClick = () => {
  const p = lastPress;
  if (p.type === "touch" || p.type === "pen") return false;
  return !(p.button === 0 && !p.ctrl && Date.now() - p.t < 3000);
};
