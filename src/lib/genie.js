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

/**
 * CSS matrix3d mapping the rectangle (0,0)–(w,h) onto the trapezoid with top edge
 * (x0,y0)–(x1,y0) and bottom edge (x3,y2)–(x2,y2): a projective (perspective) transform,
 * which is what lets a straight strip follow both sides of a curve exactly.
 */
function quadMatrix(w, h, x0, y0, x1, x2, x3, y2) {
  const top = Math.max(0.01, x1 - x0), bottom = Math.max(0.01, x2 - x3);
  x1 = x0 + top; x2 = x3 + bottom;
  // Square-to-quad homography (Heckbert). With horizontal top and bottom edges only the
  // vertical perspective term (q) is non-zero.
  const q = (top - bottom) / bottom;
  const a = x1 - x0, b = x3 - x0 + q * x3, c = x0;
  const d = 0, e = y2 - y0 + q * y2, f = y0;
  const n = (v) => (Math.abs(v) < 1e-9 ? 0 : +v.toFixed(6));
  return `matrix3d(${n(a / w)},${n(d / w)},0,0,${n(b / h)},${n(e / h)},0,${n(q / h)},0,0,1,0,${n(c)},${n(f)},0,1)`;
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

    // The funnel: full window width at the window's top, narrowing to the icon's width at the icon.
    const tCx = target.left + target.width / 2;
    const tHalf = Math.max(6, target.width * 0.42);
    const tL = tCx - tHalf, tR = tCx + tHalf;
    const yT = Math.max(target.top, r.top + 40);                       // where the funnel reaches the icon
    const yEnd = Math.max(target.top + target.height * 0.6, yT + 1);   // where the window disappears into it
    const span = yT - r.top;
    const stretchBy = Math.max(0, yT - r.bottom);                      // how far the bottom edge is pulled down
    const travel = yEnd - r.top;

    // The shape at progress p (0 = the window, 1 = inside the icon), as one transform + opacity per strip.
    //  1. bend + stretch: the sides curve into the funnel and the bottom edge is pulled down to the icon,
    //     so from the first frame the window is visibly connected to its dock icon (as on macOS);
    //  2. slide (overlapping): the whole stretched window pours through the funnel into the icon.
    const edges = (y, bend) => {
      const f = bend * (0.5 - 0.5 * Math.cos(Math.PI * clamp((y - r.top) / span)));
      return [r.left + (tL - r.left) * f, r.right + (tR - r.right) * f];
    };
    const shapeAt = (p) => {
      const bend = ease(clamp(p / 0.42));
      const stretch = ease(clamp(p / 0.5));
      const dy = ease(clamp((p - 0.14) / 0.86)) * travel;
      const Y = (u) => r.top + u * H + stretch * stretchBy * u * u + dy; // screen y of a point u (0–1) down the window
      const out = [];
      for (let i = 0; i < N; i++) {
        const yt = Y(i / N), yb = Y((i + 1) / N), hs = Math.max(0.01, yb - yt);
        const [Lt, Rt] = edges(yt, bend), [Lb, Rb] = edges(yb, bend);
        // Map the strip onto the exact trapezoid of its slice of the funnel, so neighbouring strips
        // share their corners and both edges of the window stay one continuous curve.
        const ox = r.left, oy = r.top + i * h;
        out.push({
          transform: quadMatrix(W, h, Lt - ox, yt - oy, Rt - ox, Rb - ox, Lb - ox, yb - oy),
          opacity: clamp((yEnd - yt) / hs).toFixed(3), // fade out (not pop) where it enters the icon
        });
      }
      return { strips: out, layer: (1 - ease(clamp((p - 0.8) / 0.2)) * 0.7).toFixed(3) };
    };

    // Precompute the whole path and hand it to the browser as Web Animations of transform and
    // opacity only: they run on the compositor (GPU), so the motion stays fluid even while React
    // is busy rendering the app that is opening. The first keyframe is applied straight away
    // (fill: both) and the clock starts on the first painted frame, so nothing jumps.
    const K = 48;
    const frames = strips.map(() => []), layerFrames = [];
    for (let k = 0; k <= K; k++) {
      const t = k / K, f = shapeAt(reverse ? 1 - t : t);
      f.strips.forEach((st, i) => frames[i].push({ offset: t, transform: st.transform, opacity: st.opacity }));
      layerFrames.push({ offset: t, opacity: f.layer });
    }
    const finish = () => { resolve(); layer.remove(); };
    if (typeof layer.animate !== "function") { setTimeout(finish, 0); return; }
    const timing = { duration, easing: "linear", fill: "both" };
    const anims = strips.map((st, i) => st.animate(frames[i], timing));
    anims.push(layer.animate(layerFrames, timing));
    Promise.all(anims.map((x) => x.finished)).then(finish, finish);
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
