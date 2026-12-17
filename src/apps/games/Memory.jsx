import { useEffect, useRef, useState } from "react";
import { store } from "../../lib/util";
import "./games.css";

const SYMBOLS = [
  { name: "Star", color: "#f5a623", d: "M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.4L12 17.4l-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z" },
  { name: "Heart", color: "#ff375f", d: "M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.8 3.8 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.4 0 5.6 3.3 4.4 6.7C19.5 15.9 12 20.5 12 20.5z" },
  { name: "Moon", color: "#5e5ce6", d: "M19.5 14.8A8.3 8.3 0 0 1 9.2 4.5a8.3 8.3 0 1 0 10.3 10.3z" },
  { name: "Bolt", color: "#ff7a1a", d: "M13.5 2L4.5 13.5h6L9.5 22l9-11.5h-6z" },
  { name: "Drop", color: "#0a84ff", d: "M12 2.5s-6.5 7.2-6.5 11.6a6.5 6.5 0 0 0 13 0C18.5 9.7 12 2.5 12 2.5z" },
  { name: "Leaf", color: "#30c859", d: "M20 4C11 4 4.5 8.5 4.5 15.5c0 1.5.4 2.9 1 4 1.1-3.8 4-7 8-9-3.4 2.6-5.6 5.6-6.6 9.4 1 .5 2.1.6 3.2.6C17.6 20.5 20 13 20 4z" },
  { name: "Gem", color: "#bf5af2", d: "M7 3.5h10l4.5 5.8L12 21 2.5 9.3z" },
  { name: "Cloud", color: "#30b8d8", d: "M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.6 3.8 3.8 0 0 1-.3 7.4z" },
];
const PAIRS = SYMBOLS.length;
const BEST_KEY = "gmMemoryBest";

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const deal = () => shuffle([...SYMBOLS.keys(), ...SYMBOLS.keys()]).map((s) => ({ s, up: false, done: false }));
const fmt = (ms) => {
  const t = Math.floor(ms / 1000);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};
const better = (a, b) => !b || a.moves < b.moves || (a.moves === b.moves && a.time < b.time);

const BACK = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z" fill="#fff" />
  </svg>
);
const MEDAL = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 3.5h10v4.2a5 5 0 0 1-10 0z" fill="#fff" />
    <path d="M7 5H4.5v1.5A3 3 0 0 0 7.4 9.5M17 5h2.5v1.5a3 3 0 0 1-2.9 3" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M10.8 12.4h2.4v3.6h-2.4zM8 20.5c.3-2.4 1.7-4 4-4s3.7 1.6 4 4z" fill="#fff" />
  </svg>
);

export default function Memory() {
  const [cards, setCards] = useState(deal);
  const [open, setOpen] = useState([]); // indexes face-up but not matched yet
  const [miss, setMiss] = useState([]);
  const [moves, setMoves] = useState(0);
  const [start, setStart] = useState(0);
  const [now, setNow] = useState(0);
  const [won, setWon] = useState(false);
  const [best, setBest] = useState(() => store.get(BEST_KEY, null));
  const [newBest, setNewBest] = useState(false);
  const [round, setRound] = useState(0);
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!start || won) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [start, won]);

  const elapsed = start ? Math.max(0, now - start) : 0;
  const found = cards.filter((c) => c.done).length / 2;

  function newGame() {
    clearTimeout(timer.current);
    setCards(deal());
    setOpen([]);
    setMiss([]);
    setMoves(0);
    setStart(0);
    setNow(0);
    setWon(false);
    setNewBest(false);
    setRound((r) => r + 1);
  }

  function flip(i) {
    if (won) return;
    let base = cards, op = open;
    // A third tap while a mismatched pair is showing flips that pair back straight away.
    if (op.length === 2) {
      clearTimeout(timer.current);
      base = cards.map((c, k) => (op.includes(k) ? { ...c, up: false } : c));
      setMiss([]);
      if (op.includes(i)) { setCards(base); setOpen([]); return; }
      op = [];
    }
    const card = base[i];
    if (card.up || card.done) return;

    const t0 = start || Date.now();
    if (!start) { setStart(t0); setNow(t0); }
    const next = base.map((c, k) => (k === i ? { ...c, up: true } : c));

    if (op.length === 0) { setCards(next); setOpen([i]); return; }

    const j = op[0], m = moves + 1;
    setMoves(m);
    if (next[j].s === next[i].s) {
      const done = next.map((c, k) => (k === i || k === j ? { ...c, done: true } : c));
      setCards(done);
      setOpen([]);
      if (done.every((c) => c.done)) {
        const end = Date.now(), res = { moves: m, time: end - t0 };
        setNow(end);
        setWon(true);
        if (better(res, best)) { store.set(BEST_KEY, res); setBest(res); setNewBest(true); }
      }
    } else {
      setCards(next);
      setOpen([j, i]);
      setMiss([j, i]);
      timer.current = setTimeout(() => {
        setCards((cs) => cs.map((c, k) => (k === i || k === j ? { ...c, up: false } : c)));
        setOpen([]);
        setMiss([]);
      }, 850);
    }
  }

  return (
    <div className="main gm gm-memory">
      <div className="gm-bar">
        <div className="gm-stats">
          <div className="gm-stat"><span>Moves</span><b>{moves}</b></div>
          <div className="gm-stat"><span>Time</span><b>{fmt(elapsed)}</b></div>
          <div className="gm-stat"><span>Pairs</span><b>{found}/{PAIRS}</b></div>
          <div className="gm-stat"><span>Best</span><b>{best ? best.moves : "–"}</b></div>
        </div>
        <button className="gm-btn" onClick={newGame}>New game</button>
      </div>

      <div className="gm-mem-wrap">
        <div className="gm-mem-board" role="group" aria-label="Memory cards">
          {cards.map((c, i) => {
            const sym = SYMBOLS[c.s], shown = c.up || c.done;
            const cls = ["gm-card", shown && "gm-up", c.done && "gm-done", miss.includes(i) && "gm-miss"].filter(Boolean).join(" ");
            return (
              <button key={round + "-" + i} className={cls} style={{ "--d": i, "--c": sym.color }}
                onClick={() => flip(i)} aria-label={shown ? sym.name : "Hidden card " + (i + 1)} aria-pressed={shown}>
                <span className="gm-card-in">
                  <span className="gm-face gm-back">{BACK}</span>
                  <span className="gm-face gm-front">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={sym.d} fill={sym.color} /></svg>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {won && (
        <div className="gm-overlay">
          <div className="gm-panel">
            <div className="gm-medal">{MEDAL}</div>
            <h2>All pairs found!</h2>
            <p>You did it in <b>{moves}</b> moves · <b>{fmt(elapsed)}</b></p>
            {newBest ? <div className="gm-badge">New best</div>
              : best && <p className="gm-sub">Best: <b>{best.moves}</b> moves · <b>{fmt(best.time)}</b></p>}
            <div><button className="gm-btn gm-lg" onClick={newGame}>Play again</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
