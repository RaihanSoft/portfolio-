import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { APPS } from "../apps/meta";
import { APP_COMPONENTS } from "../apps";
import { SVG, Svg } from "../lib/icons";
import { useOS } from "./OS";
import { dockTarget, genie, prefersReducedMotion } from "../lib/genie";
import { TILE_EVENT, arrange, dropZone, hidePreview, showPreview, tileRect } from "../lib/tiling";

const MB = 28;
export const WinCtx = createContext(null);
export const useWin = () => useContext(WinCtx);

/**
 * On a phone the window's "‹ Back" button first asks the app: the handler
 * returns true if it went back inside the app, false to close the window.
 */
export function useBack(label, handler) {
  const w = useWin();
  useEffect(() => {
    w.backRef.current = handler;
    w.setBackLabel(label);
  });
}

export default function Window({ win }) {
  const os = useOS();
  const app = APPS[win.id];
  const Comp = APP_COMPONENTS[win.id];
  const el = useRef(null);
  const active = os.activeId === win.id;
  const [title, setTitle] = useState(app.title ?? app.name);
  const [backLabel, setBackLabel] = useState("Home");
  const [noanim, setNoanim] = useState(false);
  const [tiled, setTiled] = useState(null); // "left" | "right" | "fill" | … while tiled
  const tiledRef = useRef(null);
  tiledRef.current = tiled;
  const [tileMenu, setTileMenu] = useState(null); // green-button popover position
  const tmTimer = useRef(0);
  const backRef = useRef(null);
  const prevRect = useRef(null);
  const wasMin = useRef(false);
  const animTok = useRef(0);
  // The magic-lamp effect is used on desktop unless Settings picked Scale or the system asks for less motion.
  const genieOn = () => !os.isPhone && !os.prefs.lowPower && os.prefs.winEffect !== "scale" && !prefersReducedMotion();
  const genieClose = win.closing && genieOn();

  // Starting size and position (kept on the DOM node so dragging stays smooth).
  useLayoutEffect(() => {
    const vw = innerWidth, vh = innerHeight;
    const W = Math.min(app.w, vw - 40), H = Math.min(app.h, vh - MB - 100);
    const off = (win.cascade % 6) * 26;
    const left = Math.max(10, Math.round((vw - W) / 2 - 140 + off + (Object.keys(APPS).indexOf(win.id) % 3) * 40));
    const top = Math.max(MB + 10, Math.round((vh - H) / 2 - 50 + off));
    const e = el.current;
    Object.assign(e.style, { left: left + "px", top: top + "px", width: W + "px", height: H + "px" });
    // Open with the magic lamp: the window pours out of its dock icon.
    if (genieOn()) {
      const tok = ++animTok.current;
      e.style.animation = "none";
      const done = genie(e, dockTarget(win.id), { reverse: true, duration: 560 });
      e.style.visibility = "hidden";
      done.then(() => { if (animTok.current === tok) e.style.visibility = ""; setNoanim(true); });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Tell the app how wide its window is (data-w="m" under 760px, "s" under 560px) so layouts can adapt.
  useEffect(() => {
    const e = el.current;
    if (!e || os.isPhone || !window.ResizeObserver) { if (e) delete e.dataset.w; return; }
    const ro = new ResizeObserver(([en]) => {
      const w = en.contentRect.width, v = w < 560 ? "s" : w < 760 ? "m" : "";
      if ((e.dataset.w || "") !== v) { if (v) e.dataset.w = v; else delete e.dataset.w; }
    });
    ro.observe(e);
    return () => ro.disconnect();
  }, [os.isPhone]);

  // Minimise into the dock / restore out of it.
  useEffect(() => {
    const e = el.current;
    let t;
    // Only a real change of state starts (and so supersedes) an animation; the first run on mount must not.
    const tok = !!win.min !== wasMin.current ? ++animTok.current : animTok.current;
    if (win.min && !wasMin.current && genieOn()) {
      setNoanim(true);
      Object.assign(e.style, { transition: "", transform: "", opacity: "" });
      const done = genie(e, dockTarget(win.id));
      e.style.visibility = "hidden";
      done.then(() => { if (animTok.current === tok) { e.hidden = true; e.style.visibility = ""; } });
    } else if (!win.min && wasMin.current && genieOn()) {
      Object.assign(e.style, { transition: "", transform: "", opacity: "", visibility: "hidden" });
      e.hidden = false;
      genie(e, dockTarget(win.id), { reverse: true }).then(() => { if (animTok.current === tok) e.style.visibility = ""; });
    } else if (win.min && !wasMin.current) {
      const r = e.getBoundingClientRect();
      const d = document.querySelector(`.dock-item[data-app="${win.id}"]`)?.getBoundingClientRect() || { left: innerWidth / 2, top: innerHeight, width: 0, height: 0 };
      const dx = d.left + d.width / 2 - (r.left + r.width / 2), dy = d.top + d.height / 2 - (r.top + r.height / 2);
      setNoanim(true);
      e.style.transition = "transform .38s cubic-bezier(.4,0,.6,1), opacity .38s";
      e.style.transform = `translate(${dx}px,${dy}px) scale(.06)`;
      e.style.opacity = "0";
      t = setTimeout(() => { if (wasMin.current) e.hidden = true; }, 390);
    } else if (!win.min && wasMin.current) {
      e.hidden = false;
      void e.offsetWidth;
      e.style.transform = "";
      e.style.opacity = "";
      t = setTimeout(() => { e.style.transition = ""; }, 400);
    }
    wasMin.current = !!win.min;
    return () => clearTimeout(t);
  }, [win.min, win.id]);

  // Closing animation, then removal.
  useEffect(() => {
    if (!win.closing) return;
    const e = el.current;
    if (genieClose && !e.hidden) {
      ++animTok.current;
      const done = genie(e, dockTarget(win.id), { duration: 480 });
      e.style.visibility = "hidden";
      done.then(() => os.remove(win.key));
      return;
    }
    const t = setTimeout(() => os.remove(win.key), os.isPhone ? 250 : 160);
    return () => clearTimeout(t);
  }, [win.closing]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep windows reachable when the browser is resized.
  useEffect(() => {
    const onResize = () => {
      const e = el.current;
      const r = tiled && tileRect(tiled);
      if (r) Object.assign(e.style, px(r));
      else {
        if (e.offsetLeft > innerWidth - 80) e.style.left = Math.max(10, innerWidth - e.offsetWidth - 10) + "px";
        if (e.offsetTop > innerHeight - 60) e.style.top = MB + 10 + "px";
      }
    };
    addEventListener("resize", onResize);
    return () => removeEventListener("resize", onResize);
  }, [tiled]);

  /** Double-click the title bar or click the green button: fill the screen, or go back. */
  function toggleMax() {
    if (app.fixed || os.isPhone) return;
    applyTile(tiled === "fill" ? "restore" : "fill");
  }

  /** Move & resize like macOS window tiling. "restore" returns to the size before tiling. */
  function applyTile(kind) {
    const e = el.current;
    if (os.isPhone || !e || e.hidden || win.closing) return;
    if (kind === "restore") {
      if (!prevRect.current) return;
      // Back to the old size, kept on screen (it may have been dragged half off the edge before tiling).
      const p = prevRect.current, w = parseFloat(p.width), h = parseFloat(p.height);
      const left = Math.max(8, Math.min(parseFloat(p.left), innerWidth - w - 8)), top = Math.max(MB + 8, Math.min(parseFloat(p.top), innerHeight - h - 8));
      animateTo({ ...p, left: Math.round(left) + "px", top: Math.round(top) + "px" });
      prevRect.current = null;
      setTiled(null);
      return;
    }
    if (app.fixed && kind !== "center") return;
    const saved = prevRect.current;
    if (kind === "center") {
      const size = saved ? { width: parseFloat(saved.width), height: parseFloat(saved.height) } : { width: e.offsetWidth, height: e.offsetHeight };
      prevRect.current = null;
      animateTo(px(tileRect("center", size)));
      setTiled(null);
      return;
    }
    if (!saved) prevRect.current = { left: e.style.left, top: e.style.top, width: e.style.width, height: e.style.height };
    animateTo(px(tileRect(kind)));
    setTiled(kind);
  }
  function animateTo(rect) {
    const e = el.current;
    e.classList.add("maxing");
    Object.assign(e.style, rect);
    clearTimeout(e._tileT);
    e._tileT = setTimeout(() => e.classList.remove("maxing"), 300);
  }
  const applyRef = useRef(applyTile);
  applyRef.current = applyTile;

  // Requests from the tile popover, the Window menu and other windows (Arrange).
  useEffect(() => {
    const f = (ev) => { if (ev.detail.id === win.id) applyRef.current(ev.detail.kind); };
    addEventListener(TILE_EVENT, f);
    return () => removeEventListener(TILE_EVENT, f);
  }, [win.id]);

  // Keyboard: Ctrl + Option/Alt + arrows tile the front window (macOS uses Fn + Ctrl + arrows).
  useEffect(() => {
    if (!active || os.isPhone) return;
    const f = (ev) => {
      if (!ev.ctrlKey || !ev.altKey || ev.metaKey) return;
      const typing = ev.target.closest?.("input, textarea, [contenteditable=true]");
      const k = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "top", ArrowDown: "bottom" }[ev.key]
        || (!typing && { KeyF: "fill", KeyC: "center", KeyR: "restore" }[ev.code]);
      if (!k) return;
      ev.preventDefault();
      if (ev.shiftKey && (k === "left" || k === "right")) arrange(k === "left" ? "lr" : "rl", win.id, os.wins);
      else if (ev.shiftKey && (k === "top" || k === "bottom")) arrange("tb", win.id, os.wins);
      else applyRef.current(k);
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, [active, os.isPhone, os.wins, win.id]);

  // Hovering the green button shows the tiling popover.
  const tmOpen = (ev) => {
    if (os.isPhone || app.fixed) return;
    clearTimeout(tmTimer.current);
    const r = ev.currentTarget.getBoundingClientRect();
    tmTimer.current = setTimeout(() => setTileMenu({ x: r.left - 12, y: r.bottom + 8 }), 420);
  };
  const tmClose = (now) => {
    clearTimeout(tmTimer.current);
    if (now === true) setTileMenu(null);
    else tmTimer.current = setTimeout(() => setTileMenu(null), 260);
  };
  useEffect(() => () => clearTimeout(tmTimer.current), []);

  function onPointerDown(ev) {
    os.focus(win.id);
    if (os.isPhone || ev.button !== 0) return;
    const t = ev.target;
    const rz = t.closest("[data-rz]");
    if (rz) return startResize(ev, rz.dataset.rz);
    const handle = t.closest(".win-bar, .toolbar, .safari-bar") || (t.classList.contains("side") ? t : null);
    if (!handle || t.closest("button, input, a, textarea, select, .chip, .url")) return;
    ev.preventDefault();
    const e = el.current, sx = ev.clientX, sy = ev.clientY;
    let ox = e.offsetLeft, oy = e.offsetTop, zone = null, moved = false;
    const move = (m) => {
      if (!moved) {
        if (Math.hypot(m.clientX - sx, m.clientY - sy) < 4) return;
        moved = true;
        // A tiled window goes back to its own size as soon as it is dragged away, staying under the pointer.
        if (tiledRef.current && prevRect.current) {
          const p = prevRect.current, frac = (sx - e.offsetLeft) / e.offsetWidth;
          e.classList.remove("maxing");
          Object.assign(e.style, { width: p.width, height: p.height });
          ox = Math.round(sx - frac * parseFloat(p.width));
          prevRect.current = null;
          setTiled(null);
        }
      }
      e.style.left = Math.min(innerWidth - 120, Math.max(120 - e.offsetWidth, ox + m.clientX - sx)) + "px";
      e.style.top = Math.min(innerHeight - 60, Math.max(MB, oy + m.clientY - sy)) + "px";
      const z = app.fixed ? null : dropZone(m.clientX, m.clientY);
      if (z !== zone) { zone = z; showPreview(z); }
    };
    const up = () => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", up);
      hidePreview();
      if (zone) applyTile(zone);
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
  }

  /**
   * Resize from any edge or corner. When the window is tiled, the border it shares with
   * other tiled windows moves them too (like dragging the divider between macOS tiles).
   */
  function startResize(ev, dir) {
    ev.preventDefault();
    ev.stopPropagation();
    const e = el.current, sx = ev.clientX, sy = ev.clientY;
    const MINW = 320, MINH = 220, G = 8;
    const box = (w) => ({ el: w, x: w.offsetLeft, y: w.offsetTop, w: w.offsetWidth, h: w.offsetHeight });
    const me = box(e);
    const others = tiledRef.current ? [...document.querySelectorAll(".win.tiled")].filter((w) => w !== e && !w.hidden).map(box) : [];
    const near = (a, b) => Math.abs(a - b) <= 3;
    // For each edge being dragged: the windows that move with it and how ("end" = right/bottom side moves, "start" = left/top side moves).
    const groups = dir.split("").map((d) => {
      const x = d === "e" || d === "w";
      const pos = (b) => (x ? b.x : b.y), size = (b) => (x ? b.w : b.h);
      const items = [];
      if (d === "e" || d === "s") {
        const edge = pos(me) + size(me);
        items.push({ b: me, mode: "end" });
        for (const o of others) {
          if (near(pos(o) + size(o), edge)) items.push({ b: o, mode: "end" });
          else if (near(pos(o), edge + G)) items.push({ b: o, mode: "start" });
        }
      } else {
        const edge = pos(me);
        items.push({ b: me, mode: "start" });
        for (const o of others) {
          if (near(pos(o), edge)) items.push({ b: o, mode: "start" });
          else if (near(pos(o) + size(o), edge - G)) items.push({ b: o, mode: "end" });
        }
      }
      // How far the edge may move before any window gets too small (or leaves the screen).
      const min = x ? MINW : MINH;
      let lo = -Infinity, hi = Infinity;
      for (const { b, mode } of items) {
        if (mode === "end") lo = Math.max(lo, min - size(b));
        else hi = Math.min(hi, size(b) - min);
      }
      if (!x && d === "n") lo = Math.max(lo, MB - me.y);
      if (!x && d === "s") hi = Math.min(hi, innerHeight - 4 - (me.y + me.h));
      return { x, items, lo, hi };
    });
    e.classList.remove("maxing");
    document.body.classList.add("win-resizing");
    const move = (m) => {
      for (const g of groups) {
        const d = Math.max(g.lo, Math.min(g.hi, g.x ? m.clientX - sx : m.clientY - sy));
        for (const { b, mode } of g.items) {
          const st = b.el.style;
          if (g.x) { if (mode === "end") st.width = b.w + d + "px"; else { st.left = b.x + d + "px"; st.width = b.w - d + "px"; } }
          else if (mode === "end") st.height = b.h + d + "px";
          else { st.top = b.y + d + "px"; st.height = b.h - d + "px"; }
        }
      }
    };
    const up = () => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", up);
      document.body.classList.remove("win-resizing");
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
  }

  const onDoubleClick = (e) => {
    if (!e.target.closest(".win-bar, .toolbar, .safari-bar") || e.target.closest("button, input, a, .chip, .url")) return;
    toggleMax();
  };
  const goBack = () => { if (!(backRef.current && backRef.current())) os.close(win.id); };

  const cls = ["win", app.cls, active && "active", noanim && !win.closing && "noanim", win.closing && !genieClose && "closing", tiled && "tiled", tiled === "fill" && "filled"].filter(Boolean).join(" ");
  const ctx = { id: win.id, active, setTitle, setBackLabel, backRef, close: () => os.close(win.id) };

  return (
    <section ref={el} className={cls} style={{ zIndex: win.z }} role="dialog" aria-label={app.name}
      onPointerDown={onPointerDown} onDoubleClick={onDoubleClick}
      onAnimationEnd={(e) => { if (/winIn|sheetIn/.test(e.animationName)) setNoanim(true); }}>
      <div className={"win-bar" + (app.clear ? " clear" : "")}>
        <div className="tl">
          <button className="c" aria-label="Close" onClick={(e) => { e.stopPropagation(); os.close(win.id); }}><Svg html={SVG.x} /></button>
          <button className="m" aria-label="Minimise" onClick={(e) => { e.stopPropagation(); os.minimize(win.id); }}><Svg html={SVG.min} /></button>
          <button className="x" aria-label="Zoom" aria-haspopup="menu" onClick={(e) => { e.stopPropagation(); tmClose(true); toggleMax(); }}
            onMouseEnter={tmOpen} onMouseLeave={tmClose}><Svg html={SVG.max} /></button>
        </div>
        <button className="m-back" onClick={goBack}><Svg html={SVG.chev} /><span>{backLabel}</span></button>
        <div className="win-title">{title}</div>
      </div>
      <div className="win-body">
        <WinCtx.Provider value={ctx}>
          <Comp arg={win.arg} nonce={win.nonce} />
        </WinCtx.Provider>
      </div>
      {!app.fixed && (
        <>
          <div className="rz rz-n" data-rz="n" />
          <div className="rz rz-e" data-rz="e" />
          <div className="rz rz-s" data-rz="s" />
          <div className="rz rz-w" data-rz="w" />
          <div className="rz rz-ne" data-rz="ne" />
          <div className="rz rz-nw" data-rz="nw" />
          <div className="rz rz-se" data-rz="se" />
          <div className="rz rz-sw" data-rz="sw" />
        </>
      )}
      <div className="home-ind" />
      {tileMenu && createPortal(<TileMenu at={tileMenu} tiled={tiled} keep={() => clearTimeout(tmTimer.current)} leave={tmClose}
        pick={(k) => { tmClose(true); if (["lr", "tb", "quarters"].includes(k)) arrange(k, win.id, os.wins); else applyTile(k); }} />, document.body)}
    </section>
  );
}

const px = (r) => ({ left: Math.round(r.left) + "px", top: Math.round(r.top) + "px", width: Math.round(r.width) + "px", height: Math.round(r.height) + "px" });

/* ---------------------------------------------------------------- tile popover */
// Each glyph is a screen with the area(s) the window(s) will take: [x, y, w, h, other window?]
const GLYPHS = {
  left: [[0, 0, .5, 1]], right: [[.5, 0, .5, 1]], top: [[0, 0, 1, .5]], bottom: [[0, .5, 1, .5]],
  tl: [[0, 0, .5, .5]], tr: [[.5, 0, .5, .5]], bl: [[0, .5, .5, .5]], br: [[.5, .5, .5, .5]],
  fill: [[0, 0, 1, 1]], lr: [[0, 0, .5, 1], [.5, 0, .5, 1, 1]], tb: [[0, 0, 1, .5], [0, .5, 1, .5, 1]],
  quarters: [[0, 0, .5, .5], [.5, 0, .5, .5, 1], [0, .5, .5, .5, 1], [.5, .5, .5, .5, 1]],
};
const LABELS = {
  left: "Left", right: "Right", top: "Top", bottom: "Bottom", tl: "Top Left", tr: "Top Right", bl: "Bottom Left", br: "Bottom Right",
  fill: "Fill", lr: "Arrange Left & Right", tb: "Arrange Top & Bottom", quarters: "Arrange in Quarters",
};
function Glyph({ kind }) {
  const X = 3, Y = 3, W = 26, H = 17, g = 1.2;
  return (
    <svg viewBox="0 0 32 23" aria-hidden="true">
      <rect x="1" y="1" width="30" height="21" rx="4" fill="none" stroke="currentColor" strokeWidth="1.3" opacity=".55" />
      {GLYPHS[kind].map(([fx, fy, fw, fh, other], i) => (
        <rect key={i} x={X + fx * W + (fx ? g / 2 : 0)} y={Y + fy * H + (fy ? g / 2 : 0)} width={fw * W - (fw < 1 ? g / 2 : 0)} height={fh * H - (fh < 1 ? g / 2 : 0)}
          rx="1.8" fill="currentColor" opacity={other ? .38 : 1} />
      ))}
    </svg>
  );
}
function TileMenu({ at, tiled, pick, keep, leave }) {
  const ref = useRef(null);
  const [pos, setPos] = useState(at);
  useLayoutEffect(() => {
    const r = ref.current.getBoundingClientRect();
    setPos({ x: Math.max(8, Math.min(at.x, innerWidth - r.width - 8)), y: Math.min(at.y, innerHeight - r.height - 8) });
  }, [at]);
  useEffect(() => {
    const f = (e) => { if (e.key === "Escape") leave(true); };
    const d = (e) => { if (!ref.current?.contains(e.target)) leave(true); };
    addEventListener("keydown", f);
    addEventListener("pointerdown", d, true);
    return () => { removeEventListener("keydown", f); removeEventListener("pointerdown", d, true); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const B = (k) => (
    <button key={k} className={"tm-tile" + (tiled === k ? " on" : "")} title={LABELS[k]} aria-label={LABELS[k]} onClick={() => pick(k)}><Glyph kind={k} /></button>
  );
  return (
    <div ref={ref} className="tile-menu" role="menu" style={{ left: pos.x, top: pos.y }} onMouseEnter={keep} onMouseLeave={leave} onPointerDown={(e) => e.stopPropagation()}>
      <div className="tm-h">Move &amp; Resize</div>
      <div className="tm-row">{["left", "right", "top", "bottom"].map(B)}</div>
      <div className="tm-row">{["tl", "tr", "bl", "br"].map(B)}</div>
      <div className="tm-h">Fill &amp; Arrange</div>
      <div className="tm-row">{["fill", "lr", "tb", "quarters"].map(B)}</div>
      <div className="tm-sep" />
      <button className="tm-item" onClick={() => pick("center")}>Center<kbd>⌃⌥C</kbd></button>
      {tiled && <button className="tm-item" onClick={() => pick("restore")}>Return to Previous Size<kbd>⌃⌥R</kbd></button>}
    </div>
  );
}
