import { useEffect, useRef, useState } from "react";
import { store } from "../lib/util";
import { useWin } from "../os/Window";

const N = 20, SIZE = 400, C = SIZE / N;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const KEYS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right" };

export default function Snake() {
  const win = useWin();
  const canvas = useRef(null);
  const game = useRef(null);
  const activeRef = useRef(win.active);
  activeRef.current = win.active;
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => store.get("snakeBest", 0));
  const [screen, setScreen] = useState("start"); // start | play | over

  useEffect(() => {
    const ctx = canvas.current.getContext("2d");
    const g = { snake: [], dir: DIRS.right, next: DIRS.right, food: [0, 0], score: 0, running: false, paused: false, last: 0 };
    game.current = g;

    const place = () => {
      do { g.food = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)]; }
      while (g.snake.some((s) => s[0] === g.food[0] && s[1] === g.food[1]));
    };
    const reset = () => { g.snake = [[10, 10], [9, 10], [8, 10]]; g.dir = g.next = DIRS.right; g.score = 0; setScore(0); place(); };
    const draw = () => {
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = "rgba(255,255,255,.03)";
      for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if ((x + y) % 2) ctx.fillRect(x * C, y * C, C, C);
      ctx.fillStyle = "#ff453a";
      ctx.beginPath(); ctx.arc(g.food[0] * C + C / 2, g.food[1] * C + C / 2, C / 2.6, 0, 7); ctx.fill();
      g.snake.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? "#86ffa5" : `hsl(140, 80%, ${Math.max(35, 62 - i)}%)`;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(s[0] * C + 1, s[1] * C + 1, C - 2, C - 2, 5);
        else ctx.rect(s[0] * C + 1, s[1] * C + 1, C - 2, C - 2);
        ctx.fill();
      });
    };
    const end = () => {
      g.running = false;
      const b = Math.max(g.score, store.get("snakeBest", 0));
      store.set("snakeBest", b);
      setBest(b);
      setScreen("over");
    };
    const step = () => {
      g.dir = g.next;
      const head = [g.snake[0][0] + g.dir[0], g.snake[0][1] + g.dir[1]];
      if (head[0] < 0 || head[1] < 0 || head[0] >= N || head[1] >= N || g.snake.some((s) => s[0] === head[0] && s[1] === head[1])) return end();
      g.snake.unshift(head);
      if (head[0] === g.food[0] && head[1] === g.food[1]) { g.score++; setScore(g.score); place(); }
      else g.snake.pop();
      draw();
    };
    let raf = 0;
    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      if (!g.running || g.paused) return;
      if (t - g.last > Math.max(60, 125 - g.score * 3)) { g.last = t; step(); }
    };
    g.turn = (d) => { const v = DIRS[d]; if (v && !(v[0] === -g.dir[0] && v[1] === -g.dir[1])) g.next = v; };
    g.start = () => { reset(); draw(); g.running = true; g.paused = false; setScreen("play"); };

    const onKey = (e) => {
      if (!activeRef.current || !g.running) return;
      if (KEYS[e.key]) { e.preventDefault(); g.turn(KEYS[e.key]); }
      else if (e.key === " ") { e.preventDefault(); g.paused = !g.paused; }
    };
    let touch = null;
    const onTouchStart = (e) => { touch = e.touches[0]; };
    const onTouchEnd = (e) => {
      if (!touch) return;
      const t = e.changedTouches[0], dx = t.clientX - touch.clientX, dy = t.clientY - touch.clientY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) g.turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
      touch = null;
    };
    const cv = canvas.current;
    addEventListener("keydown", onKey);
    cv.addEventListener("touchstart", onTouchStart, { passive: true });
    cv.addEventListener("touchend", onTouchEnd);
    reset(); draw();
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
      cv.removeEventListener("touchstart", onTouchStart);
      cv.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  const pad = (d, label) => (
    <button onPointerDown={(e) => { e.preventDefault(); game.current.turn(d); }}>{label}</button>
  );

  return (
    <div className="snake">
      <div className="hud"><span>SCORE <b>{score}</b></span><span>BEST <b>{best}</b></span></div>
      <canvas ref={canvas} width={SIZE} height={SIZE} aria-label="Snake game" />
      <div className="pad-ctrl"><span />{pad("up", "▲")}<span />{pad("left", "◀")}{pad("down", "▼")}{pad("right", "▶")}</div>
      {screen !== "play" && (
        <div className="over">
          {screen === "start" ? (
            <div><h2>Snake</h2><p>Arrow keys or WASD · Space to pause<br />Swipe or use the buttons on a phone</p><button className="btn" onClick={() => game.current.start()}>Play</button></div>
          ) : (
            <div><h2>Game over</h2><p>Score {score} · Best {best}</p><button className="btn" onClick={() => game.current.start()}>Play again</button></div>
          )}
        </div>
      )}
    </div>
  );
}
