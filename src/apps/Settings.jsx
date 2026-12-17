import { useEffect, useState } from "react";
import SITE from "../content";
import { experience, notes, projects, short } from "./meta";
import { ITEM_COLORS, SVG, Svg, WALLS, avatarStyle, avatarText, folderIcon } from "../lib/icons";
import { useClock, useIsPhone } from "../lib/util";
import { playChime, useOS } from "../os/OS";
import { WidgetsPane } from "../os/Widgets";
import { batteryGlyph, batteryStatus, useBattery, useNetwork, wifiGlyph } from "../lib/system";
import { useBack } from "../os/Window";
import { BUILD, LOCAL, checkForUpdate, installUpdate, shortSha } from "../lib/update";

const G = {
  gear: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="5.6" fill="none" stroke="currentColor" stroke-width="3.2" stroke-dasharray="2.3 1.9"/><circle cx="10" cy="10" r="2.3" fill="currentColor"/></svg>',
  appearance: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M10 3a7 7 0 0 1 0 14z" fill="currentColor"/></svg>',
  dock: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2.5" y="3.5" width="15" height="13" rx="2"/><path d="M5.5 13.2h9" stroke-linecap="round" stroke-width="2.2"/></svg>',
  menubar: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2.5" y="3.5" width="15" height="13" rx="2"/><path d="M2.5 7.2h15"/></svg>',
  sound: '<svg viewBox="0 0 20 20"><path d="M3 8h3l4-3.5v11L6 12H3z" fill="currentColor"/><path d="M13 7a4 4 0 0 1 0 6M15.2 4.8a7 7 0 0 1 0 10.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
};

const SECS = [
  { id: "wifi", label: "Wi-Fi", ic: SVG.wifi, bg: "#0a84ff" },
  { id: "bluetooth", label: "Bluetooth", ic: SVG.bt, bg: "#0a84ff" },
  { id: "focus", label: "Focus", ic: SVG.moon, bg: "#5e5ce6", gap: true },
  { id: "general", label: "General", ic: G.gear, bg: "#8e8e93", gap: true },
  { id: "appearance", label: "Appearance", ic: G.appearance, bg: "#1c1c1e" },
  { id: "wallpaper", label: "Wallpaper", ic: SVG.photo, bg: "#32ade6" },
  { id: "dock", label: "Desktop & Dock", ic: G.dock, bg: "#1c1c1e" },
  { id: "widgets", label: "Widgets", ic: '<svg viewBox="0 0 20 20" fill="currentColor"><rect x="3" y="3" width="6" height="6" rx="1.6"/><rect x="11" y="3" width="6" height="6" rx="1.6"/><rect x="3" y="11" width="14" height="6" rx="1.6"/></svg>', bg: "#5e5ce6" },
  { id: "menubar", label: "Menu Bar", ic: G.menubar, bg: "#0a84ff" },
  { id: "displays", label: "Displays", ic: SVG.desk, bg: "#0a84ff", gap: true },
  { id: "sound", label: "Sound", ic: G.sound, bg: "#ff375f" },
  { id: "battery", label: "Battery", ic: batteryGlyph(0.8), bg: "#34c759" },
];
const ACCENTS = [
  ["Blue", "#0a84ff"], ["Purple", "#bf5af2"], ["Pink", "#ff375f"], ["Red", "#ff453a"],
  ["Orange", "#ff9f0a"], ["Yellow", "#ffcc00"], ["Green", "#30d158"], ["Graphite", "#8e8e93"],
];
const LOOKS = [
  ["light", "Light", "linear-gradient(135deg,#f5f5f7 50%,#d1d1d6 50%)"],
  ["dark", "Dark", "linear-gradient(135deg,#3a3a3c 50%,#1c1c1e 50%)"],
  ["auto", "Auto", "linear-gradient(135deg,#f5f5f7 50%,#1c1c1e 50%)"],
];

/* ---------- building blocks */
const SecIcon = ({ s, big }) => (
  <span className={"set-ic" + (big ? " big" : "")} style={{ background: s.bg }}><Svg html={s.ic} /></span>
);
export const Switch = ({ on, onChange, label }) => (
  <button role="switch" aria-checked={!!on} aria-label={label} className={"switch" + (on ? " on" : "")} onClick={() => onChange(!on)}><span /></button>
);
const Row = ({ label, sub, children }) => (
  <div className="set-row"><span className="set-l">{label}{sub && <small>{sub}</small>}</span><span className="set-r">{children}</span></div>
);
const Group = ({ title, children }) => (
  <>{title && <h4 className="set-h">{title}</h4>}<div className="set-group">{children}</div></>
);
const Hero = ({ s, title, text, children }) => (
  <div className="set-hero"><SecIcon s={s} big /><div><b>{title}</b><p>{text}</p></div>{children}</div>
);

function reset() {
  try { Object.keys(localStorage).filter((k) => k.startsWith("pos.")).forEach((k) => localStorage.removeItem(k)); sessionStorage.clear(); } catch { /* ignore */ }
  location.reload();
}

/* ---------- panes */
function WifiPane({ s }) {
  const os = useOS(), p = os.prefs;
  const net = useNetwork(true);
  const status = !net.online ? "Not connected" : net.latency === undefined ? "Checking…" : net.reachable ? "Connected" : "Connected, but the internet can't be reached";
  return (
    <>
      <Hero s={s} title="Wi-Fi" text="Your device's real connection. Videos, Spotify and web search need it. Turning this off takes only the portfolio offline.">
        <Switch on={p.wifi} label="Use network in the portfolio" onChange={(v) => os.setPref("wifi", v)} />
      </Hero>
      {p.wifi ? (
        <>
          <Group>
            <Row label={<span className="net">{net.reachable && <span className="net-ok">✓</span>}{net.online ? net.kind : "Offline"}</span>} sub={status}>
              <span className="net-glyphs"><Svg html={wifiGlyph(Math.max(1, net.bars))} /></span>
            </Row>
          </Group>
          <Group title="Details">
            <Row label="Signal quality">{net.quality}</Row>
            <Row label="Latency" sub="Measured now, and again every 15 seconds">{net.testing && net.latency == null ? <span className="spin" /> : net.latency != null ? net.latency + " ms" : "—"}</Row>
            {net.downlink != null && <Row label="Download speed" sub="Your browser's estimate">{net.downlink} Mbps</Row>}
            {net.rtt != null && <Row label="Round trip" sub="Your browser's estimate">{net.rtt} ms</Row>}
            {net.effectiveType && <Row label="Connection class">{net.effectiveType.toUpperCase()}</Row>}
            {net.detailed && <Row label="Data Saver">{net.saveData ? "On" : "Off"}</Row>}
            <Row label="Test connection" sub="Pings the internet three times">
              <button className="btn ghost small" disabled={net.testing} onClick={net.retest}>{net.testing ? "Testing…" : "Test Now"}</button>
            </Row>
          </Group>
          <div className="set-note">Browsers don't share the names of Wi-Fi networks, so the network name and nearby networks can't be shown.</div>
        </>
      ) : <div className="set-empty">Network is off for the portfolio.</div>}
    </>
  );
}

function BluetoothPane({ s }) {
  const os = useOS(), p = os.prefs;
  const devices = [["Magic Keyboard", "Connected"], ["Magic Mouse", "Connected"], ["AirPods Pro", "Not Connected"]];
  return (
    <>
      <Hero s={s} title="Bluetooth" text="Connect keyboards, mice, headphones and other wireless accessories.">
        <Switch on={p.bluetooth} label="Bluetooth" onChange={(v) => os.setPref("bluetooth", v)} />
      </Hero>
      {p.bluetooth ? (
        <Group title="My Devices">
          {devices.map(([n, st]) => <Row key={n} label={n}><span className="dim">{st}</span></Row>)}
        </Group>
      ) : <div className="set-empty">Bluetooth is turned off.</div>}
      <Group><Row label="Show Bluetooth in menu bar"><Switch on={p.showBluetooth} onChange={(v) => os.setPref("showBluetooth", v)} /></Row></Group>
    </>
  );
}

function FocusPane({ s }) {
  const os = useOS();
  return (
    <>
      <Hero s={s} title="Focus" text="Focus lets you stay in the moment. Notifications are silenced while Do Not Disturb is on." />
      <Group>
        <Row label="Do Not Disturb" sub={os.focusMode ? "On — notifications are silenced" : "Off"}><Switch on={os.focusMode} onChange={os.setFocusMode} /></Row>
      </Group>
    </>
  );
}

/** Checks GitHub for newer code; locally it can git pull, on the live site it reloads into the newest build. */
function SoftwareUpdate() {
  const os = useOS();
  const [st, setSt] = useState({ state: "idle" }); // idle | checking | current | available | installing | installed | error
  const [checkedAt, setCheckedAt] = useState(null);
  const check = async () => {
    setSt({ state: "checking" });
    const r = await checkForUpdate().catch((e) => ({ state: "error", error: e.message }));
    setSt(r);
    setCheckedAt(new Date());
  };
  const install = () => {
    const go = async () => {
      setSt((x) => ({ ...x, state: "installing" }));
      const r = await installUpdate();
      if (!r.ok) { setSt({ state: "error", error: r.error, during: "install" }); return; }
      setSt({ state: "installed", ...r });
      os.toast("Update installed", LOCAL ? "Pulled the latest code from GitHub. Reloading…" : "Reloading with the newest version…", null, true);
      if (LOCAL && !r.needsInstall) setTimeout(() => location.reload(), 1600);
    };
    if (LOCAL && st.dirty) {
      os.setAlert({ title: "You have uncommitted changes", text: "Git will only update files you haven't changed. If an incoming change touches one of your edited files, the update stops and nothing is lost.", okLabel: "Update Anyway", ok: go });
    } else go();
  };
  const when = (iso) => { if (!iso) return ""; const d = new Date(iso); return d.toLocaleDateString(undefined, { day: "numeric", month: "short" }) + ", " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); };
  const busy = st.state === "checking" || st.state === "installing";
  const source = BUILD.repo ? "github.com/" + BUILD.repo : "GitHub";

  let label = "Portfolio OS 2.0", sub = checkedAt ? "Last checked " + checkedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : (LOCAL ? "Pulls new code from " : "Checks ") + source;
  if (st.state === "checking") sub = "Checking " + source + "…";
  if (st.state === "current") { label = "Your portfolio is up to date"; sub = "Version " + (st.head || shortSha(BUILD.sha)) + (st.ahead ? " · " + st.ahead + " local commit" + (st.ahead > 1 ? "s" : "") + " not pushed yet" : ""); }
  if (st.state === "available") { label = LOCAL ? (st.behind + " new update" + (st.behind > 1 ? "s" : "") + " on GitHub") : "A newer version is available"; sub = "You have " + st.head + " · reload to get the new one"; }
  if (st.state === "pending") { label = "Newer code is on GitHub"; sub = "It goes live once your host finishes deploying it. You have " + st.head; }
  if (st.state === "installing") { label = LOCAL ? "Pulling from GitHub…" : "Updating…"; sub = "Don't close the page"; }
  if (st.state === "installed") { label = "Update installed"; sub = st.needsInstall ? "Dependencies changed: run npm install, then restart npm run dev" : "Now on " + (st.head || "the latest version") + " · reloading…"; }
  if (st.state === "error") { label = st.during === "install" ? "The update couldn't be installed" : "Couldn't check for updates"; sub = st.error; }

  return (
    <Group title="Software Update">
      <Row label={label} sub={sub}>
        {st.state === "available"
          ? <button className="btn" disabled={busy} onClick={install}>{LOCAL ? "Update Now" : "Reload to Update"}</button>
          : <button className="btn ghost" disabled={busy || st.state === "installed"} onClick={check}>{busy ? <span className="spin" /> : "Check Now"}</button>}
      </Row>
      {(st.state === "available" || st.state === "pending") && st.commits?.length > 0 && (
        <div className="upd-list">
          {st.commits.map((c) => (
            <div key={c.sha} className="upd-c"><b>{c.msg}</b><small><code>{c.sha}</code> · {when(c.date)}</small></div>
          ))}
          {st.state === "pending" && <p className="upd-note">Your host (Vercel, Netlify, GitHub Pages…) builds this commit from GitHub. Check again in a minute, then reload to update.</p>}
        </div>
      )}
      {st.state === "installed" && st.changed?.length > 0 && <div className="upd-list"><p className="upd-note">{st.changed.length} file{st.changed.length > 1 ? "s" : ""} updated: {st.changed.slice(0, 6).join(", ")}{st.changed.length > 6 ? "…" : ""}</p></div>}
    </Group>
  );
}

function GeneralPane({ s }) {
  const os = useOS();
  const now = useClock(1000);
  const parts = [["Projects", projects.length * 9, "#0a84ff"], ["Notes", notes.length * 4, "#ffcc00"], ["Experience", experience.length * 6, "#30d158"], ["System", 20, "#8e8e93"]];
  const total = parts.reduce((a, x) => a + x[1], 0) + 40;
  return (
    <>
      <Hero s={s} title="General" text="Manage your overall setup and preferences, such as software updates and language." />
      <Group title="About">
        <Row label="Name"><span className="dim selectable">{SITE.name}</span></Row>
        <Row label="Software"><span className="dim">Portfolio OS 2.0{BUILD.sha ? " (" + shortSha(BUILD.sha) + ")" : ""}</span></Row>
        <Row label="Built with"><span className="dim">React + Vite</span></Row>
        <Row label="Display"><span className="dim">{screen.width}×{screen.height}</span></Row>
      </Group>
      <SoftwareUpdate />
      <Group title="Storage">
        <div className="storage">
          <div className="st-bar">{parts.map(([n, v, c]) => <span key={n} style={{ width: (v / total) * 100 + "%", background: c }} title={n} />)}</div>
          <div className="st-legend">{parts.map(([n, , c]) => <span key={n}><i style={{ background: c }} />{n}</span>)}</div>
        </div>
      </Group>
      <Group title="Date & Time">
        <Row label="Date and time"><span className="dim">{now.toLocaleString()}</span></Row>
        <Row label="Time zone"><span className="dim">{SITE.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone}</span></Row>
        <Row label="Language & Region"><span className="dim">English</span></Row>
      </Group>
      <Group title="Applications">
        <Row label="Deleted apps" sub={os.apps.removed.length ? os.apps.removed.length + " in the Trash" : "None. Right-click an app in the Dock or Launchpad to delete it"}>
          <button className="btn ghost" disabled={!os.apps.removed.length} onClick={os.reinstallAll}>Put Back All</button>
        </Row>
        <Row label="Dock and Launchpad layout" sub="Drag icons to rearrange them. This restores every app and the original order">
          <button className="btn ghost" onClick={() => os.setAlert({ title: "Restore the default apps and layout?", text: "Deleted apps are put back, and the Dock and Launchpad return to their original order.", okLabel: "Restore", ok: os.resetApps })}>Restore Defaults</button>
        </Row>
      </Group>
      <Group><Row label="Reset all settings" sub="Theme, wallpaper, dock and every other preference"><button className="btn ghost danger" onClick={reset}>Reset</button></Row></Group>
    </>
  );
}

function AppearancePane({ s }) {
  const os = useOS(), p = os.prefs;
  return (
    <>
      <Hero s={s} title="Appearance" text="Choose light or dark, the accent colour used for buttons, selections and highlights, and the colour of your folders." />
      <Group>
        <div className="appear">
          {LOOKS.map(([k, label, bg]) => (
            <button key={k} className={os.theme === k ? "on" : ""} onClick={() => os.setTheme(k)}><span className="sw" style={{ background: bg }} />{label}</button>
          ))}
        </div>
      </Group>
      <Group>
        <Row label="Accent colour">
          <span className="accents">
            {ACCENTS.map(([n, c]) => <button key={c} title={n} aria-label={n} className={p.accent === c ? "on" : ""} style={{ background: c }} onClick={() => os.setPref("accent", c)} />)}
          </span>
        </Row>
        <Row label="Folder colour" sub="Every folder on the desktop and in Finder. Right-click a folder to give just that one its own colour.">
          <span className="accents folders">
            {Object.entries(ITEM_COLORS).map(([k, c]) => <button key={k} title={c.name} aria-label={c.name + " folders"} className={(p.folderColor || "blue") === k ? "on" : ""} style={{ background: c.dot }} onClick={() => os.setPref("folderColor", k)} />)}
          </span>
        </Row>
        <div className="folder-preview" aria-hidden="true">{["Projects", "Experience", "Games"].map((n) => <span key={n}><i dangerouslySetInnerHTML={{ __html: folderIcon(p.folderColor) }} />{n}</span>)}</div>
        <Row label="Reduce transparency" sub="Use solid backgrounds instead of frosted glass"><Switch on={p.reduceTransparency} onChange={(v) => os.setPref("reduceTransparency", v)} /></Row>
      </Group>
    </>
  );
}

function WallpaperPane() {
  const os = useOS();
  return (
    <>
      <div className="wall-hero" style={{ background: WALLS[os.wall].bg }}><span>{WALLS[os.wall].name}</span></div>
      <Group title={`Dynamic Gradients · ${WALLS.length}`}>
        <div className="wall-grid">
          {WALLS.map((w, i) => (
            <button key={i} className={i === os.wall ? "on" : ""} onClick={() => os.setWall(i)}><span className="sw" style={{ background: w.bg }} />{w.name}</button>
          ))}
        </div>
      </Group>
    </>
  );
}

function DockPane({ s }) {
  const os = useOS(), p = os.prefs;
  return (
    <>
      <Hero s={s} title="Desktop & Dock" text="Change the size of the dock, how it magnifies, and what appears on the desktop." />
      <Group title="Dock">
        <Row label="Size"><span className="slider-l">Small<input type="range" min="36" max="72" value={p.dockSize} onChange={(e) => os.setPref("dockSize", +e.target.value)} />Large</span></Row>
        <Row label="Magnification"><Switch on={p.magnify} onChange={(v) => os.setPref("magnify", v)} /></Row>
        {p.magnify && <Row label="Magnification amount"><span className="slider-l">Min<input type="range" min="1.2" max="2.2" step="0.05" value={p.magnifyAmount} onChange={(e) => os.setPref("magnifyAmount", +e.target.value)} />Max</span></Row>}
        <Row label="Minimise and close windows using" sub="Genie bends the window into its Dock icon like a magic lamp">
          <span className="seg">{[["genie", "Genie effect"], ["scale", "Scale effect"]].map(([k, n]) => (
            <button key={k} className={(p.winEffect || "genie") === k ? "on" : ""} onClick={() => os.setPref("winEffect", k)}>{n}</button>
          ))}</span>
        </Row>
        <Row label="Automatically hide and show the Dock"><Switch on={p.dockAutohide} onChange={(v) => os.setPref("dockAutohide", v)} /></Row>
        <Row label="Show indicators for open applications"><Switch on={p.dockIndicators} onChange={(v) => os.setPref("dockIndicators", v)} /></Row>
      </Group>
      <Group title="Desktop">
        <Row label="Show items on the desktop"><Switch on={p.desktopIcons} onChange={(v) => os.setPref("desktopIcons", v)} /></Row>
      </Group>
    </>
  );
}

function MenuBarPane({ s }) {
  const os = useOS(), p = os.prefs;
  const t = (k, label, sub) => <Row label={label} sub={sub}><Switch on={p[k]} onChange={(v) => os.setPref(k, v)} /></Row>;
  return (
    <>
      <Hero s={s} title="Menu Bar" text="Choose what the clock shows and which icons appear in the menu bar." />
      <Group title="Clock">
        {t("showWeekday", "Show the day of the week")}
        {t("showDate", "Show date")}
        {t("clock24", "Use a 24-hour clock")}
        {t("clockSeconds", "Display the time with seconds")}
      </Group>
      <Group title="Menu Bar Items">
        {t("batteryPct", "Show battery percentage")}
        {t("showBluetooth", "Show Bluetooth")}
        <Row label="Show Display (brightness)"><Switch on={p.showDisplay !== false} onChange={(v) => os.setPref("showDisplay", v)} /></Row>
        <Row label="Show Sound (volume)"><Switch on={p.showSound !== false} onChange={(v) => os.setPref("showSound", v)} /></Row>
      </Group>
    </>
  );
}

function DisplaysPane({ s }) {
  const os = useOS(), p = os.prefs;
  return (
    <>
      <Hero s={s} title="Displays" text="Adjust brightness and colour temperature." />
      <Group>
        <Row label="Brightness"><span className="slider-l">☼<input type="range" min="40" max="100" value={Math.round(os.bright * 100)} onChange={(e) => os.setBright(e.target.value / 100)} />☀︎</span></Row>
        <Row label="Night Shift" sub="Warmer colours that are easier on the eyes"><Switch on={p.nightShift} onChange={(v) => os.setPref("nightShift", v)} /></Row>
      </Group>
    </>
  );
}

function SoundPane({ s }) {
  const os = useOS(), p = os.prefs;
  return (
    <>
      <Hero s={s} title="Sound" text="Change the volume and the sound played when the computer starts up." />
      <Group>
        <Row label="Output volume"><span className="slider-l">🔈<input type="range" min="0" max="1" step="0.05" value={p.volume} onChange={(e) => os.setPref("volume", +e.target.value)} />🔊</span></Row>
        <Row label="Play sound on startup"><Switch on={p.startupChime} onChange={(v) => os.setPref("startupChime", v)} /></Row>
        <Row label="Test the startup sound"><button className="btn ghost" onClick={() => playChime(p.volume)}>Play</button></Row>
      </Group>
    </>
  );
}

function BatteryPane({ s }) {
  const os = useOS(), p = os.prefs;
  const b = useBattery();
  const pct = Math.round(b.level * 100);
  return (
    <>
      <Hero s={s} title="Battery" text={b.supported ? `${pct}% · ${batteryStatus(b)}` : batteryStatus(b)} />
      {b.supported && (
        <Group title="Battery Level">
          <div className="storage"><div className="st-bar"><span style={{ width: pct + "%", background: b.charging ? "#34c759" : p.lowPower ? "#ffcc00" : pct <= 20 ? "#ff3b30" : "var(--accent)" }} /></div>
            <div className="st-legend"><span>Power Source: {b.charging ? "Power Adapter" : "Battery"}</span></div></div>
        </Group>
      )}
      <Group title="Energy">
        <Row label="Low Power Mode" sub="Turns off transparency and the genie effect to save energy"><Switch on={!!p.lowPower} onChange={(v) => os.setPref("lowPower", v)} /></Row>
        <Row label="Show battery percentage in the menu bar"><Switch on={!!p.batteryPct} onChange={(v) => os.setPref("batteryPct", v)} /></Row>
      </Group>
    </>
  );
}

const PANES = { widgets: ({ s }) => <><Hero s={s} title="Widgets" text="Live weather, clock, calendar and more on your desktop. Drag them anywhere, or right-click the desktop and choose Edit Widgets." /><WidgetsPane /></>, battery: BatteryPane, wifi: WifiPane, bluetooth: BluetoothPane, focus: FocusPane, general: GeneralPane, appearance: AppearancePane, wallpaper: WallpaperPane, dock: DockPane, menubar: MenuBarPane, displays: DisplaysPane, sound: SoundPane };
const ALIASES = { "desktop": "dock", "desktop & dock": "dock", about: "general" };

export default function Settings({ arg, nonce }) {
  const isPhone = useIsPhone();
  const [cur, setCur] = useState("appearance");
  const [detail, setDetail] = useState(false);
  const [q, setQ] = useState("");
  const open = (id) => { setCur(id); setDetail(true); };

  useEffect(() => {
    const id = ALIASES[arg] || arg;
    if (PANES[id]) open(id);
    else if (!isPhone) setDetail(true);
  }, [nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  useBack(isPhone && detail ? "Settings" : "Home", () => {
    if (isPhone && detail) { setDetail(false); return true; }
    return false;
  });

  const s = SECS.find((x) => x.id === cur);
  const Pane = PANES[cur];
  const shown = SECS.filter((x) => x.label.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className={"split settings" + (detail ? " m-detail" : "")}>
      <aside className="side">
        <input className="notes-search" placeholder="Search" aria-label="Search settings" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="set-me" onClick={() => open("general")}>
          <div className="msg-av" style={{ backgroundColor: "var(--accent)", ...avatarStyle() }}>{avatarText()}</div>
          <div><b>{short}</b><small>Portfolio OS</small></div>
        </button>
        {shown.map((x) => (
          <button key={x.id} className={"side-item set-item" + (x.gap && !q ? " gap" : "") + (cur === x.id && detail ? " on" : "")} onClick={() => open(x.id)}>
            <SecIcon s={x} />{x.label}
          </button>
        ))}
      </aside>
      <div className="main">
        <div className="toolbar"><h3>{s.label}</h3></div>
        <div className="scroll"><div className="pad set-sec">{Pane && <Pane s={s} />}</div></div>
      </div>
    </div>
  );
}
