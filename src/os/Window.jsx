import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { APPS } from "../apps/meta";
import { APP_COMPONENTS } from "../apps";
import { SVG, Svg } from "../lib/icons";
import { useOS } from "./OS";
import { dockTarget, genie, prefersReducedMotion } from "../lib/genie";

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
  const [isMax, setIsMax] = useState(false);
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
      if (isMax) Object.assign(e.style, { width: innerWidth + "px", height: innerHeight - MB - 74 + "px" });
      else {
        if (e.offsetLeft > innerWidth - 80) e.style.left = Math.max(10, innerWidth - e.offsetWidth - 10) + "px";
        if (e.offsetTop > innerHeight - 60) e.style.top = MB + 10 + "px";
      }
    };
    addEventListener("resize", onResize);
    return () => removeEventListener("resize", onResize);
  }, [isMax]);

  function toggleMax() {
    if (app.fixed || os.isPhone) return;
    const e = el.current;
    e.classList.add("maxing");
    if (isMax) Object.assign(e.style, prevRect.current);
    else {
      prevRect.current = { left: e.style.left, top: e.style.top, width: e.style.width, height: e.style.height };
      Object.assign(e.style, { left: "0px", top: MB + "px", width: innerWidth + "px", height: innerHeight - MB - 74 + "px" });
    }
    setIsMax(!isMax);
    setTimeout(() => e.classList.remove("maxing"), 260);
  }

  function onPointerDown(ev) {
    os.focus(win.id);
    if (os.isPhone || ev.button !== 0) return;
    const t = ev.target;
    const rz = t.closest("[data-rz]");
    if (rz) return startResize(ev, rz.dataset.rz);
    if (isMax) return;
    const handle = t.closest(".win-bar, .toolbar, .safari-bar") || (t.classList.contains("side") ? t : null);
    if (!handle || t.closest("button, input, a, textarea, select, .chip, .url")) return;
    ev.preventDefault();
    const e = el.current, sx = ev.clientX, sy = ev.clientY, ox = e.offsetLeft, oy = e.offsetTop;
    const move = (m) => {
      e.style.left = Math.min(innerWidth - 80, Math.max(80 - e.offsetWidth, ox + m.clientX - sx)) + "px";
      e.style.top = Math.min(innerHeight - 60, Math.max(MB, oy + m.clientY - sy)) + "px";
    };
    const up = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
  }

  function startResize(ev, dir) {
    ev.preventDefault();
    ev.stopPropagation();
    const e = el.current, sx = ev.clientX, sy = ev.clientY;
    const o = { l: e.offsetLeft, w: e.offsetWidth, h: e.offsetHeight };
    const move = (m) => {
      const dx = m.clientX - sx, dy = m.clientY - sy;
      if (dir.includes("e")) e.style.width = Math.max(320, o.w + dx) + "px";
      if (dir.includes("s")) e.style.height = Math.max(220, Math.min(innerHeight - e.offsetTop - 4, o.h + dy)) + "px";
      if (dir === "w") { const nw = Math.max(320, o.w - dx); e.style.width = nw + "px"; e.style.left = o.l + (o.w - nw) + "px"; }
    };
    const up = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
  }

  const onDoubleClick = (e) => {
    if (!e.target.closest(".win-bar, .toolbar, .safari-bar") || e.target.closest("button, input, a, .chip, .url")) return;
    toggleMax();
  };
  const goBack = () => { if (!(backRef.current && backRef.current())) os.close(win.id); };

  const cls = ["win", app.cls, active && "active", noanim && !win.closing && "noanim", win.closing && !genieClose && "closing", isMax && "max"].filter(Boolean).join(" ");
  const ctx = { id: win.id, active, setTitle, setBackLabel, backRef, close: () => os.close(win.id) };

  return (
    <section ref={el} className={cls} style={{ zIndex: win.z }} role="dialog" aria-label={app.name}
      onPointerDown={onPointerDown} onDoubleClick={onDoubleClick}
      onAnimationEnd={(e) => { if (/winIn|sheetIn/.test(e.animationName)) setNoanim(true); }}>
      <div className={"win-bar" + (app.clear ? " clear" : "")}>
        <div className="tl">
          <button className="c" aria-label="Close" onClick={(e) => { e.stopPropagation(); os.close(win.id); }}><Svg html={SVG.x} /></button>
          <button className="m" aria-label="Minimise" onClick={(e) => { e.stopPropagation(); os.minimize(win.id); }}><Svg html={SVG.min} /></button>
          <button className="x" aria-label="Zoom" onClick={(e) => { e.stopPropagation(); toggleMax(); }}><Svg html={SVG.max} /></button>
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
          <div className="rz rz-e" data-rz="e" />
          <div className="rz rz-s" data-rz="s" />
          <div className="rz rz-w" data-rz="w" />
          <div className="rz rz-se" data-rz="se" />
        </>
      )}
      <div className="home-ind" />
    </section>
  );
}
