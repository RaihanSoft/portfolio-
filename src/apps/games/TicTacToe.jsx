import { useEffect, useRef, useState } from "react";
import { store } from "../../lib/util";
import { useWin } from "../../os/Window";
import "./games.css";

// You play X, the computer plays O.
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const EMPTY = Array(9).fill(null);

function outcome(b) {
  for (const line of LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { p: b[a], line };
  }
  return b.every(Boolean) ? { p: "draw" } : null;
}

/** Minimax with alpha-beta; scores are from O's (the computer's) point of view. */
function minimax(b, me, depth, alpha, beta) {
  const r = outcome(b);
  if (r) return r.p === "O" ? 10 - depth : r.p === "X" ? depth - 10 : 0;
  let best = me === "O" ? -Infinity : Infinity;
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = me;
    const s = minimax(b, me === "O" ? "X" : "O", depth + 1, alpha, beta);
    b[i] = null;
    if (me === "O") { best = Math.max(best, s); alpha = Math.max(alpha, s); }
    else { best = Math.min(best, s); beta = Math.min(beta, s); }
    if (beta <= alpha) break;
  }
  return best;
}
const free = (b) => b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function bestMove(board) {
  const b = board.slice();
  let top = -Infinity, picks = [];
  for (const i of free(b)) {
    b[i] = "O";
    const s = minimax(b, "X", 1, -Infinity, Infinity);
    b[i] = null;
    if (s > top) { top = s; picks = [i]; } else if (s === top) picks.push(i);
  }
  return pick(picks);
}

const MarkX = () => (
  <svg className="gm-mark gm-x" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M11 11L29 29" pathLength="1" /><path d="M29 11L11 29" pathLength="1" />
  </svg>
);
const MarkO = () => (
  <svg className="gm-mark gm-o" viewBox="0 0 40 40" aria-hidden="true">
    <circle cx="20" cy="20" r="10.5" pathLength="1" transform="rotate(-90 20 20)" />
  </svg>
);
const centre = (i) => [((i % 3) + 0.5) * 100, (Math.floor(i / 3) + 0.5) * 100];

export default function TicTacToe() {
  const win = useWin();
  const activeRef = useRef(true);
  activeRef.current = win ? win.active : true;

  const [level, setLevel] = useState(() => store.get("gmTttLevel", "hard"));
  const [score, setScore] = useState(() => ({ you: 0, draw: 0, cpu: 0, ...store.get("gmTttScore", {}) }));
  const [starter, setStarter] = useState(() => store.get("gmTttStarter", "X"));
  const [board, setBoard] = useState(EMPTY);
  const [turn, setTurn] = useState(starter);
  const [result, setResult] = useState(null);
  const [bumped, setBumped] = useState(null);

  function play(i, p) {
    if (board[i] || result || turn !== p) return;
    const nb = board.slice();
    nb[i] = p;
    setBoard(nb);
    const r = outcome(nb);
    if (r) {
      setResult(r);
      const key = r.p === "X" ? "you" : r.p === "O" ? "cpu" : "draw";
      const ns = { ...score, [key]: score[key] + 1 };
      setScore(ns);
      store.set("gmTttScore", ns);
      setBumped(key + ns[key]);
    } else setTurn(p === "X" ? "O" : "X");
  }

  const playRef = useRef(play);
  playRef.current = play;

  // Computer's move.
  useEffect(() => {
    if (turn !== "O" || result) return;
    const t = setTimeout(() => playRef.current(level === "easy" ? pick(free(board)) : bestMove(board), "O"), 480);
    return () => clearTimeout(t);
  }, [turn, result, board, level]);

  function startRound(first) {
    setStarter(first);
    store.set("gmTttStarter", first);
    setBoard(EMPTY);
    setTurn(first);
    setResult(null);
  }
  const nextRound = () => startRound(starter === "X" ? "O" : "X");
  function changeLevel(l) {
    if (l === level) return;
    setLevel(l);
    store.set("gmTttLevel", l);
    startRound(starter);
  }
  function resetScore() {
    const z = { you: 0, draw: 0, cpu: 0 };
    setScore(z);
    store.set("gmTttScore", z);
    setBumped(null);
  }

  // Keys 1–9 place a mark (reading order); Enter or N starts the next round.
  const keyRef = useRef(null);
  keyRef.current = (e) => {
    if (!activeRef.current || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key) && !result && turn === "X") { e.preventDefault(); play(+e.key - 1, "X"); }
    else if (result && (e.key === "n" || e.key === "N" || (e.key === "Enter" && !e.target.closest?.("button")))) { e.preventDefault(); nextRound(); }
  };
  useEffect(() => {
    const f = (e) => keyRef.current(e);
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, []);

  const winSet = new Set(result?.line || []);
  let status, sc, thinking = false;
  if (result) {
    status = result.p === "X" ? "You win!" : result.p === "O" ? "Computer wins" : "It’s a draw";
    sc = result.p === "X" ? "var(--gm-x)" : result.p === "O" ? "var(--gm-o)" : "var(--text-2)";
  } else if (turn === "X") {
    status = board.every((v) => !v) ? "You start · your move" : "Your move";
    sc = "var(--gm-x)";
  } else {
    status = board.every((v) => !v) ? "Computer starts…" : "Computer is thinking…";
    sc = "var(--gm-o)";
    thinking = true;
  }

  let strike = null;
  if (result?.line) {
    const [a, b] = [centre(result.line[0]), centre(result.line[2])];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ext = 34;
    const ux = (dx / len) * ext, uy = (dy / len) * ext;
    strike = (
      <svg className="gm-ttt-strike" viewBox="0 0 300 300" aria-hidden="true">
        <line x1={a[0] - ux} y1={a[1] - uy} x2={b[0] + ux} y2={b[1] + uy} pathLength="1"
          stroke={result.p === "X" ? "var(--gm-x)" : "var(--gm-o)"} />
      </svg>
    );
  }

  const tile = (key, label) => (
    <div className={"gm-ttt-tile gm-" + key}>
      <span>{label}</span>
      <b key={bumped && bumped.startsWith(key) ? bumped : key} className={bumped && bumped.startsWith(key) ? "gm-bump" : ""}>{score[key]}</b>
    </div>
  );

  return (
    <div className="main gm gm-ttt">
      <div className="gm-bar">
        <div className="gm-stats">
          <div className="gm-seg" role="radiogroup" aria-label="Difficulty">
            {["easy", "hard"].map((l) => (
              <button key={l} role="radio" aria-checked={level === l} className={level === l ? "gm-sel" : ""} onClick={() => changeLevel(l)}>
                {l === "easy" ? "Easy" : "Hard"}
              </button>
            ))}
          </div>
        </div>
        <button className="gm-btn gm-ghost" onClick={resetScore}>Reset score</button>
      </div>

      <div className="gm-ttt-score">
        {tile("you", "You · X")}
        {tile("draw", "Draw")}
        {tile("cpu", "Computer · O")}
      </div>

      <div className="gm-ttt-wrap">
        <div className="gm-ttt-board">
          <div className="gm-ttt-grid" role="group" aria-label="Tic-Tac-Toe board">
            {board.map((v, i) => {
              const can = !v && !result && turn === "X";
              const cls = ["gm-ttt-cell", can && "gm-can", winSet.has(i) && "gm-win", result && !winSet.has(i) && "gm-dim"].filter(Boolean).join(" ");
              return (
                <button key={i} className={cls} style={{ "--mc": v === "O" ? "var(--gm-o)" : "var(--gm-x)" }}
                  onClick={() => play(i, "X")} aria-label={`Square ${i + 1}${v ? (v === "X" ? ", you" : ", computer") : ""}`}>
                  {v === "X" ? <MarkX /> : v === "O" ? <MarkO /> : null}
                </button>
              );
            })}
            {strike}
          </div>
        </div>
      </div>

      <div className="gm-ttt-foot">
        <div className={"gm-ttt-status" + (thinking ? " gm-think" : "")} style={{ "--sc": sc }} aria-live="polite">
          <i />{status}
        </div>
        {result && <button className="gm-btn" onClick={nextRound}>Next round</button>}
      </div>
    </div>
  );
}
