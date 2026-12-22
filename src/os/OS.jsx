import { createContext, useContext, useEffect, useRef, useState } from "react";
import SITE from "../content";
import { APPS, DOCK, short } from "../apps/meta";
import { WALLS, iconHTML } from "../lib/icons";
import { store, useIsPhone } from "../lib/util";

const OSCtx = createContext(null);
export const useOS = () => useContext(OSCtx);

/** Apps that can't be uninstalled or taken out of the Dock (the system needs them). */
export const PROTECTED = new Set(["finder", "launchpad", "appstore", "settings", "trash", "about"]);
/** Apps that come from the App Store: not installed until the visitor gets them. */
export const isStoreApp = (id) => !!APPS[id]?.store;
/** Apps listed in Launchpad, in their default order. */
export const LAUNCH_DEFAULT = Object.keys(APPS).filter((k) => !["launchpad", "about"].includes(k));

/** Drop separators at the ends and double separators (left behind when apps are removed). */
function tidyDock(list) {
  const out = [];
  for (const id of list) if (id !== "|" || (out.length && out[out.length - 1] !== "|")) out.push(id);
  while (out[out.length - 1] === "|") out.pop();
  return out;
}

/** Everything System Settings can change (saved in the browser). */
export const DEFAULT_PREFS = {
  accent: "#0a84ff", reduceTransparency: false,
  dockSize: 50, magnify: true, magnifyAmount: 1.75, dockAutohide: false, dockIndicators: true, desktopIcons: true,
  clock24: false, clockSeconds: false, showDate: true, showWeekday: true, batteryPct: false, showBluetooth: false,
  wifi: true, folderColor: "blue", bluetooth: true, nightShift: false, volume: 0.6, volPrev: 0.6, showSound: true, showDisplay: true, startupChime: true, winEffect: "genie", wifiNet: "Home", lowPower: false,
};

/** The short "pop" macOS plays when you change the volume, played at the new level. */
let popCtx = null;
export function playPop(volume = 0.6) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || volume <= 0) return;
    popCtx = popCtx || new AC();
    const ctx = popCtx, now = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(880, now);
    o.frequency.exponentialRampToValueAtTime(520, now + 0.09);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.22 * volume, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    o.connect(g); g.connect(ctx.destination);
    o.start(now); o.stop(now + 0.16);
  } catch { /* audio not available */ }
}

/** A soft major-chord "chime" made with Web Audio (no sound file needed). */
export function playChime(volume = 0.6) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || volume <= 0) return;
    const ctx = new AC();
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = 0.18 * volume;
    master.connect(ctx.destination);
    [261.63, 329.63, 392.0, 523.25].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = i % 2 ? "sine" : "triangle";
      o.frequency.value = f;
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(1, now + 0.04 + i * 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      o.connect(g); g.connect(master);
      o.start(now); o.stop(now + 2.5);
    });
    setTimeout(() => ctx.close(), 2800);
  } catch { /* audio not available */ }
}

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
  const [prefs, setPrefs] = useState(() => ({ ...DEFAULT_PREFS, ...store.get("prefs", {}) }));
  const setPref = (k, v) => setPrefs((p) => { const n = { ...p, [k]: v }; store.set("prefs", n); return n; });
  const isDark = theme === "dark" || (theme === "auto" && sysDark);
  useEffect(() => {
    const b = document.body.style;
    b.setProperty("--accent", prefs.accent);
    b.setProperty("--warm", prefs.nightShift ? 0.28 : 0);
    document.body.classList.toggle("solid", prefs.reduceTransparency || prefs.lowPower);
    document.body.classList.toggle("low-power", !!prefs.lowPower);
  }, [prefs.accent, prefs.nightShift, prefs.reduceTransparency, prefs.lowPower]);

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
  // Installed apps, Dock and Launchpad order (saved). Uninstalled apps go to the Trash and can be put back.
  const [apps, setAppsState] = useState(() => {
    const saved = store.get("apps", {});
    const known = (l) => (Array.isArray(l) ? l.filter((id) => id === "|" || APPS[id]) : null);
    const order = known(saved.order) || [];
    let dock = known(saved.dock) || DOCK;
    // Docks saved before the App Store existed get it next to Launchpad (once).
    if (!saved.v && !dock.includes("appstore")) {
      const at = dock.indexOf("launchpad");
      dock = [...dock.slice(0, at + 1), "appstore", ...dock.slice(at + 1)];
    }
    return {
      v: 2,
      removed: (known(saved.removed) || []).filter((id) => !PROTECTED.has(id) && !isStoreApp(id)),
      installed: (known(saved.installed) || []).filter(isStoreApp), // App Store apps the visitor got
      dock,
      // keep a saved Launchpad order, adding any apps that are new since it was saved
      order: [...order.filter((id) => LAUNCH_DEFAULT.includes(id)), ...LAUNCH_DEFAULT.filter((id) => !order.includes(id))],
    };
  });
  const setApps = (fn) => setAppsState((a) => { const n = fn(a); store.set("apps", n); return n; });
  const appsRef = useRef(apps);
  appsRef.current = apps;
  const [alertBox, setAlert] = useState(null); // { title, text, icon, ok, okLabel, danger }
  const [installAsk, setInstallAsk] = useState(null); // true = show the Install message now (from the menu)
  const enteredRef = useRef(false);
  const [menu, setMenu] = useState(null); // { key, x, y, items } or { key: "control", x, y, cc: true }
  const [nc, setNc] = useState(false);
  const [spot, setSpot] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);
  const [notifs, setNotifs] = useState([]); // history shown in Notification Centre: { id, title, text, icon, t }
  const [unread, setUnread] = useState(0);
  const ncRef = useRef(false);
  ncRef.current = nc;
  useEffect(() => { if (nc) setUnread(0); }, [nc]);
  const [launchpad, setLaunchpad] = useState(false);

  /* ---------- derived */
  const visible = wins.filter((w) => !w.min && !w.closing);
  const active = visible.reduce((a, w) => (!a || w.z > a.z ? w : a), null);
  const activeId = active ? active.id : null;

  /* ---------- window actions */
  const bounce = (id) => setBounceEv((b) => ({ id, n: b.n + 1 }));
  const closePanels = () => { setMenu(null); setNc(false); setLaunchpad(false); };

  function open(id, arg) {
    const app = APPS[id];
    if (!app) return;
    if (appsRef.current.removed.includes(id)) {
      toast(`${app.name} isn't installed`, "Open the Trash and choose Put Back to reinstall it.", iconHTML("trash"), true);
      return;
    }
    if (app.store && !appsRef.current.installed.includes(id)) {
      toast(`${app.name} isn't installed`, "Get it from the App Store.", iconHTML("appstore"), true);
      if (id !== "appstore") openRef.current("appstore", id);
      return;
    }
    closePanels();
    if (app.action === "launchpad") { setSpot(false); setLaunchpad(true); return; }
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

  /* ---------- installing, uninstalling and arranging apps */
  const isInstalled = (id) => !!APPS[id] && !apps.removed.includes(id) && (!APPS[id].store || apps.installed.includes(id));
  const dockList = tidyDock(apps.dock.filter((id) => id === "|" || isInstalled(id)));
  const launchList = apps.order.filter(isInstalled);
  const inDock = (id) => apps.dock.includes(id);
  /** Get an app from the App Store: it shows up in Launchpad and the Dock. */
  const install = (id) => {
    if (!isStoreApp(id)) return reinstall(id);
    setApps((a) => {
      if (a.installed.includes(id)) return a;
      const firstSep = a.dock.indexOf("|");
      const dock = a.dock.includes(id) ? a.dock : tidyDock([...a.dock.slice(0, firstSep >= 0 ? firstSep : a.dock.length), id, ...a.dock.slice(firstSep >= 0 ? firstSep : a.dock.length)]);
      return { ...a, installed: [...a.installed, id], dock };
    });
  };
  const uninstall = (id) => {
    if (PROTECTED.has(id) || !APPS[id]) return;
    if (isStoreApp(id)) {
      // App Store apps are simply removed; get them again from the App Store.
      setWins((ws) => ws.filter((w) => w.id !== id));
      setApps((a) => ({ ...a, installed: a.installed.filter((x) => x !== id), dock: tidyDock(a.dock.filter((x) => x !== id)) }));
      toast(`${APPS[id].name} was uninstalled`, "You can get it again from the App Store.", iconHTML("appstore"), true);
      return;
    }
    setWins((ws) => ws.filter((w) => w.id !== id));
    setApps((a) => ({ ...a, removed: [...new Set([...a.removed, id])] }));
    toast(`${APPS[id].name} was moved to the Trash`, "Open the Trash and choose Put Back to reinstall it.", iconHTML("trash"), true);
  };
  const askUninstall = (id) => {
    if (PROTECTED.has(id) || !APPS[id]) return;
    setAlert({
      icon: iconHTML(id), title: `Delete “${APPS[id].name}”?`,
      text: isStoreApp(id) ? "The app will be uninstalled. You can get it again from the App Store." : "The app will be moved to the Trash. You can put it back from there at any time.",
      okLabel: "Delete", danger: true, ok: () => uninstall(id),
    });
  };
  const reinstall = (id) => setApps((a) => {
    if (!a.removed.includes(id)) return a;
    let dock = a.dock;
    if (DOCK.includes(id) && !dock.includes(id)) {
      // put it back next to the app it used to follow, or before the separator/Trash
      const prev = DOCK.slice(0, DOCK.indexOf(id)).reverse().find((x) => x !== "|" && dock.includes(x));
      const at = prev ? dock.indexOf(prev) + 1 : 0;
      dock = [...dock.slice(0, at), id, ...dock.slice(at)];
    }
    return { ...a, removed: a.removed.filter((x) => x !== id), dock };
  });
  const reinstallAll = () => [...apps.removed].forEach(reinstall);
  const setDockOrder = (list) => setApps((a) => {
    // the list shown in the Dock may hide uninstalled apps; keep them where they were
    const hidden = a.dock.filter((id) => id !== "|" && !list.includes(id));
    return { ...a, dock: tidyDock([...list, ...hidden.filter((id) => a.removed.includes(id))]) };
  });
  const addToDock = (id, at) => setApps((a) => {
    if (a.dock.includes(id) || !APPS[id]) return a;
    const firstSep = a.dock.indexOf("|"); // new apps join the end of the main group of apps
    const i = at ?? (firstSep >= 0 ? firstSep : a.dock.length);
    return { ...a, dock: tidyDock([...a.dock.slice(0, i), id, ...a.dock.slice(i)]) };
  });
  const removeFromDock = (id) => { if (!PROTECTED.has(id)) setApps((a) => ({ ...a, dock: tidyDock(a.dock.filter((x) => x !== id)) })); };
  const setLaunchOrder = (list) => setApps((a) => ({ ...a, order: [...list, ...a.order.filter((id) => !list.includes(id))] }));
  const resetApps = () => setApps(() => ({ v: 2, removed: [], installed: [], dock: DOCK, order: LAUNCH_DEFAULT }));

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
  // Focus (Do Not Disturb) silences notifications unless they answer something the visitor just did.
  // Forced toasts are direct feedback ("Copied"); the others are notifications and are kept in Notification Centre.
  const toast = (title, text, icon, force) => {
    if (!force) notify(title, text, icon, true);
    if (focusMode && !force) return;
    setToastMsg({ title, text, icon: icon || iconHTML("about"), n: Date.now() });
  };
  /** Adds a notification to Notification Centre (and shows a banner unless quiet or Focus is on). */
  const notify = (title, text, icon, quiet) => {
    setNotifs((l) => [{ id: Date.now() + Math.random(), title, text, icon: icon || iconHTML("about"), t: Date.now() }, ...l].slice(0, 30));
    if (!ncRef.current) setUnread((u) => u + 1);
    if (!quiet && !focusMode) setToastMsg({ title, text, icon: icon || iconHTML("about"), n: Date.now() });
  };
  const clearNotifs = () => { setNotifs([]); setUnread(0); };
  const dismissNotif = (id) => setNotifs((l) => l.filter((x) => x.id !== id));
  const copyEmail = () => {
    const done = () => toast("Copied", `${SITE.email} is on your clipboard.`, iconHTML("mail"), true);
    if (navigator.clipboard) navigator.clipboard.writeText(SITE.email).then(done, () => toast("Email", SITE.email, iconHTML("mail"), true));
    else toast("Email", SITE.email, iconHTML("mail"), true);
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
        setMenu(null); setNc(false); setLaunchpad(false);
        setSpot((s) => !s);
      } else if (e.key === "Escape") {
        setMenu(null); setNc(false); setSpot(false); setLaunchpad(false);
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
    installAsk, setInstallAsk,
    phase, setPhase, showLock, unlock, sleep, restart,
    menu, setMenu, nc, setNc, spot, setSpot, toastMsg, setToastMsg, toast, copyEmail,
    notifs, unread, notify, clearNotifs, dismissNotif,
    launchpad, setLaunchpad, prefs, setPref,
    apps, isInstalled, dockList, launchList, inDock, install, uninstall, askUninstall, reinstall, reinstallAll,
    setDockOrder, addToDock, removeFromDock, setLaunchOrder, resetApps, alertBox, setAlert,
  };
  return <OSCtx.Provider value={value}>{children}</OSCtx.Provider>;
}
