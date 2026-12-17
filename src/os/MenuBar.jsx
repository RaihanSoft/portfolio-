import { useLayoutEffect, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { APPS, short } from "../apps/meta";
import { SVG, Svg, WALLS, initial } from "../lib/icons";
import { shortTime, useClock } from "../lib/util";
import { playChime, playPop, useOS } from "./OS";
import { installMode, usePWA } from "../lib/pwa";
import { arrange, tile } from "../lib/tiling";
import { BRIGHT_GLYPH, batteryGlyph, batteryStatus, useBattery, useNetwork, volumeGlyph, wifiGlyph } from "../lib/system";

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
  const canInstall = !!installMode(usePWA());
  return (key) => {
    switch (key) {
      case "brand": return [
        { label: "About This Site", act: () => os.open("about") },
        { sep: 1 },
        { label: "System Settings…", act: () => os.open("settings") },
        { label: "Spotlight Search", sc: "⌘K", act: () => os.setSpot(true) },
        ...(canInstall ? [{ label: "Install App…", act: () => os.setInstallAsk(true) }] : []),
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
        ...Object.entries(APPS).filter(([k]) => !["about", "trash"].includes(k) && os.isInstalled(k)).map(([k, a]) => ({ label: a.name, act: () => os.open(k) })),
      ];
      case "window": return [
        { label: "Minimise", disabled: !w, act: () => os.minimize(w) },
        { label: "Fill", disabled: !w, act: () => tile(w, "fill") },
        { label: "Center", disabled: !w, act: () => tile(w, "center") },
        { sep: 1 },
        { label: "Tile Left", disabled: !w, act: () => tile(w, "left") },
        { label: "Tile Right", disabled: !w, act: () => tile(w, "right") },
        { label: "Arrange Left & Right", disabled: !w || openWins.length < 2, act: () => arrange("lr", w, os.wins) },
        { label: "Arrange in Quarters", disabled: !w || openWins.length < 2, act: () => arrange("quarters", w, os.wins) },
        { label: "Return to Previous Size", disabled: !w, act: () => tile(w, "restore") },
        { sep: 1 },
        { label: "Bring All to Front", disabled: !openWins.length, act: os.restoreAll },
        ...(openWins.length ? [{ sep: 1 }] : []),
        ...openWins.map((o) => ({ label: APPS[o.id].name, check: o.id === w, act: () => os.focus(o.id) })),
      ];
      case "help": return [
        { label: "Getting Started", act: () => os.open("notes", 0) },
        { label: "Keyboard Shortcuts", act: () => os.toast("Keyboard shortcuts", "⌘/Ctrl + K: Spotlight · Esc: close menus · Double-click a title bar to fill · Ctrl+Option/Alt+arrows: tile the window · hover the green button for more layouts") },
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
    else if (["wifi", "battery", "sound", "display"].includes(key)) os.setMenu({ key, x: r.right - 290, y: MB + 4, panel: key });
    else os.setMenu({ key, x: r.left, y: MB + 2, items: getItems(key) });
  };
  const btnProps = (key) => ({
    "data-menu": key,
    onClick: (e) => { e.stopPropagation(); openKey === key ? os.setMenu(null) : openMenu(key, e.currentTarget); },
    onMouseEnter: (e) => { if (openKey && openKey !== key && openKey !== "ctx") openMenu(key, e.currentTarget); },
  });
  const hud = useWheelLevels();
  const cls = (key, extra) => ["mb-item", extra, openKey === key && "open"].filter(Boolean).join(" ");
  const appOpen = os.isPhone && os.wins.some((w) => !w.min && !w.closing);
  const p = os.prefs;
  const batt = useBattery();
  const net = useNetwork();
  const wifiTitle = !p.wifi ? "Network: Off" : net.online ? `${net.kind}: Connected` : "Not connected to the internet";
  const pct = Math.round(batt.level * 100);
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
        {p.showDisplay !== false && <button className={cls("display", "mb-icon mb-hide")} data-wheel="bright" aria-label={"Display brightness " + Math.round(os.bright * 100) + "%"} title={"Display: " + Math.round(os.bright * 100) + "% (scroll to change)"} {...btnProps("display")}><Svg html={BRIGHT_GLYPH} /></button>}
        {p.showSound !== false && <button className={cls("sound", "mb-icon mb-hide")} data-wheel="volume" aria-label={p.volume > 0 ? "Volume " + Math.round(p.volume * 100) + "%" : "Sound muted"} title={(p.volume > 0 ? "Sound: " + Math.round(p.volume * 100) + "%" : "Sound: Muted") + " (scroll to change)"} {...btnProps("sound")}><Svg html={volumeGlyph(p.volume)} /></button>}
        <button className={cls("battery", "mb-icon mb-hide mb-batt")} aria-label={batt.supported ? `Battery ${pct}%` : "Battery"} title={batt.supported ? `Battery: ${pct}%` : "Battery"} {...btnProps("battery")}>
          {p.batteryPct && batt.supported && <span className="pct">{pct}%</span>}<Svg html={batteryGlyph(batt.level, batt.charging, p.lowPower)} />
        </button>
        <button className={cls("wifi", "mb-icon" + (p.wifi && net.online ? "" : " off"))} aria-label={wifiTitle} title={wifiTitle} {...btnProps("wifi")}><Svg html={net.online ? wifiGlyph(Math.max(1, net.bars)) : SVG.wifi} /></button>
        <button className="mb-item mb-icon" data-menu="search" aria-label="Spotlight" onClick={(e) => { e.stopPropagation(); os.setMenu(null); os.setSpot(true); }}><Svg html={SVG.search} /></button>
        <button className={cls("control", "mb-icon")} aria-label="Control Centre" {...btnProps("control")}><Svg html={SVG.cc} /></button>
        {hud}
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
    <div ref={ref} id="menu" className={"menu" + (m.cc ? " cc" : "") + (m.panel ? " mp " + m.panel : "")} style={{ left: 0, top: 0 }}>
      {m.cc ? <ControlCentre /> : m.panel === "wifi" ? <WifiMenu /> : m.panel === "battery" ? <BatteryMenu /> : m.panel === "sound" ? <SoundMenu /> : m.panel === "display" ? <DisplayMenu /> : m.items.map((it, i) => it.sep ? <div key={i} className="sep" /> : it.swatches ? (
        <div key={i} className="mi-swatches" role="group" aria-label={it.label || "Colour"}>
          {it.swatches.map((w) => (
            <button key={w.key} className={"mi-sw" + (w.on ? " on" : "") + (w.none ? " none" : "")} style={{ "--c": w.color }} title={w.label} aria-label={w.label}
              onClick={() => { os.setMenu(null); w.act(); }} />
          ))}
        </div>
      ) : (
        <button key={i} className={"mi" + (it.disabled ? " disabled" : "")} onClick={() => { if (it.disabled) return; os.setMenu(null); it.act && it.act(); }}>
          <span>{it.check !== undefined && <span className="ck">{it.check ? "✓" : ""}</span>}{it.label}</span>
          {it.sc && <span className="sc">{it.sc}</span>}
        </button>
      ))}
    </div>
  );
}

const MiniSwitch = ({ on, onChange, label }) => (
  <button role="switch" aria-checked={on} aria-label={label} className={"switch" + (on ? " on" : "")} onClick={() => onChange(!on)}><span /></button>
);

/** The Wi-Fi menu: the device's real connection (status, type, speed estimate and measured latency). */
function WifiMenu() {
  const os = useOS(), p = os.prefs;
  const net = useNetwork(true);
  const up = net.online && net.reachable;
  const status = !net.online ? "Not connected" : net.latency === undefined || (net.testing && net.latency == null) ? "Checking…" : net.reachable ? "Connected" : "Connected, no internet";
  return (
    <>
      <div className="mp-head"><b>Wi-Fi</b><MiniSwitch on={p.wifi} label="Use network in the portfolio" onChange={(v) => os.setPref("wifi", v)} /></div>
      {p.wifi ? (
        <>
          <div className="mp-label">Current Connection</div>
          <div className={"mp-net on" + (up ? "" : " down")}>
            <span className="mp-ic"><Svg html={wifiGlyph(Math.max(1, net.bars))} /></span>
            <span className="mp-name">{net.online ? net.kind : "Offline"}<small>{status}</small></span>
            {net.testing ? <span className="spin" /> : net.latency != null && <span className="mp-ms">{net.latency} ms</span>}
          </div>
          <div className="mp-stats">
            <span>Signal</span><b className={"q" + net.bars}>{net.quality}</b>
            <span>Latency</span><b>{net.latency != null ? net.latency + " ms" : net.testing ? "Testing…" : "—"}</b>
            {net.downlink != null && <><span>Speed (est.)</span><b>{net.downlink >= 10 ? Math.round(net.downlink) : net.downlink} Mbps</b></>}
            {net.effectiveType && <><span>Class</span><b>{net.effectiveType.toUpperCase()}</b></>}
            {net.saveData && <><span>Data Saver</span><b>On</b></>}
          </div>
          <button className="mi" disabled={net.testing} onClick={(e) => { e.stopPropagation(); net.retest(); }}><span>{net.testing ? "Testing Connection…" : "Test Connection"}</span></button>
        </>
      ) : <div className="mp-note">Network is off for the portfolio. Search, Videos and Spotify need it.</div>}
      <div className="sep" />
      <button className="mi" onClick={() => { os.setMenu(null); os.open("settings", "wifi"); }}><span>Network Settings…</span></button>
    </>
  );
}

/**
 * Scroll over the Sound or Display icon (or their sliders) to change the level, like a Mac.
 * A small on-screen indicator shows the new level and percentage while it changes.
 */
function useWheelLevels() {
  const os = useOS();
  const live = useRef(os);
  live.current = os;
  const [hud, setHud] = useState(null); // { kind, value, on }
  useEffect(() => {
    let acc = 0, accKind = "", popT = 0, hideT = 0;
    const onWheel = (e) => {
      const el = e.target.closest?.("[data-wheel]");
      if (!el) return;
      e.preventDefault();
      const kind = el.dataset.wheel;
      if (kind !== accKind) { acc = 0; accKind = kind; }
      // Mouse wheels move ~100 per notch; trackpads send many small deltas, so add them up.
      const dy = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : -e.deltaX) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
      let steps;
      if (Math.abs(dy) >= 50) { steps = Math.sign(dy); acc = 0; } // one mouse-wheel notch = one step
      else {
        acc += dy; // trackpad: small deltas add up
        steps = Math.trunc(acc / 50);
        if (!steps) return;
        acc -= steps * 50;
      }
      const o = live.current, delta = -steps * 0.05; // scroll up = louder / brighter, 5% a step
      let value;
      if (kind === "volume") {
        value = Math.max(0, Math.min(1, Math.round(((+o.prefs.volume || 0) + delta) * 20) / 20));
        o.setPref("volume", value);
        if (value > 0) o.setPref("volPrev", value);
        clearTimeout(popT);
        popT = setTimeout(() => playPop(value), 140);
      } else {
        value = Math.max(0.4, Math.min(1, Math.round((o.bright + delta) * 20) / 20));
        o.setBright(value);
      }
      // Inside Control Centre or the Sound/Display menu the slider already shows the level, so no pop-up there.
      if (el.closest(".menu")) { setHud((h) => h && { ...h, on: false }); return; }
      setHud({ kind, value, on: true });
      clearTimeout(hideT);
      hideT = setTimeout(() => setHud((h) => h && { ...h, on: false }), 1400);
    };
    document.addEventListener("wheel", onWheel, { passive: false });
    return () => { document.removeEventListener("wheel", onWheel); clearTimeout(popT); clearTimeout(hideT); };
  }, []);
  if (!hud) return null;
  const pct = Math.round(hud.value * 100);
  const icon = hud.kind === "volume" ? volumeGlyph(hud.value) : BRIGHT_GLYPH;
  return createPortal(
    <div className={"level-hud" + (hud.on ? " on" : "")} role="status" aria-live="polite">
      <span className="lh-ic"><Svg html={icon} /></span>
      <span className="lh-bar"><span style={{ width: pct + "%" }} /></span>
      <b>{hud.kind === "volume" && pct === 0 ? "Muted" : pct + "%"}</b>
    </div>,
    document.body,
  );
}

/** A slider row like macOS: an icon (that can be a button) and the slider. */
function SliderRow({ icon, onIcon, iconLabel, value, min = 0, max = 100, label, onChange, onDone, wheel }) {
  return (
    <div className="mp-slider" data-wheel={wheel}>
      {onIcon ? <button className="mp-sl-ic" aria-label={iconLabel} onClick={onIcon}><Svg html={icon} /></button> : <span className="mp-sl-ic"><Svg html={icon} /></span>}
      <input className="cc-slider" type="range" min={min} max={max} value={value} aria-label={label}
        onChange={(e) => onChange(+e.target.value)} onPointerUp={onDone} onKeyUp={onDone} />
    </div>
  );
}

/** Volume for the whole system: the startup chime, feedback sounds and videos playing in Videos. */
export function useVolume() {
  const os = useOS(), p = os.prefs;
  const v = Math.max(0, Math.min(1, +p.volume || 0));
  const set = (x) => { os.setPref("volume", Math.round(x * 100) / 100); if (x > 0) os.setPref("volPrev", x); };
  const toggleMute = () => { const n = v > 0 ? 0 : p.volPrev || 0.5; os.setPref("volume", n); playPop(n); };
  return { v, set, toggleMute, pop: () => playPop(+os.prefs.volume) };
}

/** The Sound menu: output volume (with a little pop like macOS), mute, output device. */
function SoundMenu() {
  const os = useOS(), p = os.prefs;
  const vol = useVolume();
  return (
    <>
      <div className="mp-head"><b>Sound</b><span className="dim">{vol.v > 0 ? Math.round(vol.v * 100) + "%" : "Muted"}</span></div>
      <SliderRow icon={volumeGlyph(vol.v)} onIcon={vol.toggleMute} iconLabel={vol.v > 0 ? "Mute" : "Unmute"} label="Output volume"
        value={Math.round(vol.v * 100)} onChange={(x) => vol.set(x / 100)} onDone={() => playPop(vol.v)} wheel="volume" />
      <div className="mp-label">Output</div>
      <div className="mp-net on mp-dev"><span className="mp-ic"><Svg html={volumeGlyph(0.9)} /></span><span className="mp-name">Portfolio Speakers</span></div>
      <div className="sep" />
      <div className="mp-row"><span>Play sound on startup</span><MiniSwitch on={!!p.startupChime} label="Play sound on startup" onChange={(x) => { os.setPref("startupChime", x); if (x) playChime(vol.v); }} /></div>
      <div className="sep" />
      <button className="mi" onClick={() => { os.setMenu(null); os.open("settings", "sound"); }}><span>Sound Settings…</span></button>
    </>
  );
}

/** The Display menu: brightness, Night Shift and Dark Mode. */
function DisplayMenu() {
  const os = useOS(), p = os.prefs;
  return (
    <>
      <div className="mp-head"><b>Display</b><span className="dim">{Math.round(os.bright * 100)}%</span></div>
      <SliderRow icon={BRIGHT_GLYPH} label="Brightness" min={40} value={Math.round(os.bright * 100)} onChange={(x) => os.setBright(x / 100)} wheel="bright" />
      <div className="sep" />
      <div className="mp-row"><span>Night Shift<small>Warmer colours, easier on the eyes</small></span><MiniSwitch on={!!p.nightShift} label="Night Shift" onChange={(x) => os.setPref("nightShift", x)} /></div>
      <div className="mp-row"><span>Dark Mode</span><MiniSwitch on={os.isDark} label="Dark Mode" onChange={() => os.toggleDark()} /></div>
      <div className="sep" />
      <button className="mi" onClick={() => { os.setMenu(null); os.open("settings", "displays"); }}><span>Displays Settings…</span></button>
    </>
  );
}

/** The battery menu: live level from the device, Low Power Mode and the percentage switch. */
function BatteryMenu() {
  const os = useOS(), p = os.prefs;
  const b = useBattery();
  const pct = Math.round(b.level * 100);
  return (
    <>
      <div className="mp-head"><b>Battery</b>{b.supported && <span className="dim">{pct}%</span>}</div>
      {b.supported && (
        <>
          <div className="mp-batt"><span className={b.charging ? "chg" : p.lowPower ? "lp" : pct <= 20 ? "low" : ""} style={{ width: pct + "%" }} /></div>
          <div className="mp-note">Power Source: {b.charging ? "Power Adapter" : "Battery"}</div>
        </>
      )}
      <div className="mp-note">{batteryStatus(b)}</div>
      <div className="sep" />
      <div className="mp-row"><span>Low Power Mode<small>Turns off heavy effects to save energy</small></span><MiniSwitch on={!!p.lowPower} label="Low Power Mode" onChange={(v) => os.setPref("lowPower", v)} /></div>
      <div className="mp-row"><span>Show Percentage</span><MiniSwitch on={!!p.batteryPct} label="Show battery percentage" onChange={(v) => os.setPref("batteryPct", v)} /></div>
      <div className="sep" />
      <button className="mi" onClick={() => { os.setMenu(null); os.open("settings", "battery"); }}><span>Battery Settings…</span></button>
    </>
  );
}

function ControlCentre() {
  const os = useOS();
  const net = useNetwork();
  const Toggle = ({ on, icon, title, sub, onClick }) => (
    <button className={"cc-toggle" + (on ? " on" : "")} onClick={onClick}>
      <span className="dot"><Svg html={icon} /></span><span><b>{title}</b><small>{sub}</small></span>
    </button>
  );
  return (
    <>
      <div className="cc-row">
        <div className="cc-tile">
          <Toggle on={os.prefs.wifi && net.online} icon={SVG.wifi} title="Wi-Fi" sub={!os.prefs.wifi ? "Off" : net.online ? (net.kind === "Internet" ? "Connected" : net.kind) : "No connection"} onClick={() => os.setPref("wifi", !os.prefs.wifi)} />
          <Toggle on={os.focusMode} icon={SVG.focus} title="Focus" sub={os.focusMode ? "On" : "Off"} onClick={() => os.setFocusMode(!os.focusMode)} />
        </div>
        <div className="cc-tile">
          <Toggle on={os.isDark} icon={SVG.moon} title="Dark Mode" sub={os.isDark ? "On" : "Off"} onClick={os.toggleDark} />
          <Toggle on={!!document.fullscreenElement} icon={SVG.max} title="Full Screen" sub={document.fullscreenElement ? "On" : "Off"} onClick={os.toggleFull} />
        </div>
      </div>
      <div className="cc-tile">
        <div className="cc-label">Display<span className="cc-pct">{Math.round(os.bright * 100)}%</span></div>
        <input className="cc-slider" data-wheel="bright" type="range" min="40" max="100" value={Math.round(os.bright * 100)} aria-label="Brightness" onChange={(e) => os.setBright(e.target.value / 100)} />
      </div>
      <div className="cc-tile">
        <div className="cc-label">Sound<span className="cc-pct">{(+os.prefs.volume || 0) > 0 ? Math.round(os.prefs.volume * 100) + "%" : "Muted"}</span></div>
        <input className="cc-slider" data-wheel="volume" type="range" min="0" max="100" value={Math.round((+os.prefs.volume || 0) * 100)} aria-label="Volume"
          onChange={(e) => { const x = e.target.value / 100; os.setPref("volume", x); if (x > 0) os.setPref("volPrev", x); }} onPointerUp={() => playPop(+os.prefs.volume)} />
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
