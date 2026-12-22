import { useEffect, useRef, useState } from "react";
import { store } from "../../lib/util";
import { useKeys } from "./ui";

const N = 4;
const GKEY = "app.g2048.game", BKEY = "app.g2048.best";
let nextId = 1;
const nid = () => nextId++;

/** k-th cell of a line when sliding in `dir` (k = 0 is the edge tiles slide towards). */
function cell(dir, line, k) {
  if (dir === "left") return [line, k];
  if (dir === "right") return [line, N - 1 - k];
  if (dir === "up") return [k, line];
  return [N - 1 - k, line];
}
function empties(tiles) {
  const taken = new Set(tiles.filter((t) => !t.gone).map((t) => t.r * N + t.c));
  const out = [];
  for (let i = 0; i < N * N; i++) if (!taken.has(i)) out.push(i);
  return out;
}
function spawn(tiles) {
  const e = empties(tiles);
  if (!e.length) return tiles;
  const i = e[Math.floor(Math.random() * e.length)];
  return [...tiles, { id: nid(), v: Math.random() < 0.9 ? 2 : 4, r: Math.floor(i / N), c: i % N, kind: "new" }];
}
function slide(tiles, dir) {
  const at = {};
  tiles.filter((t) => !t.gone).forEach((t) => { at[t.r * N + t.c] = t; });
  const out = [], merged = [];
  let moved = false, gained = 0;
  for (let line = 0; line < N; line++) {
    let pos = 0, last = null;
    for (let k = 0; k < N; k++) {
      const [r, c] = cell(dir, line, k);
      const t = at[r * N + c];
      if (!t) continue;
      if (last && last.v === t.v) {
        const [tr, tc] = cell(dir, line, pos - 1);
        out.push({ ...t, r: tr, c: tc, gone: true, kind: "" });
        last.gone = true;
        merged.push({ id: nid(), v: t.v * 2, r: tr, c: tc, kind: "merged" });
        gained += t.v * 2;
        moved = true;
        last = null;
      } else {
        const [tr, tc] = cell(dir, line, pos);
        const nt = { ...t, r: tr, c: tc, kind: "" };
        if (tr !== t.r || tc !== t.c) moved = true;
        out.push(nt);
        last = nt;
        pos++;
      }
    }
  }
  return { tiles: [...out, ...merged], moved, gained };
}
function canMove(tiles) {
  const live = tiles.filter((t) => !t.gone);
  if (live.length < N * N) return true;
  const g = {};
  live.forEach((t) => { g[t.r * N + t.c] = t.v; });
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (c < N - 1 && g[r * N + c] === g[r * N + c + 1]) return true;
    if (r < N - 1 && g[r * N + c] === g[(r + 1) * N + c]) return true;
  }
  return false;
}
const fresh = () => ({ tiles: spawn(spawn([])), score: 0, won: false, keep: false, over: false });
function load() {
  const g = store.get(GKEY, null);
  if (!g || !Array.isArray(g.tiles) || !g.tiles.length) return fresh();
  return { ...g, tiles: g.tiles.map((t) => ({ ...t, id: nid(), kind: "" })), over: !canMove(g.tiles) };
}

const DIRS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", a: "left", d: "right", w: "up", s: "down", h: "left", l: "right", k: "up", j: "down" };

export default function G2048() {
  const [g, setG] = useState(load);
  const [best, setBest] = useState(() => store.get(BKEY, 0));
  const [gain, setGain] = useState(null);
  const cleanT = useRef(0);
  const swipe = useRef(null);

  useEffect(() => {
    store.set(GKEY, { tiles: g.tiles.filter((t) => !t.gone).map(({ v, r, c }) => ({ v, r, c })), score: g.score, won: g.won, keep: g.keep });
    if (g.score > best) { setBest(g.score); store.set(BKEY, g.score); }
  }, [g]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(cleanT.current), []);

  function move(dir) {
    if (g.over || (g.won && !g.keep)) return;
    const res = slide(g.tiles, dir);
    if (!res.moved) return;
    const tiles = spawn(res.tiles);
    const won = g.won || tiles.some((t) => t.v >= 2048 && !t.gone);
    setG({ ...g, tiles, score: g.score + res.gained, won, over: !canMove(tiles) });
    if (res.gained) setGain({ n: res.gained, k: Date.now() });
    clearTimeout(cleanT.current);
    cleanT.current = setTimeout(() => setG((s) => ({ ...s, tiles: s.tiles.filter((t) => !t.gone) })), 140);
  }
  const restart = () => { setG(fresh()); setGain(null); };

  useKeys((e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const dir = DIRS[e.key] || DIRS[e.key.toLowerCase?.()];
    if (dir) { e.preventDefault(); move(dir); }
    else if (e.key === "n" || e.key === "N") restart();
    else if (e.key === "Enter" && g.won && !g.keep) setG({ ...g, keep: true });
  });

  const onDown = (e) => { swipe.current = { x: e.clientX, y: e.clientY }; };
  const onUp = (e) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
  };

  const showWin = g.won && !g.keep;
  return (
    <div className="main st st-2048">
      <div className="st-2048-head">
        <h1>2048</h1>
        <div className="st-2048-scores">
          <div className="st-2048-score"><span>Score</span><b>{g.score}</b>{gain && <i key={gain.k} className="st-2048-gain">+{gain.n}</i>}</div>
          <div className="st-2048-score"><span>Best</span><b>{best}</b></div>
        </div>
      </div>
      <div className="st-2048-sub">
        <p>Join the tiles, get to <b>2048!</b></p>
        <button className="st-btn st-sm" onClick={restart}>New Game</button>
      </div>
      <div className="st-2048-wrap">
        <div className="st-2048-board" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { swipe.current = null; }} role="application" aria-label="2048 board. Use the arrow keys or swipe to move the tiles.">
          {Array.from({ length: N * N }, (_, i) => <div key={i} className="st-2048-cell" style={{ "--r": Math.floor(i / N), "--c": i % N }} />)}
          {g.tiles.map((t) => (
            <div key={t.id} className={`st-2048-tile st-v${Math.min(t.v, 4096)}` + (t.kind ? " st-" + t.kind : "") + (t.v >= 1024 ? " st-small" : "") + (t.v >= 8192 ? " st-tiny" : "")}
              style={{ "--r": t.r, "--c": t.c, zIndex: t.kind === "merged" ? 2 : 1 }}>
              <span>{t.v}</span>
            </div>
          ))}
          {(g.over || showWin) && (
            <div className={"st-2048-over" + (showWin ? " st-win" : "")}>
              <h2>{showWin ? "You win!" : "Game over!"}</h2>
              <p>{showWin ? "You reached 2048." : `You scored ${g.score}.`}</p>
              <div className="st-row">
                {showWin && <button className="st-btn st-sm st-ghost" onClick={() => setG({ ...g, keep: true })}>Keep going</button>}
                <button className="st-btn st-sm" onClick={restart}>{showWin ? "New Game" : "Try again"}</button>
              </div>
            </div>
          )}
        </div>
      </div>
      <p className="st-2048-help">Use your <b>arrow keys</b> or <b>swipe</b> to move the tiles.</p>
    </div>
  );
}
