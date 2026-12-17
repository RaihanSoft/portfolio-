import { useState } from "react";
import SITE from "../content";
import { APPS, short } from "./meta";
import { useOS } from "../os/OS";
import { avatarStyle, avatarText, docIcon, iconHTML } from "../lib/icons";

export function Trash() {
  const os = useOS();
  const [items, setItems] = useState(() => SITE.trash || []);
  const apps = os.apps.removed.filter((id) => APPS[id]);
  const emptyTrash = () => os.setAlert({
    icon: iconHTML("trash"), title: "Are you sure you want to permanently erase the items in the Trash?",
    text: "You can't undo this action. Deleted apps stay here so you can always put them back.",
    okLabel: "Empty Trash", danger: true, ok: () => setItems([]),
  });
  return (
    <div className="main">
      <div className="toolbar">
        <h3>Trash</h3>
        {apps.length > 0 && <button className="tbtn" onClick={os.reinstallAll}>Put Back All</button>}
        <button className="tbtn" disabled={!items.length} onClick={emptyTrash}>Empty</button>
      </div>
      <div className="scroll">
        {apps.length > 0 && (
          <>
            <h4 className="set-h trash-h">Deleted Apps</h4>
            <div className="f-grid">
              {apps.map((id) => (
                <div key={id} className="f-item trash-app" onDoubleClick={() => os.reinstall(id)}>
                  <div className="fi-img" dangerouslySetInnerHTML={{ __html: iconHTML(id) }} />
                  <span>{APPS[id].name}</span>
                  <button className="btn small" onClick={() => os.reinstall(id)}>Put Back</button>
                </div>
              ))}
            </div>
          </>
        )}
        {items.length > 0 && (
          <>
            {apps.length > 0 && <h4 className="set-h trash-h">Files</h4>}
            <div className="f-grid">
              {items.map((n) => (
                <div key={n} className="f-item">
                  <div className="fi-img" dangerouslySetInnerHTML={{ __html: docIcon(n.split(".").pop().toUpperCase().slice(0, 4), "#8e8e93") }} />
                  <span>{n}</span>
                </div>
              ))}
            </div>
          </>
        )}
        {!items.length && !apps.length && <div className="empty">Trash is empty</div>}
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
