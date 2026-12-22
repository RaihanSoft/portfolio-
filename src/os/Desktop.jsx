import { useEffect, useLayoutEffect, useRef, useState } from "react";
import SITE from "../content";
import { APPS, DESK, DOCK, links, notes, projects, experience } from "../apps/meta";
import { FOLDER, ITEM_COLORS, SVG, Svg, WALLS, folderIcon, avatarStyle, avatarText, iconHTML, initial, letterIconHTML } from "../lib/icons";
import { htmlToText, isRealRightClick, notePress, openProps, shortTime, store, useClock } from "../lib/util";
import { PROTECTED, playChime, useOS } from "./OS";
import { PhoneWidgets } from "./Widgets";
import { media, useNowPlaying } from "../lib/media";

const PLAY = '<svg viewBox="0 0 20 20"><path d="M6 4l10 6-10 6z" fill="currentColor"/></svg>';
const PAUSE = '<svg viewBox="0 0 20 20"><path d="M5.5 4h3v12h-3zM11.5 4h3v12h-3z" fill="currentColor"/></svg>';
const NEXT = '<svg viewBox="0 0 20 20"><path d="M4 4l8 6-8 6zM13 4h2.5v12H13z" fill="currentColor"/></svg>';
const PREV = '<svg viewBox="0 0 20 20"><path d="M16 4l-8 6 8 6zM4.5 4H7v12H4.5z" fill="currentColor"/></svg>';
const BELL = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M10 2.8a4.6 4.6 0 0 0-4.6 4.6v3.1L4 13.3h12l-1.4-2.8V7.4A4.6 4.6 0 0 0 10 2.8z"/><path d="M8.2 15.6a1.9 1.9 0 0 0 3.6 0" stroke-linecap="round"/></svg>';
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "now" : m < 60 ? m + "m ago" : Math.round(m / 60) + "h ago"; };

/** "Now Playing" card for a media app: art, title, and play/pause/next that work while the app is minimised. */
function NowPlayingCard({ m, os }) {
  return (
    <div className="widget np-card">
      <h4>Now Playing · {APPS[m.app]?.name}</h4>
      <div className="np-row">
        <button className="np-art" style={m.art ? { backgroundImage: `url("${m.art}")` } : undefined} onClick={() => { os.setNc(false); os.open(m.app); }} aria-label={`Open ${APPS[m.app]?.name}`}
          dangerouslySetInnerHTML={{ __html: m.art ? "" : iconHTML(m.app) }} />
        <div className="np-t"><b>{m.title}</b><small>{m.sub}</small></div>
      </div>
      <div className="np-ctl">
        {media.has(m.app, "prev") && <button aria-label="Previous" onClick={() => media.run(m.app, "prev")}><Svg html={PREV} /></button>}
        <button className="big" aria-label={m.playing ? "Pause" : "Play"} onClick={() => media.run(m.app, "toggle")}><Svg html={m.playing ? PAUSE : PLAY} /></button>
        {media.has(m.app, "next") && <button aria-label="Next" onClick={() => media.run(m.app, "next")}><Svg html={NEXT} /></button>}
      </div>
    </div>
  );
}

/**
 * A tab on the right edge of the screen. It appears while music or a video keeps playing in a
 * minimised window, or when there are notifications you haven't seen; click it for Notification Centre.
 */
export function SidePeek() {
  const os = useOS();
  const now = useNowPlaying();
  if (os.phase !== "desk" || os.nc || os.isPhone) return null;
  const hiddenApp = (id) => { const w = os.wins.find((x) => x.id === id && !x.closing); return !w || w.min; };
  const m = Object.values(now).find((x) => x.playing && hiddenApp(x.app));
  if (!m && !os.unread) return null;
  return (
    <div className="np-peek widget" role="button" tabIndex={0} aria-label="Open Notification Centre"
      onClick={() => os.setNc(true)} onKeyDown={(e) => e.key === "Enter" && os.setNc(true)}>
      {m ? (
        <>
          <span className="np-mini-art" style={m.art ? { backgroundImage: `url("${m.art}")` } : undefined} dangerouslySetInnerHTML={{ __html: m.art ? "" : iconHTML(m.app) }} />
          <span className="np-peek-t"><b>{m.title}</b><small>{APPS[m.app]?.name}</small></span>
          <span className="np-eq" aria-hidden="true"><i /><i /><i /></span>
        </>
      ) : <span className="np-bell"><Svg html={BELL} /></span>}
      {os.unread > 0 && <span className="np-badge">{os.unread}</span>}
    </div>
  );
}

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
        { label: "Change Wallpaper…", act: () => os.open("settings", "wallpaper") },
        { label: "Edit Widgets…", act: () => dispatchEvent(new Event("pos:edit-widgets")) },
        { label: "Clean Up", act: () => dispatchEvent(new Event("pos:desk-clean-up")) },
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
// Icons sit on a grid counted from the top-right corner (like macOS), so they stay put when the window resizes.
const CELL_W = 100, CELL_H = 112, EDGE = 14;
const deskTop = () => (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--mb-h")) || 28) + EDGE;
const cellPos = (c) => ({ left: innerWidth - EDGE - CELL_W * (c.col + 1), top: deskTop() + CELL_H * c.row });
const maxRows = () => Math.max(1, Math.floor((innerHeight - deskTop() - 90) / CELL_H));
const keyOf = (d) => d.label; // stable id for each desktop item
/** Saved per item: { col, row, color, name } */
const loadDesk = () => store.get("desk", {});

export function DesktopIcons() {
  const os = useOS();
  const [sel, setSel] = useState(-1);
  const [meta, setMetaState] = useState(loadDesk);
  const [renaming, setRenaming] = useState(null);
  const [dragging, setDragging] = useState(-1);
  const [ghost, setGhost] = useState(null); // the slot a dragged icon will land in
  const els = useRef([]);
  const flip = useRef(null);
  const setMenuNull = () => os.setMenu(null);
  useLayoutEffect(() => {
    const f = flip.current, el = f && els.current[f.i];
    if (!el) return;
    flip.current = null;
    el.style.transition = "none";
    el.style.transform = `translate3d(${f.x}px, ${f.y}px, 0) scale(1.06)`;
    el.getBoundingClientRect(); // apply that start point before animating
    el.style.transition = "transform .32s cubic-bezier(.2,.85,.25,1)";
    el.style.transform = "";
    const done = () => { el.style.transition = ""; el.removeEventListener("transitionend", done); };
    el.addEventListener("transitionend", done);
    setTimeout(done, 400);
  });
  const [, setVw] = useState(0);
  const justDragged = useRef(false);
  const wasSel = useRef(false); // was the icon already selected when it was pressed?
  const renameT = useRef(0);
  // Like a Mac: with an icon selected, Return (or F2) renames it.
  useEffect(() => {
    const key = (e) => {
      if (sel < 0 || renaming != null || (e.key !== "Enter" && e.key !== "F2")) return;
      const t = document.activeElement;
      if (t && t !== document.body) return; // a focused icon handles its own keys
      e.preventDefault();
      setRenaming(sel);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [sel, renaming]);
  const setMeta = (fn) => setMetaState((m) => { const n = typeof fn === "function" ? fn(m) : fn; store.set("desk", n); return n; });

  useEffect(() => {
    const clear = (e) => { if (!e.target.closest(".desk-icon")) setSel(-1); };
    const resize = () => setVw(innerWidth + innerHeight);
    const cleanUp = () => setMeta((m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, { ...v, col: undefined, row: undefined }])));
    document.addEventListener("pointerdown", clear);
    addEventListener("resize", resize);
    addEventListener("pos:desk-clean-up", cleanUp);
    return () => { document.removeEventListener("pointerdown", clear); removeEventListener("resize", resize); removeEventListener("pos:desk-clean-up", cleanUp); };
  }, []);
  if (!os.prefs.desktopIcons) return null;

  // Where each item is: its saved cell, or the next free one going down the right-hand column.
  const rows = maxRows();
  const cells = [];
  const taken = new Set();
  DESK.forEach((d) => { const m = meta[keyOf(d)]; if (m && m.col != null) taken.add(m.col + ":" + Math.min(m.row, rows - 1)); });
  let next = 0;
  DESK.forEach((d, i) => {
    const m = meta[keyOf(d)];
    if (m && m.col != null) { cells[i] = { col: m.col, row: Math.min(m.row, rows - 1) }; return; }
    while (taken.has(Math.floor(next / rows) + ":" + (next % rows))) next++;
    cells[i] = { col: Math.floor(next / rows), row: next % rows };
    taken.add(cells[i].col + ":" + cells[i].row);
    next++;
  });

  const nameOf = (d) => meta[keyOf(d)]?.name || d.label;
  const isFolder = (d) => d.icon === FOLDER;
  const iconOf = (d) => { const c = meta[keyOf(d)]?.color; return isFolder(d) ? folderIcon(c || os.prefs.folderColor) : d.icon; };
  const patch = (d, v) => setMeta((m) => ({ ...m, [keyOf(d)]: { ...m[keyOf(d)], ...v } }));

  /*
   * Drag an icon anywhere. The icon follows the pointer on every animation frame (no re-render), a faint slot shows
   * where it will land, and on release it glides from where it was dropped into that slot. An icon already in the
   * slot swaps places with it.
   */
  const targetCell = (left, top) => {
    const maxCol = Math.max(0, Math.floor((innerWidth - EDGE * 2) / CELL_W) - 1);
    return {
      col: Math.max(0, Math.min(maxCol, Math.round((innerWidth - EDGE - CELL_W - left) / CELL_W))),
      row: Math.max(0, Math.min(rows - 1, Math.round((top - deskTop()) / CELL_H))),
    };
  };
  const onPointerDown = (e, i) => {
    notePress(e);
    wasSel.current = sel === i;
    if (e.button !== 0 || renaming === i) return;
    const el = els.current[i];
    if (!el) return;
    const sx = e.clientX, sy = e.clientY, from = cellPos(cells[i]);
    let moved = false, raf = 0, dx = 0, dy = 0, slot = null;
    const paint = () => {
      raf = 0;
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.06)`;
      const c = targetCell(from.left + dx, from.top + dy);
      if (!slot || slot.col !== c.col || slot.row !== c.row) { slot = c; setGhost(c); }
    };
    const move = (m) => {
      dx = m.clientX - sx; dy = m.clientY - sy;
      if (!moved) {
        if (Math.hypot(dx, dy) < 4) return;
        moved = true;
        el.style.transition = "none";
        setDragging(i);
        setMenuNull();
      }
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const up = () => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
      cancelAnimationFrame(raf);
      if (!moved) return;
      justDragged.current = true;
      setTimeout(() => { justDragged.current = false; }, 0);
      const { col, row } = targetCell(from.left + dx, from.top + dy);
      const to = cellPos({ col, row });
      // after React moves the icon to its new slot, start it where it was dropped and let it glide in
      flip.current = { i, x: from.left + dx - to.left, y: from.top + dy - to.top };
      const other = cells.findIndex((c, j) => j !== i && c.col === col && c.row === row);
      setMeta((mm) => {
        const n = { ...mm, [keyOf(DESK[i])]: { ...mm[keyOf(DESK[i])], col, row } };
        if (other >= 0) n[keyOf(DESK[other])] = { ...mm[keyOf(DESK[other])], ...cells[i] };
        return n;
      });
      setDragging(-1);
      setGhost(null);
      setSel(i);
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
  };

  const onContextMenu = (e, i) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isRealRightClick()) return;
    const d = DESK[i], m = meta[keyOf(d)] || {};
    setSel(i);
    os.setMenu({
      key: "ctx", x: e.clientX, y: e.clientY,
      items: [
        { label: "Open", act: () => os.open(...d.open) },
        { sep: 1 },
        { label: "Rename", act: () => setRenaming(i) },
        { label: isFolder(d) ? "Folder Colour:" : "Tags:", disabled: true },
        {
          swatches: [
            ...Object.entries(ITEM_COLORS).map(([k, c]) => ({ key: k, color: c.dot, label: c.name, on: m.color === k, act: () => patch(d, { color: m.color === k ? undefined : k }) })),
            { key: "none", none: true, color: "transparent", label: "No colour", on: !m.color, act: () => patch(d, { color: undefined }) },
          ],
        },
        { sep: 1 },
        ...(isFolder(d) ? [{ label: "Colour All Folders…", act: () => os.open("settings", "appearance") }] : []),
        { label: "Reset Name & Colour", disabled: !m.name && !m.color, act: () => patch(d, { name: undefined, color: undefined }) },
        { label: "Clean Up", act: () => dispatchEvent(new Event("pos:desk-clean-up")) },
      ],
    });
  };

  return (
    <div id="desk-icons">
      {ghost && <div className="desk-ghost" style={cellPos(ghost)} />}
      {DESK.map((d, i) => {
        const p = cellPos(cells[i]), m = meta[keyOf(d)] || {}, isDragging = dragging === i;
        return (
          <button key={keyOf(d)} className={"desk-icon" + (sel === i ? " sel" : "") + (isDragging ? " dragging" : "")}
            ref={(n) => { els.current[i] = n; }} style={{ left: p.left, top: p.top }}
            onPointerDown={(e) => onPointerDown(e, i)} onContextMenu={(e) => onContextMenu(e, i)}
            {...openProps(() => { clearTimeout(renameT.current); if (justDragged.current || renaming === i) return; setSel(-1); os.open(...d.open); }, () => { if (!justDragged.current) setSel(i); })}
            onKeyDown={(e) => {
              if (renaming === i) return;
              // like Finder: Return renames, Cmd/Ctrl+O or Cmd/Ctrl+Down opens
              if (e.key === "Enter" || e.key === "F2") { e.preventDefault(); e.stopPropagation(); setSel(i); setRenaming(i); }
              else if ((e.metaKey || e.ctrlKey) && (e.key === "o" || e.key === "O" || e.key === "ArrowDown")) { e.preventDefault(); e.stopPropagation(); setSel(-1); os.open(...d.open); }
            }}>
            <div className="di-img" dangerouslySetInnerHTML={{ __html: iconOf(d) }} />
            {renaming === i ? (
              <input className="di-rename" autoFocus defaultValue={nameOf(d)} aria-label="New name"
                onFocus={(e) => { const v = e.target.value, dot = v.lastIndexOf("."); e.target.setSelectionRange(0, dot > 0 && !isFolder(d) ? dot : v.length); }}
                onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") { const v = e.target.value.trim(); patch(d, { name: v && v !== d.label ? v : undefined }); setRenaming(null); }
                  if (e.key === "Escape") setRenaming(null);
                }}
                onBlur={(e) => { const v = e.target.value.trim(); patch(d, { name: v && v !== d.label ? v : undefined }); setRenaming(null); }} />
            ) : (
              <span className="di-label" onClick={() => {
                // click the name of an already-selected icon, then wait (no double-click) = rename, like Finder
                clearTimeout(renameT.current);
                if (wasSel.current && !justDragged.current) renameT.current = setTimeout(() => setRenaming(i), 550);
              }}>{m.color && !isFolder(d) && <i className="di-tag" style={{ background: ITEM_COLORS[m.color]?.dot }} />}{nameOf(d)}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- dock */
const SEP_W = 11;
/** Icon size: the size chosen in Settings, shrunk if the screen is too narrow to fit them all. */
const fitSize = (wanted, apps, seps) => Math.max(30, Math.min(wanted, Math.floor((innerWidth - 60 - seps * SEP_W) / Math.max(1, apps) - 6)));
/** Finder always stays first and the Trash last; everything else can be dragged around. */
const FIXED = new Set(["finder", "trash"]);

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
  const [drag, setDrag] = useState(null); // while dragging an icon: { id, order, out }
  const dragRef = useRef(null);
  const flip = useRef(null); // icon positions before a reorder, to animate them to their new place
  const suppressClick = useRef(false);
  const [, setVw] = useState(0);
  const [shown, setShown] = useState(!p.dockAutohide);
  const hideTimer = useRef(0);

  const list = drag ? drag.order : os.dockList;
  const nApps = list.filter((x) => x !== "|").length;
  const size = fitSize(p.dockSize, nApps, list.length - nApps);
  const orderKey = list.join(",");

  useEffect(() => {
    const f = () => setVw(innerWidth);
    addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, []);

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
      if (dragRef.current) return;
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
  }, [size, orderKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // FLIP: icons that moved because of a reorder slide smoothly to their new place.
  useLayoutEffect(() => {
    const before = flip.current;
    flip.current = null;
    if (!before || !ref.current) return;
    ref.current.querySelectorAll("[data-key]").forEach((el) => {
      const old = before.get(el.dataset.key);
      if (old === undefined) return;
      const dx = old - el.getBoundingClientRect().left;
      if (Math.abs(dx) > 0.5) el.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.85,.25,1)" });
    });
  }, [orderKey]);
  const snapshot = () => {
    const m = new Map();
    ref.current?.querySelectorAll("[data-key]").forEach((el) => m.set(el.dataset.key, el.getBoundingClientRect().left));
    flip.current = m;
  };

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
  const unmagnify = () => {
    mouseX.current = null;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    ref.current?.classList.remove("magnify");
    if (ref.current) items().forEach((it) => it.style.setProperty("--s", 1));
  };
  const onMouseMove = (e) => {
    clearTimeout(hideTimer.current);
    if (dragRef.current?.started || !base.current || maxRef.current <= 1) return;
    ref.current.classList.add("magnify");
    mouseX.current = e.clientX;
    if (!frame.current) frame.current = requestAnimationFrame(apply);
  };
  const onMouseLeave = () => {
    unmagnify();
    if (p.dockAutohide && !dragRef.current) hideTimer.current = setTimeout(() => setShown(false), 500);
  };

  /* ---------- drag to rearrange, drag out to remove */
  const onPointerDown = (e) => {
    notePress(e);
    downItem.current = e.target.closest(".dock-item");
    const it = downItem.current;
    if (e.button !== 0 || os.isPhone || !it || FIXED.has(it.dataset.app)) return;
    const st = { id: it.dataset.app, x0: e.clientX, y0: e.clientY, started: false, out: false, ghost: null, ox: 0, oy: 0, order: os.dockList };
    dragRef.current = st;
    const move = (m) => {
      if (!st.started) {
        if (Math.hypot(m.clientX - st.x0, m.clientY - st.y0) < 6) return;
        startDrag(st, it);
      }
      dragMove(st, m);
    };
    const up = () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      if (st.started) endDrag(st);
      else dragRef.current = null;
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
  };
  function startDrag(st, it) {
    st.started = true;
    unmagnify();
    os.setMenu(null);
    const r = it.querySelector(".dock-icon").getBoundingClientRect();
    st.ox = st.x0 - r.left; st.oy = st.y0 - r.top;
    const g = document.createElement("div");
    g.className = "dock-ghost";
    g.innerHTML = iconHTML(st.id) + '<span class="dg-label">Remove</span>';
    Object.assign(g.style, { width: r.width + "px", height: r.height + "px", transform: `translate(${r.left}px,${r.top}px)` });
    document.body.appendChild(g);
    st.ghost = g;
    setDrag({ id: st.id, order: st.order, out: false });
  }
  function dragMove(st, m) {
    const g = st.ghost, dock = ref.current;
    g.style.transform = `translate(${m.clientX - st.ox}px,${m.clientY - st.oy}px) scale(1.12)`;
    const dr = dock.getBoundingClientRect();
    const out = !PROTECTED.has(st.id) && m.clientY < dr.top - 46;
    g.classList.toggle("remove", out);
    // Where would it drop? Count the resting icons (not the dragged one) whose centre is left of the pointer.
    const without = st.order.filter((x) => x !== st.id);
    let next;
    if (out) next = tidy(without);
    else {
      const px = m.clientX - dr.left;
      const els = [...dock.querySelectorAll("[data-key]")].filter((el) => el.dataset.key !== st.id);
      const centers = new Map(els.map((el) => [el.dataset.key, el.offsetLeft + el.offsetWidth / 2]));
      const vis = without.map((k, i) => (k === "|" ? "|" + i : k));
      let idx = vis.filter((k) => (centers.get(k) ?? Infinity) < px).length;
      const min = without[0] === "finder" ? 1 : 0;
      let max = without.lastIndexOf("trash");
      if (max < 0) max = without.length; else if (without[max - 1] === "|") max--;
      idx = Math.max(min, Math.min(max, idx));
      next = [...without.slice(0, idx), st.id, ...without.slice(idx)];
    }
    if (next.join(",") !== st.order.join(",") || out !== st.out) {
      snapshot();
      st.order = next;
      st.out = out;
      setDrag({ id: st.id, order: next, out });
    }
  }
  function endDrag(st) {
    const g = st.ghost;
    suppressClick.current = true;
    setTimeout(() => { suppressClick.current = false; }, 0);
    if (st.out) {
      // Poof: the icon vanishes in a little cloud and the Dock closes the gap.
      g.classList.add("poof");
      setTimeout(() => g.remove(), 420);
      os.removeFromDock(st.id);
      setDrag(null);
      dragRef.current = null;
      return;
    }
    os.setDockOrder(st.order);
    // Glide the icon into its new slot, then show the real one again.
    const slot = ref.current.querySelector(`.dock-item[data-app="${st.id}"] .dock-icon`)?.getBoundingClientRect();
    const land = () => { g.remove(); setDrag(null); dragRef.current = null; };
    if (!slot) { land(); return; }
    const a = g.animate([{ transform: g.style.transform }, { transform: `translate(${slot.left}px,${slot.top}px) scale(1)` }], { duration: 220, easing: "cubic-bezier(.2,.85,.25,1)", fill: "forwards" });
    a.onfinish = land;
  }

  // Icons resize under the cursor, so remember what was pressed in case the release lands elsewhere.
  const onClick = (e) => {
    const b = e.target.closest(".dock-item") || downItem.current;
    downItem.current = null;
    if (!b || suppressClick.current || dragRef.current?.started) return;
    const id = b.dataset.app;
    if (os.wins.some((w) => w.id === id && !w.closing)) os.restore(id);
    else os.open(id);
  };

  /* ---------- right-click menu */
  const running = new Set(os.wins.filter((w) => !w.closing).map((w) => w.id));
  const onContextMenu = (e) => {
    const b = e.target.closest(".dock-item");
    if (!b) return;
    e.preventDefault();
    if (!isRealRightClick()) return; // a left press should open the app, never the menu
    unmagnify();
    const id = b.dataset.app, app = APPS[id], isRunning = running.has(id);
    const menu = [];
    if (id === "trash") {
      menu.push({ label: "Open", act: () => os.open("trash") });
      if (os.apps.removed.length) menu.push({ sep: 1 }, { label: "Put Back All Apps", act: os.reinstallAll });
    } else {
      menu.push({ label: isRunning ? "Show" : "Open", act: () => (isRunning ? os.restore(id) : os.open(id)) });
      if (id === "finder") menu.push({ label: "New Finder Window", act: () => os.open("finder") });
      if (!PROTECTED.has(id)) {
        menu.push({ sep: 1 }, { label: "Remove from Dock", act: () => os.removeFromDock(id) }, { label: `Delete “${app.name}”…`, act: () => os.askUninstall(id) });
      }
      if (isRunning && !app.action) menu.push({ sep: 1 }, { label: "Quit", act: () => os.close(id) });
    }
    const r = b.getBoundingClientRect();
    const h = menu.reduce((s, m) => s + (m.sep ? 11 : 26), 12);
    os.setMenu({ key: "ctx", x: r.left + r.width / 2 - 100, y: r.top - h - 10, items: menu });
  };

  const cls = ["dock", p.dockAutohide && "autohide", p.dockAutohide && !shown && !drag && "hidden", !p.dockIndicators && "no-dots", drag && "dragging"].filter(Boolean).join(" ");

  return (
    <nav className={cls} id="dock" ref={ref} style={{ "--base": size + "px" }} onMouseMove={onMouseMove} onMouseLeave={onMouseLeave}
      onPointerDown={onPointerDown} onClick={onClick} onContextMenu={onContextMenu}>
      {list.map((id, i) => id === "|" ? <div key={"sep" + i} data-key={"|" + i} className="dock-sep" /> : (
        <button key={id} data-key={id} className={"dock-item" + (running.has(id) ? " running" : "") + (drag?.id === id ? " placeholder" : "")} data-app={id} aria-label={APPS[id].name}>
          <span className="dock-icon" dangerouslySetInnerHTML={{ __html: iconHTML(id) }} />
          <span className="tip">{APPS[id].name}</span>
          <span className="dot" />
        </button>
      ))}
    </nav>
  );
}
/** Same clean-up as the OS uses: no separators at the ends or next to each other. */
function tidy(list) {
  const out = [];
  for (const id of list) if (id !== "|" || (out.length && out[out.length - 1] !== "|")) out.push(id);
  while (out[out.length - 1] === "|") out.pop();
  return out;
}

/* ---------------------------------------------------------------- alert */
/** A macOS-style confirmation sheet (used before deleting apps or emptying the Trash). */
export function Alert() {
  const os = useOS();
  const a = os.alertBox;
  const cancel = useRef(null);
  useEffect(() => {
    if (!a) return;
    cancel.current?.focus();
    const f = (e) => { if (e.key === "Escape") { e.stopPropagation(); os.setAlert(null); } };
    addEventListener("keydown", f, true);
    return () => removeEventListener("keydown", f, true);
  }, [a]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!a) return null;
  const done = (ok) => { os.setAlert(null); if (ok) a.ok?.(); };
  return (
    <div className="alert-back" onPointerDown={(e) => { if (e.target === e.currentTarget) done(false); }}>
      <div className="alert" role="alertdialog" aria-modal="true" aria-labelledby="alert-t" aria-describedby="alert-d">
        {a.icon && <div className="alert-ic" dangerouslySetInnerHTML={{ __html: a.icon }} />}
        <b id="alert-t">{a.title}</b>
        {a.text && <p id="alert-d">{a.text}</p>}
        <div className="alert-btns">
          <button ref={cancel} className="btn ghost" onClick={() => done(false)}>Cancel</button>
          <button className={"btn" + (a.danger ? " btn-danger" : "")} onClick={() => done(true)}>{a.okLabel || "OK"}</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- notification centre */
export function NotificationCentre() {
  const os = useOS();
  const ref = useRef(null);
  const now = useNowPlaying();
  useEffect(() => {
    if (!os.nc) return;
    const f = (e) => { if (!ref.current?.contains(e.target) && !e.target.closest("#clock, .np-peek")) os.setNc(false); };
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
      {Object.values(now).map((m) => <NowPlayingCard key={m.app} m={m} os={os} />)}
      {os.notifs.length > 0 && (
        <div className="nc-list">
          <div className="nc-list-h"><b>Notifications</b><button onClick={os.clearNotifs}>Clear All</button></div>
          {os.notifs.map((n) => (
            <div key={n.id} className="widget nc-note">
              <span className="ti" dangerouslySetInnerHTML={{ __html: n.icon }} />
              <div><b>{n.title}</b><small>{n.text}</small></div>
              <time>{ago(n.t)}</time>
              <button className="nc-x" aria-label="Dismiss" onClick={() => os.dismissNotif(n.id)}><Svg html={SVG.x} /></button>
            </div>
          ))}
        </div>
      )}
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
    ...Object.entries(APPS).filter(([k]) => k !== "about" && os.isInstalled(k)).map(([k, a]) => ({ group: "Applications", label: a.name, icon: iconHTML(k), go: () => os.open(k) })),
    ...notes.map((n, i) => ({ group: "Notes", label: n.title.replace(/^\W+\s*/u, ""), sub: "Notes", icon: iconHTML("notes"), go: () => os.open("notes", i), text: htmlToText(n.html) })),
    ...projects.map((p, i) => ({ group: "Projects", label: p.title, sub: p.category, icon: iconHTML("photos"), go: () => os.open("photos", i), text: p.summary })),
    ...experience.map((x, i) => ({ group: "Experience", label: `${x.role} · ${x.company}`, sub: x.period, icon: `<div style="width:100%;height:100%">${folderIcon(os.prefs.folderColor)}</div>`, go: () => os.open("finder", "exp:" + i), text: x.bullets.join(" ") })),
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
