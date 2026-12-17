import { useEffect, useState } from "react";
import { APPS, DESK, GAMES, experience, notes, projects, short, user } from "./meta";
import { SVG, Svg, coverBg, docIcon, folderIcon, iconHTML } from "../lib/icons";
import { openProps, useIsPhone } from "../lib/util";
import { useOS } from "../os/OS";
import { useBack } from "../os/Window";

const SECS = [
  { id: "experience", label: "Experience", ic: SVG.brief },
  { id: "projects", label: "Projects", ic: SVG.photo },
  { id: "documents", label: "Documents", ic: SVG.doc },
  { id: "desktop", label: "Desktop", ic: SVG.desk },
  { id: "games", label: "Games", ic: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6.2 6h7.6a4 4 0 0 1 3.9 4.9l-.8 3.4a2 2 0 0 1-3.4.9L12 13.6H8l-1.5 1.6a2 2 0 0 1-3.4-.9l-.8-3.4A4 4 0 0 1 6.2 6z"/><path d="M6.5 9v2.6M5.2 10.3h2.6"/><circle cx="13.4" cy="9.6" r=".4" fill="currentColor"/><circle cx="14.6" cy="11.2" r=".4" fill="currentColor"/></svg>' },
];

function Grid({ items }) {
  const [sel, setSel] = useState(-1);
  return (
    <div className="f-grid">
      {items.map((it, i) => (
        <button key={i} className={"f-item" + (sel === i ? " sel" : "")} {...openProps(it.open, () => setSel(i))}>
          <div className="fi-img" dangerouslySetInnerHTML={{ __html: it.icon }} />
          <span>{it.label}</span>
          {it.sub && <small>{it.sub}</small>}
        </button>
      ))}
    </div>
  );
}

export default function Finder({ arg, nonce }) {
  const os = useOS();
  const isPhone = useIsPhone();
  const [nav, setNav] = useState({ hist: [], pos: -1 });
  const state = nav.hist[nav.pos];

  const go = (st) => setNav((n) => {
    const hist = [...n.hist.slice(0, n.pos + 1), st];
    return { hist, pos: hist.length - 1 };
  });
  const step = (d) => setNav((n) => (n.hist[n.pos + d] ? { ...n, pos: n.pos + d } : n));

  useEffect(() => {
    if (arg) go(String(arg).replace(/^exp:/, "experience:"));
    else if (!isPhone) go("experience");
  }, [nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  useBack(nav.pos > 0 ? "Back" : state ? "Finder" : "Home", () => {
    if (!isPhone) return false;
    if (nav.pos > 0) { step(-1); return true; }
    if (state) { setNav({ hist: [], pos: -1 }); return true; }
    return false;
  });

  const [sec, n] = (state || "").split(":");
  let title = "", body = null;
  const crumbs = ["Macintosh HD", "Users", user];

  if (sec === "experience" && n !== undefined && experience[+n]) {
    const x = experience[+n];
    title = x.company;
    crumbs.push("Experience", x.company);
    body = (
      <div className="f-detail selectable">
        <h2>{x.role}</h2>
        <div className="meta">{x.company} · {x.period}{x.location ? " · " + x.location : ""}</div>
        <ul>{x.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>
      </div>
    );
  } else if (sec === "experience") {
    title = "Experience";
    crumbs.push(title);
    body = <Grid key={state} items={experience.map((x, i) => ({ label: x.company, sub: x.period, icon: folderIcon(os.prefs.folderColor), open: () => go("experience:" + i) }))} />;
  } else if (sec === "projects") {
    title = "Projects";
    crumbs.push(title);
    body = <Grid key={state} items={projects.map((p, i) => ({ label: p.title, sub: p.year, icon: `<div style="border-radius:6px;background:${coverBg(p)};box-shadow:0 1px 4px rgba(0,0,0,.2)"></div>`, open: () => os.open("photos", i) }))} />;
  } else if (sec === "documents") {
    title = "Documents";
    crumbs.push(title);
    body = <Grid key={state} items={[
      { label: "Resume.pdf", icon: docIcon("PDF", "#ff3b30"), open: () => os.open("preview") },
      ...notes.map((note, i) => ({ label: note.title.replace(/^\W+\s*/u, "") + ".txt", icon: docIcon("TXT", "#8e8e93"), open: () => os.open("notes", i) })),
    ]} />;
  } else if (sec === "games") {
    title = "Games";
    crumbs.push(title);
    body = <Grid key={state} items={GAMES.filter(os.isInstalled).map((g) => ({ label: APPS[g].name, icon: iconHTML(g), open: () => os.open(g) }))} />;
  } else if (sec === "desktop") {
    title = "Desktop";
    crumbs.push(title);
    body = <Grid key={state} items={DESK.map((d) => ({ label: d.label, icon: d.icon, open: () => os.open(...d.open) }))} />;
  }

  return (
    <div className={"split" + (state ? " m-detail" : "")}>
      <aside className="side">
        <h6>Favourites</h6>
        {SECS.map((s) => (
          <button key={s.id} className={"side-item" + (sec === s.id ? " on" : "")} onClick={() => go(s.id)}><Svg html={s.ic} />{s.label}</button>
        ))}
        <h6>Locations</h6>
        <button className="side-item" onClick={() => go("desktop")}><Svg html={SVG.desk} />{short}'s Mac</button>
      </aside>
      <div className="main">
        <div className="toolbar">
          <button className="tbtn" aria-label="Back" disabled={nav.pos <= 0} onClick={() => step(-1)}><Svg html={SVG.chevL} /></button>
          <button className="tbtn" aria-label="Forward" disabled={nav.pos >= nav.hist.length - 1} onClick={() => step(1)}><Svg html={SVG.chevR} /></button>
          <h3>{title}</h3>
        </div>
        <div className="scroll">{body}</div>
        <div className="pathbar">{crumbs.join("  ›  ")}</div>
      </div>
    </div>
  );
}
