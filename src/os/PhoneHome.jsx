import { useState } from "react";
import SITE from "../content";
import { APPS, links } from "../apps/meta";
import { avatarStyle, avatarText, iconHTML, letterIconHTML } from "../lib/icons";
import { store } from "../lib/util";
import { PROTECTED, useOS } from "./OS";
import { useReorder, wiggleVars } from "./useReorder";
import { PhoneWidgets } from "./Widgets";
import "./appedit.css";

const GRID = ["finder", "search", "videos", "spotify", "code", "preview", "terminal", "snake", "memory", "tictactoe", "bricks", "settings", "mail", "linkedin", "facebook"];
const DOCK_APPS = ["notes", "photos", "messages", "safari"];
const X_ICON = <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2L2 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>;
const label = (id) => (id === "settings" ? "Settings" : APPS[id].name);

export function PhoneHome() {
  const os = useOS();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(() => store.get("phoneOrder", null));
  // saved order first (only apps that still belong on the grid), then any new ones
  const known = Array.isArray(saved) ? saved.filter((id, i) => GRID.includes(id) && saved.indexOf(id) === i) : [];
  const ids = [...known, ...GRID.filter((id) => !known.includes(id))].filter(os.isInstalled);
  const dockApps = DOCK_APPS.filter(os.isInstalled);

  const { list, dragId, dropId, onDown, cellRef, gridRef, justDropped } = useReorder({
    ids, editing, setEditing,
    onCommit: (order) => { store.set("phoneOrder", order); setSaved(order); },
  });

  // a plain function (not a component) so cells keep their DOM nodes between renders
  const app = (id, dock) => (
    <div key={id} ref={dock ? undefined : cellRef(id)} style={wiggleVars(id)}
      className={"ae-cell" + (dragId === id ? " ae-dragging" : "") + (dropId === id ? " ae-dropping" : "")}
      onPointerDown={(e) => onDown(e, id, { drag: !dock })}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}>
      <div className="ae-wig">
        <button className="home-app" onClick={() => { if (!editing) os.open(id); }}>
          <span className="ha" dangerouslySetInnerHTML={{ __html: iconHTML(id) }} />
          <span className="ae-name">{label(id)}</span>
        </button>
        {!PROTECTED.has(id) && (
          <button className="ae-x" aria-label={`Delete ${label(id)}`} tabIndex={editing ? 0 : -1}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); if (editing) os.askUninstall(id); }}>{X_ICON}</button>
        )}
      </div>
    </div>
  );

  return (
    <div id="home" className={editing ? "ae-edit" : undefined}
      onClick={(e) => { if (editing && !justDropped() && !e.target.closest(".ae-cell, .ae-done")) setEditing(false); }}>
      {editing && <button className="ae-done ae-done-phone" onClick={() => setEditing(false)}>Done</button>}
      <div className="home-widget">
        <div className="avatar" style={avatarStyle()}>{avatarText()}</div>
        <div><b>{SITE.name}</b><small>{SITE.title}<br />{SITE.status || SITE.location}</small></div>
      </div>
      <PhoneWidgets />
      <div className="home-grid" ref={gridRef}>
        {list.map((id) => app(id, false))}
        {links.filter((l) => !["linkedin", "facebook"].includes(l.name.toLowerCase())).slice(0, 4).map((l) => (
          <a key={l.name} ref={cellRef("link:" + l.name)} className="home-app ae-link" href={l.url} target="_blank" rel="noopener noreferrer"
            style={{ textDecoration: "none" }} onClick={(e) => { if (editing) e.preventDefault(); }}>
            <span className="ha" dangerouslySetInnerHTML={{ __html: letterIconHTML(l.name) }} />
            <span>{l.name}</span>
          </a>
        ))}
      </div>
      <div className="home-dock">{dockApps.map((id) => app(id, true))}</div>
    </div>
  );
}
