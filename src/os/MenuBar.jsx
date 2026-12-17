import { useLayoutEffect, useEffect, useRef } from "react";
import { APPS, short } from "../apps/meta";
import { SVG, Svg, WALLS, initial } from "../lib/icons";
import { shortTime, useClock } from "../lib/util";
import { useOS } from "./OS";

const MB = 28;
const LEFT = [
  ["app", null],
  ["file", "File"], ["edit", "Edit"], ["view", "View"], ["go", "Go"], ["window", "Window"], ["help", "Help"],
];

function useMenuItems() {
  const os = useOS();
  const w = os.activeId;
  const appName = w ? APPS[w].name : "Finder";
  const openWins = os.wins.filter((x) => !x.closing);
  return (key) => {
    switch (key) {
      case "brand": return [
        { label: "About This Site", act: () => os.open("about") },
        { sep: 1 },
        { label: "System Settings…", act: () => os.open("settings") },
        { label: "Spotlight Search", sc: "⌘K", act: () => os.setSpot(true) },
        { sep: 1 },
        { label: "Sleep", act: os.sleep },
        { label: "Restart…", act: os.restart },
        { sep: 1 },
        { label: "Lock Screen", sc: "⌃⌘Q", act: os.showLock },
        { label: `Email ${short}…`, act: () => os.open("mail") },
      ];
      case "app": return [
        { label: `About ${appName}`, act: () => os.open("about") },
        { sep: 1 },
        { label: "Settings…", act: () => os.open("settings") },
        { sep: 1 },
        { label: `Hide ${appName}`, disabled: !w, act: () => os.minimize(w) },
        { label: `Quit ${appName}`, disabled: !w, act: () => os.close(w) },
      ];
      case "file": return [
        { label: "New Finder Window", act: () => os.open("finder") },
        { label: "Open Resume", act: () => os.open("preview") },
        { sep: 1 },
        { label: "Close Window", disabled: !w, act: () => os.close(w) },
        { sep: 1 },
        { label: "Print Resume…", act: () => os.open("preview", "print") },
      ];
      case "edit": return [
        { label: "Undo", disabled: true }, { label: "Redo", disabled: true }, { sep: 1 },
        { label: "Copy Email Address", act: os.copyEmail },
        { label: "Select All", disabled: true },
      ];
      case "view": return [
        { label: "Dark Mode", check: os.isDark, act: os.toggleDark },
        { label: "Next Wallpaper", act: os.nextWall },
        { sep: 1 },
        { label: document.fullscreenElement ? "Exit Full Screen" : "Enter Full Screen", act: os.toggleFull },
      ];
      case "go": return [
        { label: "Experience", act: () => os.open("finder", "experience") },
        { label: "Projects", act: () => os.open("photos") },
        { label: "Documents", act: () => os.open("finder", "documents") },
        { label: "Desktop", act: () => os.open("finder", "desktop") },
        { sep: 1 },
        ...Object.entries(APPS).filter(([k]) => !["about", "trash"].includes(k)).map(([k, a]) => ({ label: a.name, act: () => os.open(k) })),
      ];
      case "window": return [
        { label: "Minimise", disabled: !w, act: () => os.minimize(w) },
        { label: "Zoom", disabled: true },
        { sep: 1 },
        { label: "Bring All to Front", disabled: !openWins.length, act: os.restoreAll },
        ...(openWins.length ? [{ sep: 1 }] : []),
        ...openWins.map((o) => ({ label: APPS[o.id].name, check: o.id === w, act: () => os.focus(o.id) })),
      ];
      case "help": return [
        { label: "Getting Started", act: () => os.open("notes", 0) },
        { label: "Keyboard Shortcuts", act: () => os.toast("Keyboard shortcuts", "⌘/Ctrl + K: Spotlight · Esc: close menus · Double-click a title bar to zoom") },
        { label: "Terminal Commands", act: () => os.open("terminal", "help") },
        { sep: 1 },
        { label: `Contact ${short}`, act: () => os.open("messages") },
      ];
      default: return [];
    }
  };
}

export default function MenuBar() {
  const os = useOS();
  const now = useClock(os.prefs.clockSeconds ? 1000 : 5000);
  const getItems = useMenuItems();
  const openKey = os.menu?.key;

  const openMenu = (key, btn) => {
    const r = btn.getBoundingClientRect();
    os.setNc(false);
    if (key === "control") os.setMenu({ key, x: r.right - 320, y: MB + 4, cc: true });
    else os.setMenu({ key, x: r.left, y: MB + 2, items: getItems(key) });
  };
  const btnProps = (key) => ({
    "data-menu": key,
    onClick: (e) => { e.stopPropagation(); openKey === key ? os.setMenu(null) : openMenu(key, e.currentTarget); },
    onMouseEnter: (e) => { if (openKey && openKey !== key && openKey !== "ctx") openMenu(key, e.currentTarget); },
  });
  const cls = (key, extra) => ["mb-item", extra, openKey === key && "open"].filter(Boolean).join(" ");
  const appOpen = os.isPhone && os.wins.some((w) => !w.min && !w.closing);
  const p = os.prefs;
  const time = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", ...(p.clockSeconds ? { second: "2-digit" } : {}), hour12: !p.clock24 });
  const clock = [p.showWeekday && now.toLocaleDateString(undefined, { weekday: "short" }), p.showDate && now.toLocaleDateString(undefined, { day: "numeric", month: "short" })]
    .filter(Boolean).join(" ") + (p.showWeekday || p.showDate ? "\u2003" : "") + time;

  return (
    <header className={"menubar" + (appOpen ? " app-open" : "")} id="menubar">
      <div className="mb-left" data-time={shortTime(now)}>
        <button className={cls("brand", "mb-logo")} aria-label="Main menu" {...btnProps("brand")}><span className="logo-dot">{initial}</span></button>
        {LEFT.map(([key, label]) => (
          <button key={key} id={key === "app" ? "mb-app" : undefined} className={cls(key, key === "app" ? "mb-bold" : "mb-hide")} {...btnProps(key)}>
            {label || (os.activeId ? APPS[os.activeId].name : "Finder")}
          </button>
        ))}
      </div>
      <div className="mb-right">
        {os.focusMode && <span className="mb-icon mb-hide" title="Focus is on"><Svg html={SVG.focus} /></span>}
        {p.showBluetooth && <span className={"mb-icon mb-hide" + (p.bluetooth ? "" : " off")} title="Bluetooth"><Svg html={SVG.bt} /></span>}
        <span className="mb-icon mb-hide mb-batt" title="Battery">{p.batteryPct && <span className="pct">100%</span>}<Svg html={SVG.battery} /></span>
        <span className={"mb-icon" + (p.wifi ? "" : " off")} title={p.wifi ? "Wi-Fi: Connected" : "Wi-Fi: Off"}><Svg html={SVG.wifi} /></span>
        <button className="mb-item mb-icon" data-menu="search" aria-label="Spotlight" onClick={(e) => { e.stopPropagation(); os.setMenu(null); os.setSpot(true); }}><Svg html={SVG.search} /></button>
        <button className={cls("control", "mb-icon")} aria-label="Control Centre" {...btnProps("control")}><Svg html={SVG.cc} /></button>
        <button className="mb-item" id="clock" aria-label="Notification Centre" onClick={(e) => { e.stopPropagation(); os.setMenu(null); os.setNc(!os.nc); }}>{os.isPhone ? "" : clock}</button>
      </div>
    </header>
  );
}

/** Drop-down menus, the desktop right-click menu and Control Centre. */
export function Menu() {
  const os = useOS();
  const ref = useRef(null);
  const m = os.menu;

  useLayoutEffect(() => {
    if (!m || !ref.current) return;
    const el = ref.current, r = el.getBoundingClientRect();
    el.style.left = Math.max(6, Math.min(m.x, innerWidth - r.width - 6)) + "px";
    el.style.top = Math.max(MB, Math.min(m.y, innerHeight - r.height - 6)) + "px";
  }, [m]);

  useEffect(() => {
    if (!m) return;
    const f = (e) => { if (!ref.current?.contains(e.target) && !e.target.closest(".menubar [data-menu]")) os.setMenu(null); };
    document.addEventListener("pointerdown", f);
    return () => document.removeEventListener("pointerdown", f);
  }, [m]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!m) return null;
  return (
    <div ref={ref} id="menu" className={"menu" + (m.cc ? " cc" : "")} style={{ left: 0, top: 0 }}>
      {m.cc ? <ControlCentre /> : m.items.map((it, i) => it.sep ? <div key={i} className="sep" /> : (
        <button key={i} className={"mi" + (it.disabled ? " disabled" : "")} onClick={() => { if (it.disabled) return; os.setMenu(null); it.act && it.act(); }}>
          <span>{it.check !== undefined && <span className="ck">{it.check ? "✓" : ""}</span>}{it.label}</span>
          {it.sc && <span className="sc">{it.sc}</span>}
        </button>
      ))}
    </div>
  );
}

function ControlCentre() {
  const os = useOS();
  const Toggle = ({ on, icon, title, sub, onClick }) => (
    <button className={"cc-toggle" + (on ? " on" : "")} onClick={onClick}>
      <span className="dot"><Svg html={icon} /></span><span><b>{title}</b><small>{sub}</small></span>
    </button>
  );
  return (
    <>
      <div className="cc-row">
        <div className="cc-tile">
          <Toggle on={os.prefs.wifi} icon={SVG.wifi} title="Wi-Fi" sub={os.prefs.wifi ? "Home" : "Off"} onClick={() => os.setPref("wifi", !os.prefs.wifi)} />
          <Toggle on={os.focusMode} icon={SVG.focus} title="Focus" sub={os.focusMode ? "On" : "Off"} onClick={() => os.setFocusMode(!os.focusMode)} />
        </div>
        <div className="cc-tile">
          <Toggle on={os.isDark} icon={SVG.moon} title="Dark Mode" sub={os.isDark ? "On" : "Off"} onClick={os.toggleDark} />
          <Toggle icon={SVG.max} title="Full Screen" sub={document.fullscreenElement ? "On" : "Off"} onClick={os.toggleFull} />
        </div>
      </div>
      <div className="cc-tile">
        <div className="cc-label">Display</div>
        <input className="cc-slider" type="range" min="40" max="100" value={Math.round(os.bright * 100)} aria-label="Brightness" onChange={(e) => os.setBright(e.target.value / 100)} />
      </div>
      <div className="cc-tile">
        <div className="cc-label">Wallpaper</div>
        <div className="cc-walls">
          {WALLS.slice(0, 6).map((w, i) => (
            <button key={i} className={i === os.wall ? "on" : ""} style={{ background: w.bg }} aria-label={w.name} onClick={() => os.setWall(i)} />
          ))}
        </div>
      </div>
    </>
  );
}
