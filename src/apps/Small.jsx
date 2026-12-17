import { useState } from "react";
import SITE from "../content";
import { short } from "./meta";
import { avatarStyle, avatarText, docIcon } from "../lib/icons";

export function Trash() {
  const [items, setItems] = useState(() => SITE.trash || []);
  return (
    <div className="main">
      <div className="toolbar"><h3>Trash</h3><button className="tbtn" disabled={!items.length} onClick={() => setItems([])}>Empty</button></div>
      <div className="scroll">
        {items.length ? (
          <div className="f-grid">
            {items.map((n) => (
              <div key={n} className="f-item">
                <div className="fi-img" dangerouslySetInnerHTML={{ __html: docIcon(n.split(".").pop().toUpperCase().slice(0, 4), "#8e8e93") }} />
                <span>{n}</span>
              </div>
            ))}
          </div>
        ) : <div className="empty">Trash is empty</div>}
      </div>
    </div>
  );
}

export function AboutSite() {
  return (
    <div className="about-mac">
      <div className="big-logo" style={avatarStyle()}>{avatarText()}</div>
      <h2>{short} OS</h2>
      <p>Version 1.0</p>
      <dl className="selectable">
        <dt>Owner</dt><dd>{SITE.name}</dd>
        <dt>Role</dt><dd>{SITE.title}</dd>
        <dt>Based in</dt><dd>{SITE.location}</dd>
        <dt>Display</dt><dd>{screen.width}×{screen.height}</dd>
        <dt>Memory</dt><dd>Plenty of ideas</dd>
      </dl>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn ghost" data-open="notes" data-arg="0">More Info…</button>
        <button className="btn" data-open="messages">Contact</button>
      </div>
    </div>
  );
}
