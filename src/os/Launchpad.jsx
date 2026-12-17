import { useEffect, useRef, useState } from "react";
import { APPS } from "../apps/meta";
import { SVG, Svg, iconHTML } from "../lib/icons";
import { PROTECTED, useOS } from "./OS";
import { useReorder, wiggleVars } from "./useReorder";
import { isRealRightClick, notePress } from "../lib/util";
import "./appedit.css";

const X_ICON = <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2L2 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>;

/* ---------------------------------------------------------------- launchpad */
export function Launchpad() {
  const os = useOS();
  const [q, setQ] = useState("");
  const [closing, setClosing] = useState(false);
  const [editOn, setEditOn] = useState(false); // edit mode (hold, drag, menu)
  const [alt, setAlt] = useState(false); // Option / Alt held down: edit mode while held
  const editing = editOn || alt;
  useEffect(() => {
    if (os.launchpad) { setQ(""); setClosing(false); }
    else { setEditOn(false); setAlt(false); }
  }, [os.launchpad]);

  const query = q.trim().toLowerCase();
  const list0 = os.launchList.filter((k) => APPS[k].name.toLowerCase().includes(query));
  const { list, dragId, dropId, onDown, cellRef, gridRef } = useReorder({
    ids: list0, editing, setEditing: setEditOn,
    canReorder: !query && list0.length > 1,
    onCommit: (order) => os.setLaunchOrder(order),
  });

  const exitEdit = () => { setEditOn(false); setAlt(false); };
  const lastType = useRef("mouse"); // a touch long-press also fires contextmenu: ignore that one
  const live = useRef(null);
  live.current = { editing, menu: os.menu, alert: os.alertBox, setMenu: os.setMenu, exitEdit };

  // Option/Alt shows edit mode while held. In edit mode Esc only leaves edit mode
  // (captured before the system's Esc handler, which would close Launchpad).
  useEffect(() => {
    if (!os.launchpad) return;
    const down = (e) => {
      const L = live.current;
      if (e.key === "Alt") { e.preventDefault(); setAlt(true); return; }
      if (e.key === "Escape" && L.editing && !L.alert) {
        e.stopPropagation(); e.preventDefault();
        if (L.menu) L.setMenu(null); else L.exitEdit();
      }
    };
    const up = (e) => { if (e.key === "Alt") { e.preventDefault(); setAlt(false); } };
    const blur = () => setAlt(false);
    addEventListener("keydown", down, true);
    addEventListener("keyup", up, true);
    addEventListener("blur", blur);
    return () => { removeEventListener("keydown", down, true); removeEventListener("keyup", up, true); removeEventListener("blur", blur); };
  }, [os.launchpad]);

  if (!os.launchpad) return null;
  /** Apps that open a website (LinkedIn, Facebook…) must open during the click itself, or the browser blocks the new tab. */
  const launch = (k) => {
    const act = APPS[k]?.action;
    if (act && act !== "launchpad") { os.open(k); close(); }
    else close(() => os.open(k));
  };
  const close = (then) => { setClosing(true); setTimeout(() => { setClosing(false); os.setLaunchpad(false); then && then(); }, 180); };

  const editItem = () => (editing ? { label: "Done Editing", act: exitEdit } : { label: "Edit Apps", act: () => setEditOn(true) });
  const appMenu = (e, k) => {
    e.preventDefault();
    e.stopPropagation();
    if (dragId) return;
    const prot = PROTECTED.has(k), docked = os.inDock(k);
    os.setMenu({
      key: "ctx", x: e.clientX, y: e.clientY,
      items: [
        { label: "Open", act: () => launch(k) },
        { sep: 1 },
        ...(!docked ? [{ label: "Add to Dock", act: () => os.addToDock(k) }] : prot ? [] : [{ label: "Remove from Dock", act: () => os.removeFromDock(k) }]),
        ...(prot ? [] : [{ label: "Delete App…", act: () => os.askUninstall(k) }]),
        { sep: 1 },
        editItem(),
      ].filter((it, i, a) => !it.sep || (a[i - 1] && !a[i - 1].sep)),
    });
  };

  return (
    <div
      className={"launchpad" + (closing ? " out" : "") + (editing ? " ae-edit" : "")}
      onPointerDownCapture={(e) => { lastType.current = e.pointerType; notePress(e); }}
      onPointerDown={(e) => {
        if (e.button !== 0 || os.menu) return;
        if (e.target === e.currentTarget || e.target.classList.contains("lp-grid")) { if (editing) exitEdit(); else close(); }
      }}
      onContextMenu={(e) => {
        if (e.target.closest("input")) return;
        e.preventDefault();
        if (!isRealRightClick()) return;
        os.setMenu({ key: "ctx", x: e.clientX, y: e.clientY, items: [editItem()] });
      }}
    >
      <div className="lp-search">
        <Svg html={SVG.search} />
        <input autoFocus placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search apps"
          onKeyDown={(e) => { if (e.key === "Enter" && list[0]) launch(list[0]); }} />
      </div>
      {editing && <button className="ae-done" onClick={exitEdit}>Done</button>}
      <div className="lp-grid" ref={gridRef}>
        {list.map((k, i) => (
          <div key={k} ref={cellRef(k)} style={wiggleVars(k)}
            className={"ae-cell" + (dragId === k ? " ae-dragging" : "") + (dropId === k ? " ae-dropping" : "")}
            onPointerDown={(e) => onDown(e, k)}
            onContextMenu={(e) => { if (!isRealRightClick()) { e.preventDefault(); e.stopPropagation(); return; } appMenu(e, k); }}
            onDragStart={(e) => e.preventDefault()}>
            <div className="ae-wig">
              <button className="lp-app" style={{ animationDelay: Math.min(i, 20) * 12 + "ms" }} onClick={() => { if (!editing) launch(k); }}>
                <span className="lp-icon" dangerouslySetInnerHTML={{ __html: iconHTML(k) }} />
                <span className="ae-name">{APPS[k].name}</span>
              </button>
              {!PROTECTED.has(k) && (
                <button className="ae-x" aria-label={`Delete ${APPS[k].name}`} tabIndex={editing ? 0 : -1}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => { e.stopPropagation(); if (editing) os.askUninstall(k); }}>{X_ICON}</button>
              )}
            </div>
          </div>
        ))}
        {!list.length && <div className="lp-empty">No Results</div>}
      </div>
      <div className="lp-dots"><span className="on" /></div>
    </div>
  );
}
