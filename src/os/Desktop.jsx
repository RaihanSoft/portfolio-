import { useEffect, useRef, useState } from "react";
import SITE from "../content";
import { APPS, DESK, DOCK, links, notes, projects, experience } from "../apps/meta";
import { FOLDER, SVG, Svg, WALLS, avatarStyle, avatarText, iconHTML, initial, letterIconHTML } from "../lib/icons";
import { htmlToText, openProps, shortTime, useClock } from "../lib/util";
import { playChime, useOS } from "./OS";
import { PhoneWidgets } from "./Widgets";

/* ---------------------------------------------------------------- wallpaper */
export function Wallpaper() {
  const os = useOS();
  const onContextMenu = (e) => {
    e.preventDefault();
    os.setMenu({
      key: "ctx", x: e.clientX, y: e.clientY,
      items: [
        { label: "New Finder Window", act: () => os.open("finder") },
        { sep: 1 },
        { label: "Change Wallpaper", act: os.nextWall },
        { label: "Edit Widgets…", act: () => dispatchEvent(new Event("pos:edit-widgets")) },
        { label: os.isDark ? "Light Mode" : "Dark Mode", act: os.toggleDark },
        { sep: 1 },
        { label: "Open in Terminal", act: () => os.open("terminal") },
        { label: "About This Site", act: () => os.open("about") },
      ],
    });
  };
  return <div id="wallpaper" style={{ background: WALLS[os.wall].bg }} onContextMenu={onContextMenu}
    onPointerDown={() => { document.querySelectorAll(".desk-icon.sel").forEach((x) => x.classList.remove("sel")); os.setMenu(null); os.setNc(false); }} />;
}

/* ---------------------------------------------------------------- desktop icons */
export function DesktopIcons() {
  const os = useOS();
  const [sel, setSel] = useState(-1);
  useEffect(() => {
    const clear = (e) => { if (!e.target.closest(".desk-icon")) setSel(-1); };
    document.addEventListener("pointerdown", clear);
    return () => document.removeEventListener("pointerdown", clear);
  }, []);
  if (!os.prefs.desktopIcons) return null;
  return (
    <div id="desk-icons">
      {DESK.map((d, i) => (
        <button key={i} className={"desk-icon" + (sel === i ? " sel" : "")} {...openProps(() => { setSel(-1); os.open(...d.open); }, () => setSel(i))}>
          <div className="di-img" dangerouslySetInnerHTML={{ __html: d.icon }} />
          <span className="di-label">{d.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- dock */
const DOCK_APPS = DOCK.filter((id) => id !== "|");
const DOCK_SEPS = DOCK.length - DOCK_APPS.length;
/** Icon size: the size chosen in Settings, shrunk if the screen is too narrow to fit them all. */
const fitSize = (wanted) => Math.max(30, Math.min(wanted, Math.floor((innerWidth - 40 - 20 - DOCK_SEPS * 10) / DOCK_APPS.length - 6)));

export function Dock() {
  const os = useOS();
  const p = os.prefs;
  const ref = useRef(null);
  const downItem = useRef(null);
  const base = useRef(null); // resting layout: { width, centers[] }
  const frame = useRef(0);
  const mouseX = useRef(null);
  const maxRef = useRef(1);
  maxRef.current = p.magnify ? p.magnifyAmount : 1;
  const [size, setSize] = useState(() => fitSize(p.dockSize));
  const [shown, setShown] = useState(!p.dockAutohide);
  const hideTimer = useRef(0);

  useEffect(() => {
    const f = () => setSize(fitSize(p.dockSize));
    f();
    addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, [p.dockSize]);

  // Bounce the icon when an app launches.
  useEffect(() => {
    const { id } = os.bounceEv;
    const b = id && ref.current.querySelector(`.dock-item[data-app="${id}"]`);
    if (!b || os.isPhone) return;
    b.classList.remove("bounce"); void b.offsetWidth; b.classList.add("bounce");
    const t = setTimeout(() => b.classList.remove("bounce"), 750);
    return () => clearTimeout(t);
  }, [os.bounceEv]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-hide: slide the dock away and bring it back when the pointer touches the bottom edge.
  useEffect(() => {
    setShown(!p.dockAutohide);
    if (!p.dockAutohide) return;
    const f = (e) => {
      if (e.clientY >= innerHeight - 6) { clearTimeout(hideTimer.current); setShown(true); return; }
      // Hide again once the pointer is well above the dock, even if it never passed over it.
      const top = ref.current ? ref.current.getBoundingClientRect().top : innerHeight - 80;
      if (e.clientY < top - 40 && !ref.current?.contains(e.target)) {
        clearTimeout(hideTimer.current);
        hideTimer.current = setTimeout(() => setShown(false), 500);
      }
    };
    addEventListener("mousemove", f);
    return () => removeEventListener("mousemove", f);
  }, [p.dockAutohide]);

  // Measure where every icon sits when nothing is magnified. Magnification is worked out
  // from these resting positions, so growing icons never shift the maths under the cursor.
  useEffect(() => {
    const measure = () => {
      const dock = ref.current;
      if (!dock || dock.classList.contains("magnify")) return;
      base.current = { width: dock.offsetWidth, centers: items().map((it) => it.offsetLeft + it.offsetWidth / 2) };
    };
    const r = requestAnimationFrame(measure);
    document.fonts?.ready.then(measure);
    return () => { cancelAnimationFrame(r); cancelAnimationFrame(frame.current); };
  }, [size]);

  const items = () => [...ref.current.querySelectorAll(".dock-item")];
  const apply = () => {
    frame.current = 0;
    const dock = ref.current, b = base.current;
    if (!dock || !b || mouseX.current === null) return;
    const r = dock.getBoundingClientRect();
    const x = mouseX.current - (r.left + r.width / 2 - b.width / 2);
    const range = size * 3, max = maxRef.current;
    items().forEach((it, i) => {
      const d = Math.abs(x - b.centers[i]);
      const s = d >= range ? 1 : 1 + (max - 1) * (Math.cos((Math.PI * d) / range) + 1) / 2;
      it.style.setProperty("--s", s.toFixed(3));
    });
  };
  const onMouseMove = (e) => {
    clearTimeout(hideTimer.current);
    if (!base.current || maxRef.current <= 1) return;
    ref.current.classList.add("magnify");
    mouseX.current = e.clientX;
    if (!frame.current) frame.current = requestAnimationFrame(apply);
  };
  const onMouseLeave = () => {
    mouseX.current = null;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    ref.current.classList.remove("magnify");
    items().forEach((it) => it.style.setProperty("--s", 1));
    if (p.dockAutohide) hideTimer.current = setTimeout(() => setShown(false), 500);
  };
  // Icons resize under the cursor, so remember what was pressed in case the release lands elsewhere.
  const onClick = (e) => {
    const b = e.target.closest(".dock-item") || downItem.current;
    downItem.current = null;
    if (!b) return;
    const id = b.dataset.app;
    if (os.wins.some((w) => w.id === id && !w.closing)) os.restore(id);
    else os.open(id);
  };
  const running = new Set(os.wins.filter((w) => !w.closing).map((w) => w.id));
  const cls = ["dock", p.dockAutohide && "autohide", p.dockAutohide && !shown && "hidden", !p.dockIndicators && "no-dots"].filter(Boolean).join(" ");

  return (
    <nav className={cls} id="dock" ref={ref} style={{ "--base": size + "px" }} onMouseMove={onMouseMove} onMouseLeave={onMouseLeave}
      onPointerDown={(e) => { downItem.current = e.target.closest(".dock-item"); }} onClick={onClick}>
      {DOCK.map((id, i) => id === "|" ? <div key={i} className="dock-sep" /> : (
        <button key={id} className={"dock-item" + (running.has(id) ? " running" : "")} data-app={id} aria-label={APPS[id].name}>
          <span className="dock-icon" dangerouslySetInnerHTML={{ __html: iconHTML(id) }} />
          <span className="tip">{APPS[id].name}</span>
          <span className="dot" />
        </button>
      ))}
    </nav>
  );
}

/* ---------------------------------------------------------------- launchpad */
const LAUNCH_APPS = Object.keys(APPS).filter((k) => !["launchpad", "about"].includes(k));
export function Launchpad() {
  const os = useOS();
  const [q, setQ] = useState("");
  const [closing, setClosing] = useState(false);
  useEffect(() => { if (os.launchpad) { setQ(""); setClosing(false); } }, [os.launchpad]);
  if (!os.launchpad) return null;
  const close = (then) => { setClosing(true); setTimeout(() => { setClosing(false); os.setLaunchpad(false); then && then(); }, 180); };
  const list = LAUNCH_APPS.filter((k) => APPS[k].name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className={"launchpad" + (closing ? " out" : "")} onPointerDown={(e) => { if (e.target === e.currentTarget || e.target.classList.contains("lp-grid")) close(); }}>
      <div className="lp-search">
        <Svg html={SVG.search} />
        <input autoFocus placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search apps"
          onKeyDown={(e) => { if (e.key === "Enter" && list[0]) close(() => os.open(list[0])); }} />
      </div>
      <div className="lp-grid">
        {list.map((k, i) => (
          <button key={k} className="lp-app" style={{ animationDelay: Math.min(i, 20) * 12 + "ms" }} onClick={() => close(() => os.open(k))}>
            <span className="lp-icon" dangerouslySetInnerHTML={{ __html: iconHTML(k) }} />
            <span>{APPS[k].name}</span>
          </button>
        ))}
        {!list.length && <div className="lp-empty">No Results</div>}
      </div>
      <div className="lp-dots"><span className="on" /></div>
    </div>
  );
}

/* ---------------------------------------------------------------- notification centre */
export function NotificationCentre() {
  const os = useOS();
  const ref = useRef(null);
  useEffect(() => {
    if (!os.nc) return;
    const f = (e) => { if (!ref.current?.contains(e.target) && !e.target.closest("#clock")) os.setNc(false); };
    document.addEventListener("pointerdown", f);
    return () => document.removeEventListener("pointerdown", f);
  }, [os.nc]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!os.nc) return null;

  const d = new Date(), y = d.getFullYear(), m = d.getMonth();
  const first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  let local = "";
  try { local = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", timeZone: SITE.timezone }); } catch { local = ""; }

  return (
    <aside id="nc" className="nc" ref={ref}>
      <div className="widget"><h4>{d.toLocaleDateString(undefined, { weekday: "long" })}</h4><div className="w-big">{d.toLocaleDateString(undefined, { day: "numeric", month: "long" })}</div></div>
      <div className="widget">
        <h4>{d.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h4>
        <div className="cal">
          {["M", "T", "W", "T", "F", "S", "S"].map((x, i) => <span key={"h" + i} className="h">{x}</span>)}
          {Array.from({ length: first }, (_, i) => <span key={"b" + i} />)}
          {Array.from({ length: days }, (_, i) => <span key={i} className={i + 1 === d.getDate() ? "today" : ""}>{i + 1}</span>)}
        </div>
      </div>
      <div className="widget"><h4>{SITE.location}</h4><div className="w-big">{local}</div><div style={{ color: "var(--text-2)", marginTop: 4 }}>{SITE.status}</div></div>
      <div className="widget">
        <h4>Get in touch</h4>
        <div className="w-links">
          <a href={`mailto:${SITE.email}`}>Email</a>
          <a data-open="messages">Messages</a>
          <a data-open="preview">Resume</a>
          {links.slice(0, 3).map((l) => <a key={l.name} href={l.url} target="_blank" rel="noopener noreferrer">{l.name}</a>)}
        </div>
      </div>
    </aside>
  );
}

/* ---------------------------------------------------------------- spotlight */
export function Spotlight() {
  const os = useOS();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const resRef = useRef(null);
  useEffect(() => { if (!os.spot) { setQ(""); setSel(0); } }, [os.spot]);
  useEffect(() => { resRef.current?.querySelector(".spot-item.on")?.scrollIntoView({ block: "nearest" }); }, [sel]);
  if (!os.spot) return null;

  const index = [
    ...Object.entries(APPS).filter(([k]) => k !== "about").map(([k, a]) => ({ group: "Applications", label: a.name, icon: iconHTML(k), go: () => os.open(k) })),
    ...notes.map((n, i) => ({ group: "Notes", label: n.title.replace(/^\W+\s*/u, ""), sub: "Notes", icon: iconHTML("notes"), go: () => os.open("notes", i), text: htmlToText(n.html) })),
    ...projects.map((p, i) => ({ group: "Projects", label: p.title, sub: p.category, icon: iconHTML("photos"), go: () => os.open("photos", i), text: p.summary })),
    ...experience.map((x, i) => ({ group: "Experience", label: `${x.role} · ${x.company}`, sub: x.period, icon: `<div style="width:100%;height:100%">${FOLDER}</div>`, go: () => os.open("finder", "exp:" + i), text: x.bullets.join(" ") })),
    ...links.map((l) => ({ group: "Links", label: l.name, sub: "Open in new tab", icon: letterIconHTML(l.name), go: () => window.open(l.url, "_blank", "noopener") })),
    { group: "Actions", label: "Toggle Dark Mode", icon: iconHTML("settings"), go: os.toggleDark },
    { group: "Actions", label: "Copy Email Address", icon: iconHTML("mail"), go: os.copyEmail },
    { group: "Actions", label: "Lock Screen", icon: iconHTML("about"), go: os.showLock },
  ];
  const query = q.trim().toLowerCase();
  const shown = query ? index.filter((x) => `${x.label} ${x.sub || ""} ${x.text || ""}`.toLowerCase().includes(query)).slice(0, 14) : [];
  const run = (i) => { const x = shown[i]; os.setSpot(false); x && x.go(); };
  const onKey = (e) => {
    if (e.key === "ArrowDown") { setSel((s) => Math.min(shown.length - 1, s + 1)); e.preventDefault(); }
    else if (e.key === "ArrowUp") { setSel((s) => Math.max(0, s - 1)); e.preventDefault(); }
    else if (e.key === "Enter") run(sel);
  };

  let last = "";
  return (
    <div id="spotlight" className="spotlight" onPointerDown={(e) => { if (e.target === e.currentTarget) os.setSpot(false); }}>
      <div className="spot-box">
        <div className="spot-in"><Svg html={SVG.search} /><input autoFocus placeholder="Spotlight Search" aria-label="Spotlight Search" spellCheck="false" value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }} onKeyDown={onKey} /></div>
        <div className="spot-res" ref={resRef}>
          {shown.map((x, i) => {
            const head = x.group !== last ? <h6>{x.group}</h6> : null;
            last = x.group;
            return (
              <div key={i} style={{ display: "contents" }}>
                {head}
                <button className={"spot-item" + (i === sel ? " on" : "")} onClick={() => run(i)}>
                  <span className="si" dangerouslySetInnerHTML={{ __html: x.icon }} />{x.label}{x.sub && <small>{x.sub}</small>}
                </button>
              </div>
            );
          })}
          {query && !shown.length && <div className="empty">No results</div>}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- toast */
export function Toast() {
  const os = useOS();
  const t = os.toastMsg;
  useEffect(() => {
    if (!t) return;
    const id = setTimeout(() => os.setToastMsg(null), 5500);
    return () => clearTimeout(id);
  }, [t]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!t) return null;
  return (
    <div key={t.n} className="toast widget" onClick={() => os.setToastMsg(null)}>
      <div className="ti" dangerouslySetInnerHTML={{ __html: t.icon }} />
      <div><b>{t.title}</b><small>{t.text}</small></div>
    </div>
  );
}

/* ---------------------------------------------------------------- boot / lock / sleep */
export function Overlays() {
  const os = useOS();
  if (os.phase === "boot") return <Boot />;
  if (os.phase === "lock") return <Lock />;
  if (os.phase === "sleep") return <Sleep />;
  return null;
}

function Boot() {
  const os = useOS();
  const [run, setRun] = useState(false);
  useEffect(() => {
    try { sessionStorage.setItem("pos.booted", "1"); } catch { /* ignore */ }
    const r = requestAnimationFrame(() => setRun(true));
    if (os.prefs.startupChime) playChime(os.prefs.volume);
    const t = setTimeout(() => os.setPhase("lock"), 1900);
    return () => { cancelAnimationFrame(r); clearTimeout(t); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div id="boot" className={"overlay boot" + (run ? " run" : "")}>
      <div className="boot-logo">{initial}</div>
      <div className="boot-bar"><span /></div>
    </div>
  );
}

function Lock() {
  const os = useOS();
  const now = useClock(1000);
  const [leaving, setLeaving] = useState(false);
  const btn = useRef(null);
  const enter = () => {
    if (leaving) return;
    setLeaving(true);
    setTimeout(os.unlock, 420);
  };
  useEffect(() => {
    btn.current?.focus({ preventScroll: true });
    const f = (e) => { if (!e.repeat && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); enter(); } };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  });
  return (
    <div id="lock" className={"overlay lock" + (leaving ? " leaving" : "")} onClick={enter}>
      <div className="lock-time">{shortTime(now)}</div>
      <div className="lock-date">{now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</div>
      <div className="lock-user">
        <div className="avatar big" style={avatarStyle()}>{avatarText()}</div>
        <div className="lock-name">{SITE.name}</div>
        <button ref={btn} className="lock-btn">Click to enter →</button>
      </div>
    </div>
  );
}

function Sleep() {
  const os = useOS();
  useEffect(() => {
    const wake = () => os.setPhase("lock");
    const t = setTimeout(() => addEventListener("keydown", wake), 300);
    return () => { clearTimeout(t); removeEventListener("keydown", wake); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div id="sleep" className="overlay sleep" onClick={() => os.setPhase("lock")} />;
}

/* ---------------------------------------------------------------- phone home screen */
export function PhoneHome() {
  const os = useOS();
  const grid = ["finder", "search", "videos", "spotify", "code", "preview", "terminal", "snake", "memory", "tictactoe", "bricks", "settings", "mail", "linkedin", "facebook"];
  const dockApps = ["notes", "photos", "messages", "safari"];
  const App = ({ id }) => (
    <button className="home-app" onClick={() => os.open(id)}>
      <span className="ha" dangerouslySetInnerHTML={{ __html: iconHTML(id) }} />
      <span>{id === "settings" ? "Settings" : APPS[id].name}</span>
    </button>
  );
  return (
    <div id="home">
      <div className="home-widget">
        <div className="avatar" style={avatarStyle()}>{avatarText()}</div>
        <div><b>{SITE.name}</b><small>{SITE.title}<br />{SITE.status || SITE.location}</small></div>
      </div>
      <PhoneWidgets />
      <div className="home-grid">
        {grid.map((id) => <App key={id} id={id} />)}
        {links.filter((l) => !["linkedin", "facebook"].includes(l.name.toLowerCase())).slice(0, 4).map((l) => (
          <a key={l.name} className="home-app" href={l.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>
            <span className="ha" dangerouslySetInnerHTML={{ __html: letterIconHTML(l.name) }} />
            <span>{l.name}</span>
          </a>
        ))}
      </div>
      <div className="home-dock">{dockApps.map((id) => <App key={id} id={id} />)}</div>
    </div>
  );
}
