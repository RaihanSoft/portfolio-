import { useEffect, useRef, useState } from "react";
import { store } from "../../lib/util";
import { Ico, useKeys } from "./ui";

const KEY = "app.sketch.strokes";
const SWATCHES = ["#1d1d1f", "#8e8e93", "#ff3b30", "#ff9f0a", "#ffcc00", "#34c759", "#00c7be", "#0a84ff", "#5856d6", "#af52de", "#ff2d55", "#a2845e"];
const SIZES = [2, 4, 8, 14, 24];

/**
 * The drawing is a list of strokes (vectors), so it can be redrawn at any size or
 * pixel ratio, undone, and saved. A { clear: true } entry wipes what came before it.
 */
function drawStroke(ctx, s) {
  const p = s.pts;
  if (!p.length) return;
  ctx.save();
  ctx.globalCompositeOperation = s.tool === "eraser" ? "destination-out" : "source-over";
  ctx.strokeStyle = ctx.fillStyle = s.color;
  ctx.lineWidth = s.size;
  ctx.lineCap = ctx.lineJoin = "round";
  if (p.length === 1) {
    ctx.beginPath();
    ctx.arc(p[0][0], p[0][1], s.size / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length - 1; i++) {
      const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2;
      ctx.quadraticCurveTo(p[i][0], p[i][1], mx, my);
    }
    const last = p[p.length - 1];
    ctx.lineTo(last[0], last[1]);
    ctx.stroke();
  }
  ctx.restore();
}
function visible(strokes) {
  let start = 0;
  strokes.forEach((s, i) => { if (s.clear) start = i + 1; });
  return strokes.slice(start);
}

export default function Sketch() {
  const wrap = useRef(null);
  const cv = useRef(null);
  const [strokes, setStrokes] = useState(() => { const s = store.get(KEY, []); return Array.isArray(s) ? s : []; });
  const [redo, setRedo] = useState([]);
  const [tool, setTool] = useState("pen");
  const [color, setColor] = useState(() => store.get("app.sketch.color", SWATCHES[0]));
  const [size, setSize] = useState(() => store.get("app.sketch.size", 4));
  const live = useRef(null); // stroke being drawn
  const strokesRef = useRef(strokes);
  strokesRef.current = strokes;

  const base = useRef(null); // committed strokes, rendered once; the live stroke is drawn on top
  function renderBase() {
    const c = cv.current;
    if (!c) return;
    const b = base.current || (base.current = document.createElement("canvas"));
    b.width = c.width; b.height = c.height;
    const ctx = b.getContext("2d");
    const dpr = c.width / Math.max(1, c.clientWidth);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    visible(strokesRef.current).forEach((s) => drawStroke(ctx, s));
  }
  function compose() {
    const c = cv.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    if (base.current) ctx.drawImage(base.current, 0, 0);
    if (live.current) {
      const dpr = c.width / Math.max(1, c.clientWidth);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStroke(ctx, live.current);
    }
  }
  const redraw = () => { renderBase(); compose(); };

  // Keep the canvas sharp at any window size and pixel ratio, without losing the drawing.
  useEffect(() => {
    const el = wrap.current, c = cv.current;
    const fit = () => {
      const r = el.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
        c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
        c.style.width = w + "px"; c.style.height = h + "px";
        redraw();
      }
    };
    fit();
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
    ro?.observe(el);
    const mq = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    mq.addEventListener?.("change", fit);
    return () => { ro?.disconnect(); mq.removeEventListener?.("change", fit); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    redraw();
    const t = setTimeout(() => store.set(KEY, visible(strokes).length ? strokes.slice(-400) : []), 400);
    return () => clearTimeout(t);
  }, [strokes]); // eslint-disable-line react-hooks/exhaustive-deps

  const pos = (e) => {
    const r = cv.current.getBoundingClientRect();
    return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10];
  };
  function down(e) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    cv.current.setPointerCapture?.(e.pointerId);
    const w = tool === "eraser" ? size * 2.5 : size * (e.pointerType === "pen" && e.pressure ? 0.5 + e.pressure : 1);
    live.current = { tool, color, size: Math.round(w * 10) / 10, pts: [pos(e)] };
    compose();
  }
  function move(e) {
    const s = live.current;
    if (!s) return;
    const co = e.nativeEvent.getCoalescedEvents?.();
    for (const ev of co && co.length ? co : [e.nativeEvent]) {
      const p = pos(ev), l = s.pts[s.pts.length - 1];
      if (Math.hypot(p[0] - l[0], p[1] - l[1]) >= 1.2) s.pts.push(p);
    }
    compose();
  }
  function up() {
    const s = live.current;
    if (!s) return;
    live.current = null;
    setStrokes((a) => [...a, s]);
    setRedo([]);
  }

  const canUndo = strokes.length > 0, canRedo = redo.length > 0;
  const empty = visible(strokes).length === 0;
  const undo = () => { if (!canUndo) return; setRedo((r) => [...r, strokes[strokes.length - 1]]); setStrokes((a) => a.slice(0, -1)); };
  const redoIt = () => { if (!canRedo) return; setStrokes((a) => [...a, redo[redo.length - 1]]); setRedo((r) => r.slice(0, -1)); };
  const clear = () => { if (!empty) { setStrokes((a) => [...a, { clear: true }]); setRedo([]); } };
  const pickColor = (c) => { setColor(c); store.set("app.sketch.color", c); setTool("pen"); };
  const pickSize = (s) => { setSize(s); store.set("app.sketch.size", s); };

  function save() {
    const c = cv.current;
    const out = document.createElement("canvas");
    out.width = c.width; out.height = c.height;
    const ctx = out.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(c, 0, 0);
    out.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `Sketch ${new Date().toISOString().slice(0, 16).replace("T", " at ").replace(":", ".")}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, "image/png");
  }

  useKeys((e) => {
    const mod = e.metaKey || e.ctrlKey;
    const k = e.key.toLowerCase();
    if (mod && k === "z") { e.preventDefault(); if (e.shiftKey) redoIt(); else undo(); }
    else if (mod && k === "y") { e.preventDefault(); redoIt(); }
    else if (mod && k === "s") { e.preventDefault(); save(); }
    else if (mod || e.altKey) return;
    else if (k === "b" || k === "p") setTool("pen");
    else if (k === "e") setTool("eraser");
    else if (k === "[") pickSize(SIZES[Math.max(0, SIZES.indexOf(size) - 1)] ?? SIZES[0]);
    else if (k === "]") pickSize(SIZES[Math.min(SIZES.length - 1, SIZES.indexOf(size) + 1)] ?? SIZES[SIZES.length - 1]);
  });

  return (
    <div className="main st st-sketch">
      <div className="st-tb st-sk-bar">
        <div className="st-seg" role="radiogroup" aria-label="Tool">
          <button role="radio" aria-checked={tool === "pen"} className={tool === "pen" ? "st-on" : ""} onClick={() => setTool("pen")} title="Pen (B)"><Ico n="pen" size={14} /> Pen</button>
          <button role="radio" aria-checked={tool === "eraser"} className={tool === "eraser" ? "st-on" : ""} onClick={() => setTool("eraser")} title="Eraser (E)"><Ico n="eraser" size={14} /> Eraser</button>
        </div>
        <div className="st-sk-sizes" role="radiogroup" aria-label="Brush size">
          {SIZES.map((s) => (
            <button key={s} role="radio" aria-checked={size === s} className={size === s ? "st-on" : ""} onClick={() => pickSize(s)} title={`${s}px`}>
              <i style={{ width: Math.min(18, s + 2), height: Math.min(18, s + 2), background: tool === "pen" ? color : "var(--text-2)" }} />
            </button>
          ))}
        </div>
        <div className="st-grow" />
        <div className="st-group">
          <button className="st-ibtn" onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)" aria-label="Undo"><Ico n="undo" /></button>
          <button className="st-ibtn" onClick={redoIt} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo"><Ico n="redo" /></button>
          <button className="st-ibtn" onClick={clear} disabled={empty} title="Clear canvas" aria-label="Clear canvas"><Ico n="trash" /></button>
          <button className="st-btn st-sm" onClick={save} title="Save as PNG (Ctrl+S)"><Ico n="down" size={14} /> Save PNG</button>
        </div>
      </div>
      <div className="st-sk-swatches" role="radiogroup" aria-label="Colour">
        {SWATCHES.map((c) => (
          <button key={c} role="radio" aria-checked={tool === "pen" && color === c} aria-label={c} className={tool === "pen" && color === c ? "st-on" : ""} style={{ "--c": c }} onClick={() => pickColor(c)} />
        ))}
        <label className={"st-sk-custom" + (tool === "pen" && !SWATCHES.includes(color) ? " st-on" : "")} title="Custom colour" style={{ "--c": SWATCHES.includes(color) ? "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)" : color }}>
          <input type="color" value={color} onChange={(e) => pickColor(e.target.value)} aria-label="Custom colour" />
        </label>
      </div>
      <div className="st-sk-wrap" ref={wrap}>
        <canvas ref={cv} className={"st-sk-canvas" + (tool === "eraser" ? " st-erase" : "")}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} />
        {empty && <div className="st-sk-hint">Draw anything</div>}
      </div>
    </div>
  );
}
