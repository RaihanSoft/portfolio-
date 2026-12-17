/**
 * The "magic lamp" (genie) effect: the window is sliced into thin horizontal
 * strips (copies of the window, each showing one band). Every frame each strip
 * is moved down and squeezed sideways so the window's edges bend into a funnel
 * that ends at the dock icon, and the window slides through it.
 *
 *   genie(el, iconRect)                    window → dock   (minimise / close)
 *   genie(el, iconRect, { reverse: true }) dock → window   (restore)
 *
 * The promise resolves when the animation is done. Strips are built synchronously,
 * so the caller can hide the real window right after calling this.
 */
const clamp = (x) => Math.max(0, Math.min(1, x));
// Smootherstep: zero speed and zero acceleration at both ends, so the motion has no jolt
// when it starts or stops, and it looks the same played forwards (close) or backwards (open).
const ease = (x) => x * x * x * (x * (x * 6 - 15) + 10);

/** Copies the live state cloneNode() leaves behind: form values, canvases, scroll offsets. */
function snapshot(el) {
  const all = [...el.querySelectorAll("*")];
  const values = [], canvases = [], scrolls = [];
  all.forEach((n, i) => {
    if (n instanceof HTMLTextAreaElement || n instanceof HTMLInputElement) values.push([i, n.value]);
    else if (n instanceof HTMLCanvasElement) canvases.push([i, n]);
    if (n.scrollTop || n.scrollLeft) scrolls.push([i, n.scrollTop, n.scrollLeft]);
  });
  return { values, canvases, scrolls, needIndex: values.length || canvases.length || scrolls.length };
}

function makeClone(el) {
  const c = el.cloneNode(true);
  c.removeAttribute("id");
  c.removeAttribute("role");
  c.removeAttribute("aria-label");
  c.classList.remove("closing", "maxing", "minimizing");
  c.classList.add("genie-clone");
  // Iframes would load their page again, 30 times over; show a plain panel instead.
  c.querySelectorAll("iframe").forEach((f) => {
    const ph = document.createElement("div");
    ph.className = "genie-ph " + f.className;
    f.replaceWith(ph);
  });
  return c;
}

function restoreState(clone, snap) {
  if (!snap.needIndex) return;
  const all = clone.querySelectorAll("*");
  for (const [i, v] of snap.values) if (all[i]) all[i].value = v;
  for (const [i, src] of snap.canvases) {
    const dst = all[i];
    if (dst instanceof HTMLCanvasElement) { dst.width = src.width; dst.height = src.height; dst.getContext("2d")?.drawImage(src, 0, 0); }
  }
  for (const [i, t, l] of snap.scrolls) if (all[i]) { all[i].scrollTop = t; all[i].scrollLeft = l; }
}

export function genie(el, target, { reverse = false, duration = 600 } = {}) {
  return new Promise((resolve) => {
    const r = el.getBoundingClientRect();
    const W = el.offsetWidth, H = el.offsetHeight;
    if (!W || !H || !target) { resolve(); return; }

    // Thin enough to look continuous (each strip is skewed along the curve), few enough to build quickly.
    const N = Math.max(20, Math.min(48, Math.round(H / 10)));
    const h = H / N;
    const layer = document.createElement("div");
    layer.className = "genie-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.inert = true;
    layer.style.zIndex = String(Math.max(20, Number(el.style.zIndex) || 0));
    const snap = snapshot(el);
    const tpl = makeClone(el);
    // visibility must be "inherit" (not "visible") so that hiding a strip really hides its copy.
    Object.assign(tpl.style, { position: "absolute", left: "0px", width: W + "px", height: H + "px", transform: "none", opacity: "1", visibility: "inherit", transition: "none", animation: "none", margin: "0" });
    tpl.hidden = false;

    const strips = [];
    for (let i = 0; i < N; i++) {
      const s = document.createElement("div");
      s.className = "genie-strip";
      Object.assign(s.style, { left: r.left + "px", top: r.top + i * h + "px", width: W + "px", height: Math.ceil(h) + 1 + "px" });
      const c = i === N - 1 ? tpl : tpl.cloneNode(true);
      c.style.top = -i * h + "px";
      s.appendChild(c);
      layer.appendChild(s);
      strips.push(s);
    }
    document.body.appendChild(layer);
    strips.forEach((s) => restoreState(s.firstChild, snap));

    // The funnel: full window width at the window's top, the icon's width at the icon.
    const tCx = target.left + target.width / 2;
    const tHalf = Math.max(6, target.width * 0.42);
    const tL = tCx - tHalf, tR = tCx + tHalf;
    const yT = Math.max(target.top, r.top + 40);       // where the funnel narrows to the icon
    const yEnd = Math.max(target.top + target.height * 0.6, yT + 1); // where the window disappears
    const span = yT - r.top;
    const travel = yEnd - r.top;

    const draw = (p) => {
      const bend = ease(clamp(p / 0.5));             // the sides curve in first…
      const slide = ease(clamp((p - 0.12) / 0.88));  // …and, overlapping, the window pours into the icon
      const dy = slide * travel;
      const edges = (y) => {
        const f = bend * (0.5 - 0.5 * Math.cos(Math.PI * clamp((y - r.top) / span)));
        return [r.left + (tL - r.left) * f, r.right + (tR - r.right) * f];
      };
      for (let i = 0; i < N; i++) {
        const y = r.top + i * h + dy;
        const s = strips[i].style;
        if (y >= yEnd) { s.visibility = "hidden"; continue; }
        s.visibility = "";
        // Edges at the strip's top and bottom: width comes from the middle, and the strip is
        // skewed along the funnel's slope so neighbouring strips meet without visible steps.
        const [Lt, Rt] = edges(y), [Lb, Rb] = edges(y + h);
        const Lm = (Lt + Lb) / 2, Rm = (Rt + Rb) / 2;
        const shift = (Lb - Lt + Rb - Rt) / 2;
        const x = Lm - shift / 2;
        s.transform = `translate3d(${(x - r.left).toFixed(2)}px,${dy.toFixed(2)}px,0) skewX(${Math.atan2(shift, h).toFixed(4)}rad) scaleX(${Math.max(0.001, (Rm - Lm) / W).toFixed(4)})`;
      }
      layer.style.opacity = String(1 - ease(clamp((p - 0.78) / 0.22)) * 0.75);
    };

    draw(reverse ? 1 : 0);
    // Building the strips costs a frame or two; start the clock only once they are on screen,
    // otherwise the first visible frame would already be part-way through and look like a jump.
    let start = null, warm = 0;
    const frame = (now) => {
      if (start === null) {
        if (++warm < 2) { requestAnimationFrame(frame); return; }
        start = now;
      }
      const t = clamp((now - start) / duration);
      draw(reverse ? 1 - t : t);
      if (t < 1) requestAnimationFrame(frame);
      else { resolve(); layer.remove(); }
    };
    requestAnimationFrame(frame);
  });
}

/** Where a window goes when it is minimised or closed: its dock icon, or the dock's centre. */
export function dockTarget(appId) {
  const dock = document.querySelector(".dock");
  const icon = document.querySelector(`.dock-item[data-app="${appId}"] .dock-icon`) || document.querySelector(`.dock-item[data-app="${appId}"]`);
  if (icon && dock && !dock.classList.contains("hidden")) {
    const b = icon.getBoundingClientRect();
    if (b.width) return b;
  }
  const d = dock && !dock.classList.contains("hidden") ? dock.getBoundingClientRect() : null;
  const cx = d ? d.left + d.width / 2 : innerWidth / 2;
  return { left: cx - 24, width: 48, top: innerHeight - 58, height: 48, bottom: innerHeight - 10 };
}

export const prefersReducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
