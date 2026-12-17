import { useCallback, useLayoutEffect, useRef, useState } from "react";

/**
 * iOS / macOS style "edit mode" for a grid of app icons:
 * press-and-hold to start editing, then drag an icon to rearrange the grid.
 * Other icons slide out of the way (FLIP: measure, re-order, animate the difference).
 * Used by Launchpad and the phone Home Screen.
 */

const SPRING = "cubic-bezier(.22,1.12,.36,1)"; // quick, with a small overshoot
const HOLD_MS = 500;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A steady per-app wiggle phase, so the icons don't all move in step. */
export function wiggleVars(id) {
  let h = 7;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return {
    "--ae-d": -(h % 340) + "ms",
    "--ae-t": 250 + (h % 6) * 14 + "ms",
    "--ae-dir": h % 2 ? "alternate" : "alternate-reverse",
  };
}

/**
 * @param ids          the items in their current order
 * @param editing      whether edit mode is on
 * @param setEditing   turns edit mode on (called on hold / when a drag starts)
 * @param canReorder   false disables dragging (e.g. while a search filters the grid)
 * @param onCommit     called with the new order when an icon is dropped somewhere new
 */
export function useReorder({ ids, editing, setEditing, canReorder = true, onCommit }) {
  const [drag, setDrag] = useState(null); // { id, order } while dragging
  const [dropId, setDropId] = useState(null); // the icon settling back after a drop
  const list = drag ? drag.order : ids;
  const key = list.join("|");

  const els = useRef(null);
  if (!els.current) els.current = new Map(); // id -> cell element
  const anims = useRef(null);
  if (!anims.current) anims.current = new Map(); // id -> running FLIP animation
  const first = useRef(null); // positions before a change (the "F" of FLIP)
  const shownKey = useRef(key);
  const press = useRef(null);
  const lastDrop = useRef(0);
  const live = useRef(null);
  live.current = { ids, editing, setEditing, canReorder, onCommit };

  const measure = () => {
    const m = new Map();
    for (const [id, el] of els.current) { const r = el.getBoundingClientRect(); m.set(id, { left: r.left, top: r.top }); }
    return m;
  };

  // The list is about to change (an icon was moved or an app removed): note where everything is now.
  if (key !== shownKey.current && !first.current && (editing || drag) && els.current.size) first.current = measure();

  /** Keep the dragged icon under the pointer (its slot in the grid may have changed). */
  const place = () => {
    const p = press.current;
    if (!p || !p.active) return;
    const el = els.current.get(p.id), op = el && el.offsetParent;
    if (!op) return;
    const r = op.getBoundingClientRect();
    const lx = r.left + op.clientLeft + el.offsetLeft - op.scrollLeft;
    const ly = r.top + op.clientTop + el.offsetTop - op.scrollTop;
    p.tx = p.x - p.offX - lx;
    p.ty = p.y - p.offY - ly;
    el.style.transform = `translate3d(${p.tx}px, ${p.ty}px, 0)`;
  };

  useLayoutEffect(() => {
    shownKey.current = key;
    const from = first.current;
    first.current = null;
    if (from && !reducedMotion()) {
      for (const [id, el] of els.current) {
        if (drag && id === drag.id) continue;
        const a = from.get(id);
        if (!a) continue;
        anims.current.get(id)?.cancel();
        const b = el.getBoundingClientRect();
        const dx = a.left - b.left, dy = a.top - b.top;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
        const an = el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }], { duration: 420, easing: SPRING });
        anims.current.set(id, an);
        an.onfinish = () => { if (anims.current.get(id) === an) anims.current.delete(id); };
      }
    }
    place();
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Which slot is the pointer over? (nearest slot centre, in the grid's own coordinates) */
  const hitTest = () => {
    const p = press.current;
    const el0 = els.current.get(p.id), op = el0 && el0.offsetParent;
    if (!op) return;
    const r = op.getBoundingClientRect();
    const px = p.x - r.left - op.clientLeft + op.scrollLeft;
    const py = p.y - r.top - op.clientTop + op.scrollTop;
    let best = -1, bd = Infinity;
    p.order.forEach((id, i) => {
      const el = els.current.get(id);
      if (!el) return;
      const cx = el.offsetLeft + el.offsetWidth / 2, cy = el.offsetTop + el.offsetHeight / 2;
      const d = (cx - px) ** 2 + ((cy - py) * 1.15) ** 2;
      if (d < bd) { bd = d; best = i; }
    });
    if (best < 0 || best === p.order.indexOf(p.id)) return;
    const next = p.order.filter((id) => id !== p.id);
    next.splice(best, 0, p.id);
    p.order = next;
    first.current = measure();
    setDrag({ id: p.id, order: next });
  };

  const startDrag = (p) => {
    const el = els.current.get(p.id);
    if (!el) return false;
    anims.current.get(p.id)?.cancel();
    const r = el.getBoundingClientRect();
    p.offX = p.x0 - r.left;
    p.offY = p.y0 - r.top;
    p.active = true;
    p.order = [...live.current.ids];
    if (!live.current.editing) live.current.setEditing(true);
    setDrag({ id: p.id, order: p.order });
    return true;
  };

  const onMove = (e) => {
    const p = press.current;
    if (!p || e.pointerId !== p.pointerId) return;
    p.x = e.clientX; p.y = e.clientY;
    if (!p.active) {
      if (Math.hypot(p.x - p.x0, p.y - p.y0) < (p.touch ? 9 : 5)) return;
      clearTimeout(p.timer);
      const L = live.current;
      // a touch that moves before the hold is a scroll; a mouse can drag straight away
      const may = p.drag && L.canReorder && (L.editing || p.held || !p.touch);
      if (!may || !startDrag(p)) { end(); return; }
    }
    if (e.cancelable) e.preventDefault();
    place();
    hitTest();
  };

  const end = () => {
    const p = press.current;
    if (!p) return;
    press.current = null;
    clearTimeout(p.timer);
    removeEventListener("pointermove", onMove);
    removeEventListener("pointerup", end);
    removeEventListener("pointercancel", end);
    if (!p.active) return;
    lastDrop.current = Date.now();
    const el = els.current.get(p.id);
    if (el) {
      el.style.transform = "";
      if (!reducedMotion()) {
        const an = el.animate([{ transform: `translate(${p.tx}px, ${p.ty}px)` }, { transform: "translate(0, 0)" }], { duration: 380, easing: SPRING });
        anims.current.set(p.id, an);
      }
    }
    setDropId(p.id);
    setTimeout(() => setDropId((d) => (d === p.id ? null : d)), 400);
    setDrag(null);
    if (p.order.join("|") !== live.current.ids.join("|")) live.current.onCommit(p.order);
  };

  /** pointerdown on a cell. opts.drag = false: hold enters edit mode but the icon can't be moved. */
  const onDown = (e, id, opts = {}) => {
    if (e.button !== 0 || press.current || e.target.closest(".ae-x")) return;
    const p = {
      id, pointerId: e.pointerId, touch: e.pointerType === "touch", drag: opts.drag !== false,
      x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY,
      offX: 0, offY: 0, tx: 0, ty: 0, held: false, active: false, order: null, timer: 0,
    };
    if (!live.current.editing) {
      p.timer = setTimeout(() => {
        if (press.current !== p) return;
        p.held = true;
        navigator.vibrate?.(10);
        live.current.setEditing(true);
      }, HOLD_MS);
    }
    press.current = p;
    addEventListener("pointermove", onMove, { passive: false });
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
  };

  /** Ref for each cell: registers it for dragging and the slide animation. */
  const cellRef = (id) => (el) => {
    if (el) els.current.set(id, el);
    else if (els.current.get(id)) els.current.delete(id);
  };

  /**
   * Ref for the grid: stops a touch from scrolling the page once the icon under it
   * has been picked up (the listener must be non-passive and there before the touch starts).
   */
  const gridRef = useCallback((el) => {
    if (!el) return;
    const f = (e) => {
      const p = press.current;
      if (p && p.drag && (p.active || p.held || live.current.editing)) e.preventDefault();
    };
    el.addEventListener("touchmove", f, { passive: false });
    return () => el.removeEventListener("touchmove", f);
  }, []);

  return {
    list, dragId: drag ? drag.id : null, dropId, onDown, cellRef, gridRef,
    /** true just after a drop (ignore the click that the browser sends then) */
    justDropped: () => Date.now() - lastDrop.current < 350,
  };
}
