/**
 * macOS-style window tiling (like Sequoia's "Move & Resize" / "Fill & Arrange").
 * Windows listen for TILE_EVENT and move themselves; anything (the green-button
 * popover, the Window menu, keyboard shortcuts) can ask a window to tile.
 */
export const TILE_EVENT = "pos:tile";
const MB = 28; // menu bar height
const GAP = 8; // tiled windows keep a small margin, like macOS

/** The area windows may fill: below the menu bar and above the Dock (unless it hides). */
export function workArea() {
  const dock = document.getElementById("dock");
  let bottom = innerHeight;
  if (dock && !dock.classList.contains("autohide") && getComputedStyle(dock).display !== "none") {
    bottom = Math.min(innerHeight, dock.getBoundingClientRect().top - 4);
  }
  return { x: GAP, y: MB + GAP, w: innerWidth - GAP * 2, h: bottom - MB - GAP * 2 };
}

/** Where a window goes for each kind of tile. `cur` (current size) is used by "center". */
export function tileRect(kind, cur) {
  const a = workArea();
  const hw = (a.w - GAP) / 2, hh = (a.h - GAP) / 2;
  const L = a.x, R = a.x + hw + GAP, T = a.y, B = a.y + hh + GAP;
  switch (kind) {
    case "left": return { left: L, top: T, width: hw, height: a.h };
    case "right": return { left: R, top: T, width: hw, height: a.h };
    case "top": return { left: L, top: T, width: a.w, height: hh };
    case "bottom": return { left: L, top: B, width: a.w, height: hh };
    case "tl": return { left: L, top: T, width: hw, height: hh };
    case "tr": return { left: R, top: T, width: hw, height: hh };
    case "bl": return { left: L, top: B, width: hw, height: hh };
    case "br": return { left: R, top: B, width: hw, height: hh };
    case "fill": return { left: a.x, top: a.y, width: a.w, height: a.h };
    case "center": {
      const w = Math.min(cur?.width || a.w * 0.6, a.w), h = Math.min(cur?.height || a.h * 0.7, a.h);
      return { left: a.x + (a.w - w) / 2, top: a.y + (a.h - h) / 2, width: w, height: h };
    }
    default: return null;
  }
}

/** Ask one window to tile ("restore" puts it back to its size before tiling). */
export const tile = (id, kind) => dispatchEvent(new CustomEvent(TILE_EVENT, { detail: { id, kind } }));

/** Arrange this window with the next most recent ones. */
export function arrange(kind, id, wins) {
  const others = wins
    .filter((w) => w.id !== id && !w.min && !w.closing)
    .sort((a, b) => b.z - a.z)
    .map((w) => w.id);
  const slots = { lr: ["left", "right"], rl: ["right", "left"], tb: ["top", "bottom"], quarters: ["tl", "tr", "bl", "br"] }[kind];
  if (!slots) return;
  [id, ...others].slice(0, slots.length).forEach((w, i) => tile(w, slots[i]));
}

/** Which tile a window dragged to this pointer position would drop into (macOS: edges and corners; top edge fills). */
export function dropZone(x, y) {
  const E = 10, C = 90; // how close to an edge counts, and how big the corners are
  const atL = x <= E, atR = x >= innerWidth - E - 1, atT = y <= MB + 1;
  if (atL || atR) {
    if (y < MB + C) return atL ? "tl" : "tr";
    if (y > innerHeight - C) return atL ? "bl" : "br";
    return atL ? "left" : "right";
  }
  if (atT) {
    if (x < C) return "tl";
    if (x > innerWidth - C) return "tr";
    return "fill";
  }
  return null;
}

let preview = null;
/** The translucent outline that shows where a dragged window will land. */
export function showPreview(kind) {
  if (!kind) { hidePreview(); return; }
  const r = tileRect(kind);
  if (!preview) {
    preview = document.createElement("div");
    preview.className = "tile-preview";
    const act = document.querySelector(".win.active");
    const s = (act || document.body).getBoundingClientRect();
    preview.style.zIndex = Math.max(1, (parseInt(act?.style.zIndex) || 10) - 1); // just behind the window being dragged
    Object.assign(preview.style, { left: s.left + "px", top: s.top + "px", width: s.width + "px", height: s.height + "px" });
    document.body.appendChild(preview);
    void preview.offsetWidth;
  }
  preview.classList.add("on");
  Object.assign(preview.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
}
export function hidePreview() {
  const p = preview;
  preview = null;
  if (!p) return;
  p.classList.remove("on");
  setTimeout(() => p.remove(), 220);
}
