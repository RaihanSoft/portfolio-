import { useEffect, useRef, useState } from "react";
import SITE from "../content";
import { APPS, DESK, DOCK, links, notes, projects, experience } from "../apps/meta";
import { FOLDER, SVG, Svg, WALLS, avatarStyle, avatarText, iconHTML, initial, letterIconHTML } from "../lib/icons";
import { htmlToText, openProps, shortTime, useClock } from "../lib/util";
import { useOS } from "./OS";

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
export function Dock() {
  const os = useOS();
  const ref = useRef(null);
  const downItem = useRef(null);

  const base = useRef(null); // resting layout: { width, centers[] }
  const frame = useRef(0);
  const mouseX = useRef(null);

  // Bounce the icon when an app launches.
  useEffect(() => {
    const { id } = os.bounceEv;
    const b = id && ref.current.querySelector(`.dock-item[data-app="${id}"]`);
    if (!b || os.isPhone) return;
    b.classList.remove("bounce"); void b.offsetWidth; b.classList.add("bounce");
    const t = setTimeout(() => b.classList.remove("bounce"), 750);
    return () => clearTimeout(t);
  }, [os.bounceEv]); // eslint-disable-line react-hooks/exhaustive-deps

  // Measure where every icon sits when nothing is magnified. Magnification is worked out
  // from these resting positions, so growing icons never shift the maths under the cursor
  // (that feedback is what made the old dock jitter).
  useEffect(() => {
    const measure = () => {
      const dock = ref.current;
      if (!dock || dock.classList.contains("magnify")) return;
      base.current = {
        width: dock.offsetWidth,
        centers: items().map((it) => it.offsetLeft + it.offsetWidth / 2),
      };
    };
    measure();
    document.fonts?.ready.then(measure);
    addEventListener("resize", measure);
    return () => { removeEventListener("resize", measure); cancelAnimationFrame(frame.current); };
  }, []);

  const items = () => [...ref.current.querySelectorAll(".dock-item")];
  const MAX = 1.75, RANGE = 150; // like macOS: ~1.75× at the cursor, fading out over ~3 icons
  const apply = () => {
    frame.current = 0;
    const dock = ref.current, b = base.current;
    if (!dock || !b || mouseX.current === null) return;
    const r = dock.getBoundingClientRect();
    // The dock stays centred, so its resting left edge is the centre minus half its resting width.
    const x = mouseX.current - (r.left + r.width / 2 - b.width / 2);
    items().forEach((it, i) => {
      const d = Math.abs(x - b.centers[i]);
      const s = d >= RANGE ? 1 : 1 + (MAX - 1) * (Math.cos((Math.PI * d) / RANGE) + 1) / 2;
      it.style.setProperty("--s", s.toFixed(3));
    });
  };
  const onMouseMove = (e) => {
    if (!base.current) return;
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

  return (
    <nav className="dock" id="dock" ref={ref} onMouseMove={onMouseMove} onMouseLeave={onMouseLeave}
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
  const grid = ["finder", "preview", "terminal", "snake", "settings", "mail"];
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
      <div className="home-grid">
        {grid.map((id) => <App key={id} id={id} />)}
        {links.slice(0, 6).map((l) => (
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
