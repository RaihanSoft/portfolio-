import { createContext, useContext, useEffect, useRef, useState } from "react";
import SITE from "../content";
import { APPS, short } from "../apps/meta";
import { WALLS, iconHTML } from "../lib/icons";
import { store, useIsPhone } from "../lib/util";

const OSCtx = createContext(null);
export const useOS = () => useContext(OSCtx);

const initialPhase = () => {
  try { return sessionStorage.getItem("pos.booted") === "1" ? "lock" : "boot"; } catch { return "boot"; }
};

/**
 * Holds everything the "computer" knows: open windows, appearance, menus,
 * and whether we're booting, locked, asleep or on the desktop.
 */
export function OSProvider({ children }) {
  const isPhone = useIsPhone();
  const phoneRef = useRef(isPhone);
  phoneRef.current = isPhone;

  /* ---------- windows: { key, id, z, min, closing, arg, nonce, cascade } */
  const [wins, setWins] = useState([]);
  const winsRef = useRef(wins);
  winsRef.current = wins;
  const zRef = useRef(20);
  const cascadeRef = useRef(0);
  const [bounceEv, setBounceEv] = useState({ id: null, n: 0 });

  /* ---------- appearance */
  const [theme, setThemeState] = useState(() => store.get("theme", "auto"));
  const [sysDark, setSysDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  const [wall, setWallState] = useState(() => Math.min(store.get("wall", 0), WALLS.length - 1));
  const [bright, setBrightState] = useState(() => store.get("bright", 1));
  const [focusMode, setFocusModeState] = useState(() => store.get("focus", false));
  const isDark = theme === "dark" || (theme === "auto" && sysDark);

  useEffect(() => { document.body.classList.toggle("dark", isDark); }, [isDark]);
  useEffect(() => { document.body.style.setProperty("--bright", bright); }, [bright]);
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const f = () => setSysDark(mq.matches);
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);
  useEffect(() => { document.title = `${SITE.name || short} · ${SITE.title || "Portfolio"}`; }, []);

  /* ---------- overlays & panels */
  const [phase, setPhase] = useState(initialPhase); // boot | lock | sleep | desk
  const enteredRef = useRef(false);
  const [menu, setMenu] = useState(null); // { key, x, y, items } or { key: "control", x, y, cc: true }
  const [nc, setNc] = useState(false);
  const [spot, setSpot] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  /* ---------- derived */
  const visible = wins.filter((w) => !w.min && !w.closing);
  const active = visible.reduce((a, w) => (!a || w.z > a.z ? w : a), null);
  const activeId = active ? active.id : null;

  /* ---------- window actions */
  const bounce = (id) => setBounceEv((b) => ({ id, n: b.n + 1 }));
  const closePanels = () => { setMenu(null); setNc(false); };

  function open(id, arg) {
    const app = APPS[id];
    if (!app) return;
    closePanels();
    if (app.action) { app.action(arg); bounce(id); return; }
    const z = ++zRef.current;
    const hasArg = arg !== undefined && arg !== null;
    const existing = winsRef.current.find((w) => w.id === id && !w.closing);
    if (existing) {
      setWins((ws) => ws.map((w) => (w.key === existing.key ? { ...w, min: false, z, ...(hasArg ? { arg, nonce: w.nonce + 1 } : {}) } : w)));
    } else {
      bounce(id);
      const win = { key: id + "-" + Date.now(), id, z, min: false, closing: false, arg, nonce: 1, cascade: cascadeRef.current++ };
      setWins((ws) => [...ws.filter((w) => w.id !== id), win]);
    }
  }
  const focus = (id) => {
    const top = winsRef.current.reduce((m, w) => Math.max(m, w.z), 0);
    const w = winsRef.current.find((x) => x.id === id && !x.closing);
    if (!w || (w.z === top && !w.min)) return;
    const z = ++zRef.current;
    setWins((ws) => ws.map((x) => (x.key === w.key ? { ...x, z, min: false } : x)));
  };
  const close = (id) => setWins((ws) => ws.map((w) => (w.id === id ? { ...w, closing: true } : w)));
  const remove = (key) => setWins((ws) => ws.filter((w) => w.key !== key));
  const minimize = (id) => {
    if (phoneRef.current) return close(id);
    setWins((ws) => ws.map((w) => (w.id === id ? { ...w, min: true } : w)));
  };
  const restore = (id) => focus(id);
  const restoreAll = () => {
    setWins((ws) => ws.map((w) => ({ ...w, min: false, z: ++zRef.current })));
  };

  /* ---------- appearance actions */
  const setTheme = (t) => { store.set("theme", t); setThemeState(t); };
  const toggleDark = () => setTheme(isDark ? "light" : "dark");
  const setWall = (i) => { const n = (i + WALLS.length) % WALLS.length; store.set("wall", n); setWallState(n); };
  const nextWall = () => setWall(wall + 1);
  const setBright = (v) => { store.set("bright", v); setBrightState(v); };
  const setFocusMode = (v) => { store.set("focus", v); setFocusModeState(v); };
  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };

  /* ---------- feedback */
  const toast = (title, text, icon) => setToastMsg({ title, text, icon: icon || iconHTML("about"), n: Date.now() });
  const copyEmail = () => {
    const done = () => toast("Copied", `${SITE.email} is on your clipboard.`, iconHTML("mail"));
    if (navigator.clipboard) navigator.clipboard.writeText(SITE.email).then(done, () => toast("Email", SITE.email, iconHTML("mail")));
    else toast("Email", SITE.email, iconHTML("mail"));
  };

  /* ---------- power */
  const showLock = () => { closePanels(); setSpot(false); setPhase("lock"); };
  const unlock = () => {
    setPhase("desk");
    if (!enteredRef.current) {
      enteredRef.current = true;
      setTimeout(() => {
        if (!phoneRef.current) openRef.current("notes", 0);
        toast(`Welcome to ${short}'s Mac 👋`, phoneRef.current ? "Tap an app to explore." : "Double-click icons to open them, or press ⌘/Ctrl + K to search.");
      }, 350);
    }
  };
  const sleep = () => { closePanels(); setPhase("sleep"); };
  const restart = () => {
    closePanels();
    setWins((ws) => ws.map((w) => ({ ...w, closing: true })));
    enteredRef.current = false;
    setTimeout(() => setPhase("boot"), 250);
  };

  const openRef = useRef(open);
  openRef.current = open;

  /* ---------- global keys and [data-open] links (used inside note HTML) */
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMenu(null); setNc(false);
        setSpot((s) => !s);
      } else if (e.key === "Escape") {
        setMenu(null); setNc(false); setSpot(false);
      }
    };
    const onClick = (e) => {
      const a = e.target.closest("[data-open]");
      if (!a) return;
      e.preventDefault();
      const arg = a.dataset.arg;
      openRef.current(a.dataset.open, arg === undefined ? undefined : /^\d+$/.test(arg) ? +arg : arg);
    };
    addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => { removeEventListener("keydown", onKey); document.removeEventListener("click", onClick); };
  }, []);

  const value = {
    isPhone, wins, activeId, bounceEv,
    open, focus, close, remove, minimize, restore, restoreAll,
    theme, setTheme, isDark, toggleDark, wall, setWall, nextWall, bright, setBright, focusMode, setFocusMode, toggleFull,
    phase, setPhase, showLock, unlock, sleep, restart,
    menu, setMenu, nc, setNc, spot, setSpot, toastMsg, setToastMsg, toast, copyEmail,
  };
  return <OSCtx.Provider value={value}>{children}</OSCtx.Provider>;
}
