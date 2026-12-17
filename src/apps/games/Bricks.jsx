import { useEffect, useRef, useState } from "react";
import { store } from "../../lib/util";
import { useWin } from "../../os/Window";
import "./games.css";

// The game is simulated in a fixed 480×600 world, scaled to fit the window.
const W = 480, H = 600;
const COLS = 10, GAP = 6, SIDE = 16, TOP = 62, BH = 18;
const BW = (W - SIDE * 2 - GAP * (COLS - 1)) / COLS;
const HUES = [350, 18, 40, 150, 185, 212, 255, 290];
const PY = H - 46, PH = 12, R = 7;
const LIVES = 3, BEST_KEY = "gmBricksBest";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function buildLevel(level) {
  const rows = Math.min(5 + Math.floor((level - 1) / 2), 8);
  const pattern = (level - 1) % 4, out = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      const keep = pattern === 0 ? true
        : pattern === 1 ? (r + c) % 2 === 0 || r === rows - 1
        : pattern === 2 ? Math.abs(c - 4.5) <= r + 0.5
        : c % 3 !== 1 || r % 2 === 0;
      if (!keep) continue;
      const hp = (level >= 3 && r === 0) || (level >= 5 && r === 1) ? 2 : 1;
      out.push({ x: SIDE + c * (BW + GAP), y: TOP + r * (BH + GAP), hue: HUES[r % HUES.length], hp, max: hp, pts: (rows - r) * 10 });
    }
  }
  return out;
}
const speedFor = (level) => Math.min(300 * (1 + 0.13 * (level - 1)), 640);
const paddleFor = (level) => Math.max(62, 94 - (level - 1) * 5);

const PAUSE_ICON = <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" /><rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" /></svg>;
const PLAY_ICON = <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.8v10.4a.6.6 0 0 0 .9.5l8.2-5.2a.6.6 0 0 0 0-1L5.4 2.3a.6.6 0 0 0-.9.5z" fill="currentColor" /></svg>;

export default function Bricks() {
  const win = useWin();
  const active = win ? win.active : true;
  const activeRef = useRef(active);
  activeRef.current = active;

  const stage = useRef(null), frame = useRef(null), canvas = useRef(null), game = useRef(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [level, setLevel] = useState(1);
  const [best, setBest] = useState(() => store.get(BEST_KEY, 0));
  const [newBest, setNewBest] = useState(false);
  const [screen, setScreen] = useState("start"); // start | ready | play | paused | over
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    const cv = canvas.current, ctx = cv.getContext("2d");
    const g = {
      state: "start", score: 0, lives: LIVES, level: 1, speed: speedFor(1), bricks: buildLevel(1), parts: [],
      keys: { left: false, right: false }, paddle: { x: W / 2, w: paddleFor(1) }, ball: { x: W / 2, y: PY - R - 1, vx: 0, vy: 0 }, dirty: true,
    };
    game.current = g;
    let bannerT = 0;

    const set = (s) => { g.state = s; g.dirty = true; setScreen(s); };
    const stickBall = () => { const b = g.ball; b.x = g.paddle.x; b.y = PY - R - 1; b.vx = b.vy = 0; };
    const setupLevel = (lv) => {
      g.level = lv; setLevel(lv);
      g.bricks = buildLevel(lv);
      g.speed = speedFor(lv);
      g.paddle.w = paddleFor(lv);
      g.paddle.x = W / 2;
      stickBall();
    };
    g.newGame = () => {
      g.score = 0; setScore(0);
      g.lives = LIVES; setLives(LIVES);
      g.parts = [];
      setNewBest(false);
      setBanner(null);
      setupLevel(1);
      set("ready");
    };
    g.launch = () => {
      const a = ((Math.random() * 44 - 22) * Math.PI) / 180;
      g.ball.vx = g.speed * Math.sin(a);
      g.ball.vy = -g.speed * Math.cos(a);
      set("play");
    };
    g.pause = () => { if (g.state === "play") set("paused"); };
    g.resume = () => { if (g.state === "paused") set("play"); };
    g.primary = () => {
      if (g.state === "start" || g.state === "over") g.newGame();
      else if (g.state === "ready") g.launch();
      else if (g.state === "play") g.pause();
      else if (g.state === "paused") g.resume();
    };

    const burst = (k) => {
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 160;
        g.parts.push({ x: k.x + Math.random() * BW, y: k.y + Math.random() * BH, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.6, hue: k.hue });
      }
    };
    const loseLife = () => {
      g.lives--; setLives(g.lives);
      if (g.lives <= 0) {
        const prev = store.get(BEST_KEY, 0);
        if (g.score > prev) { store.set(BEST_KEY, g.score); setBest(g.score); setNewBest(true); }
        set("over");
      } else { stickBall(); set("ready"); }
    };
    const levelClear = () => {
      const bonus = 100 * g.level;
      g.score += bonus; setScore(g.score);
      setBanner({ text: `Level ${g.level} cleared · +${bonus}`, id: Date.now() });
      clearTimeout(bannerT);
      bannerT = setTimeout(() => setBanner(null), 1800);
      setupLevel(g.level + 1);
      set("ready");
    };
    const hit = (k) => {
      k.hp--;
      if (k.hp > 0) { g.score += 5; setScore(g.score); return false; }
      g.score += k.pts; setScore(g.score);
      burst(k);
      if (!g.bricks.some((x) => x.hp > 0)) { levelClear(); return true; }
      return false;
    };

    // Returns true when the ball step ended the turn (life lost / level cleared).
    const moveBall = (dt) => {
      const b = g.ball, p = g.paddle;
      const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 3)), h = dt / n;
      for (let s = 0; s < n; s++) {
        const px = b.x, py = b.y;
        b.x += b.vx * h; b.y += b.vy * h;
        if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); }
        else if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); }
        if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); }

        if (b.vy > 0 && b.y + R >= PY && py + R <= PY + 4 && Math.abs(b.x - p.x) <= p.w / 2 + R) {
          const off = clamp((b.x - p.x) / (p.w / 2 + R), -1, 1), a = off * 1.08; // up to ~62° from vertical
          g.speed = Math.min(g.speed * 1.006, speedFor(g.level) * 1.2);
          b.vx = g.speed * Math.sin(a);
          b.vy = -g.speed * Math.cos(a);
          b.y = PY - R;
        }

        for (const k of g.bricks) {
          if (k.hp <= 0) continue;
          const cx = clamp(b.x, k.x, k.x + BW), cy = clamp(b.y, k.y, k.y + BH);
          const dx = b.x - cx, dy = b.y - cy;
          if (dx * dx + dy * dy > R * R) continue;
          const inX = px >= k.x && px <= k.x + BW, inY = py >= k.y && py <= k.y + BH;
          if (inX && !inY) b.vy = -b.vy;
          else if (inY && !inX) b.vx = -b.vx;
          else { b.vx = -b.vx; b.vy = -b.vy; }
          b.x = px; b.y = py;
          if (hit(k)) return true;
          break;
        }

        if (b.y - R > H) { loseLife(); return true; }
      }
      return false;
    };

    const update = (dt) => {
      const p = g.paddle;
      if (g.state === "play" || g.state === "ready") {
        const dir = (g.keys.right ? 1 : 0) - (g.keys.left ? 1 : 0);
        if (dir) { p.x += dir * 620 * dt; g.dirty = true; }
        p.x = clamp(p.x, p.w / 2, W - p.w / 2);
        if (g.state === "ready") stickBall();
        else moveBall(dt);
      }
      if (g.parts.length && g.state !== "paused") {
        for (const q of g.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 520 * dt; q.life -= dt; }
        g.parts = g.parts.filter((q) => q.life > 0);
        g.dirty = true;
      }
    };

    const rr = (x, y, w, h, r) => {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
      else ctx.rect(x, y, w, h);
    };
    const draw = () => {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#151935");
      bg.addColorStop(1, "#0b0d1c");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      const glow = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, W * 0.9);
      glow.addColorStop(0, "rgba(130,100,255,.20)");
      glow.addColorStop(1, "rgba(130,100,255,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(255,255,255,.045)";
      for (let x = 12; x < W; x += 24) for (let y = 12; y < H; y += 24) ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);

      for (const k of g.bricks) {
        if (k.hp <= 0) continue;
        const dmg = k.hp < k.max;
        const gr = ctx.createLinearGradient(0, k.y, 0, k.y + BH);
        gr.addColorStop(0, `hsl(${k.hue},95%,${dmg ? 58 : 68}%)`);
        gr.addColorStop(1, `hsl(${k.hue},85%,${dmg ? 40 : 52}%)`);
        ctx.shadowColor = `hsla(${k.hue},90%,60%,.45)`;
        ctx.shadowBlur = 10;
        ctx.fillStyle = gr;
        rr(k.x, k.y, BW, BH, 5); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(255,255,255,.28)";
        rr(k.x + 3, k.y + 2.5, BW - 6, 4, 2); ctx.fill();
        if (k.max > 1) {
          ctx.strokeStyle = dmg ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.75)";
          ctx.lineWidth = 1.5;
          rr(k.x + 1, k.y + 1, BW - 2, BH - 2, 4.5); ctx.stroke();
          if (dmg) {
            ctx.beginPath();
            ctx.moveTo(k.x + BW * 0.3, k.y + 3); ctx.lineTo(k.x + BW * 0.45, k.y + BH * 0.55);
            ctx.lineTo(k.x + BW * 0.38, k.y + BH - 3); ctx.moveTo(k.x + BW * 0.45, k.y + BH * 0.55); ctx.lineTo(k.x + BW * 0.62, k.y + BH * 0.7);
            ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 1.2; ctx.stroke();
          }
        }
      }

      for (const q of g.parts) {
        ctx.globalAlpha = Math.max(0, q.life / 0.6);
        ctx.fillStyle = `hsl(${q.hue},95%,65%)`;
        ctx.fillRect(q.x - 2, q.y - 2, 4, 4);
      }
      ctx.globalAlpha = 1;

      const p = g.paddle, pg = ctx.createLinearGradient(0, PY, 0, PY + PH);
      pg.addColorStop(0, "#ffffff");
      pg.addColorStop(1, "#aab6ff");
      ctx.shadowColor = "rgba(150,170,255,.8)";
      ctx.shadowBlur = 16;
      ctx.fillStyle = pg;
      rr(p.x - p.w / 2, PY, p.w, PH, PH / 2); ctx.fill();

      const b = g.ball;
      ctx.shadowColor = "rgba(255,230,180,.95)";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(b.x, b.y, R, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    };

    // Scale the canvas to the available space, crisp on high-DPI screens.
    const fit = () => {
      const s = stage.current;
      if (!s) return;
      const cw = s.clientWidth, ch = s.clientHeight;
      if (!cw || !ch) { g.pause(); return; } // hidden (e.g. minimised)
      const k = Math.min(cw / W, ch / H);
      const w = Math.max(1, Math.floor(W * k)), h = Math.max(1, Math.floor(H * k));
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      frame.current.style.width = w + "px";
      frame.current.style.height = h + "px";
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
      draw();
      g.dirty = false;
    };
    const ro = new ResizeObserver(fit);
    ro.observe(stage.current);

    let raf = 0, last = 0;
    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      const dt = last ? Math.min((t - last) / 1000, 1 / 30) : 0;
      last = t;
      update(dt);
      if (g.dirty || g.state === "play") { draw(); g.dirty = false; }
    };
    raf = requestAnimationFrame(loop);

    // Pointer: mouse moves the paddle directly; touch drags it relatively. A tap/click launches or pauses.
    const toWorld = (e) => { const r = cv.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * W; };
    const canSteer = () => g.state === "play" || g.state === "ready";
    let drag = null;
    const onMove = (e) => {
      if (e.pointerType === "mouse") {
        if (canSteer()) { g.paddle.x = clamp(toWorld(e), g.paddle.w / 2, W - g.paddle.w / 2); g.dirty = true; }
      } else if (drag && drag.id === e.pointerId) {
        const x = toWorld(e);
        if (canSteer()) { g.paddle.x = clamp(g.paddle.x + (x - drag.x), g.paddle.w / 2, W - g.paddle.w / 2); g.dirty = true; }
        drag.x = x;
      }
      if (drag && drag.id === e.pointerId && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) drag.moved = true;
    };
    const onDown = (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      drag = { id: e.pointerId, x: toWorld(e), sx: e.clientX, sy: e.clientY, moved: false };
      if (e.pointerType !== "mouse") { try { cv.setPointerCapture(e.pointerId); } catch { /* ignore */ } }
    };
    const onUp = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const tap = !drag.moved;
      drag = null;
      if (tap && (g.state === "ready" || g.state === "play")) g.primary();
    };
    const onCancel = () => { drag = null; };

    const KEYMAP = { ArrowLeft: "left", ArrowRight: "right", a: "left", A: "left", d: "right", D: "right" };
    const onKey = (e) => {
      if (!activeRef.current || e.metaKey || e.ctrlKey || e.altKey) return;
      if (KEYMAP[e.key]) {
        e.preventDefault();
        g.keys[KEYMAP[e.key]] = true;
      } else if (e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        if (!e.repeat) g.primary();
      } else if (e.key === "Enter" && (g.state === "start" || g.state === "over") && !e.target.closest?.("button")) {
        e.preventDefault();
        g.newGame();
      } else if (e.key === "p" || e.key === "P" || e.key === "Escape") {
        if (g.state === "play") g.pause();
        else if (g.state === "paused" && e.key !== "Escape") g.resume();
      }
    };
    const onKeyUp = (e) => { if (KEYMAP[e.key]) g.keys[KEYMAP[e.key]] = false; };
    const onVis = () => { if (document.hidden) { g.keys.left = g.keys.right = false; g.pause(); } };
    const onBlur = () => { g.keys.left = g.keys.right = false; g.pause(); };

    const st = stage.current;
    st.addEventListener("pointermove", onMove);
    cv.addEventListener("pointerdown", onDown);
    cv.addEventListener("pointerup", onUp);
    cv.addEventListener("pointercancel", onCancel);
    addEventListener("keydown", onKey);
    addEventListener("keyup", onKeyUp);
    addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(bannerT);
      ro.disconnect();
      st.removeEventListener("pointermove", onMove);
      cv.removeEventListener("pointerdown", onDown);
      cv.removeEventListener("pointerup", onUp);
      cv.removeEventListener("pointercancel", onCancel);
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKeyUp);
      removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // Pause automatically when another window takes focus.
  useEffect(() => {
    const g = game.current;
    if (!active && g) { g.keys.left = g.keys.right = false; g.pause(); }
  }, [active]);

  const act = (fn) => (e) => { e.currentTarget.blur(); fn(); };
  const g = () => game.current;

  return (
    <div className="main gm gm-bricks">
      <div className="gm-bar">
        <div className="gm-stats">
          <div className="gm-stat"><span>Score</span><b>{score}</b></div>
          <div className="gm-stat"><span>Level</span><b>{level}</b></div>
          <div className="gm-stat"><span>Lives</span>
            <b className="gm-lives" aria-label={lives + " lives"}>{Array.from({ length: LIVES }, (_, i) => <i key={i} className={i < lives ? "gm-on" : ""} />)}</b>
          </div>
          <div className="gm-stat"><span>Best</span><b>{best}</b></div>
        </div>
        <div className="gm-actions">
          {(screen === "play" || screen === "paused") && (
            <button className="gm-btn gm-ghost gm-icon" aria-label={screen === "play" ? "Pause" : "Resume"}
              onClick={act(() => (screen === "play" ? g().pause() : g().resume()))}>
              {screen === "play" ? PAUSE_ICON : PLAY_ICON}
            </button>
          )}
          {screen !== "start" && <button className="gm-btn gm-ghost" onClick={act(() => g().newGame())}>New game</button>}
        </div>
      </div>

      <div className="gm-bk-stage" ref={stage}>
        <div className={"gm-bk-frame" + (screen === "play" || screen === "ready" ? "" : " gm-show-cursor")} ref={frame}>
          <canvas ref={canvas} aria-label="Bricks game" />

          {screen === "ready" && <div className="gm-bk-hint">Click, tap or press Space to launch</div>}
          {banner && <div className="gm-bk-banner" key={banner.id}>{banner.text}</div>}

          {screen === "start" && (
            <div className="gm-bk-over">
              <div>
                <h2>Bricks</h2>
                <p>Bounce the ball and clear every brick.<br />Each level is a little faster.</p>
                <p className="gm-keys">Mouse, drag or <kbd>←</kbd> <kbd>→</kbd> to move · <kbd>Space</kbd> launch / pause</p>
                <button className="gm-btn gm-lg" onClick={act(() => g().newGame())}>Play</button>
              </div>
            </div>
          )}
          {screen === "paused" && (
            <div className="gm-bk-over" onClick={() => g().resume()}>
              <div>
                <h2>Paused</h2>
                <p>Level <b>{level}</b> · Score <b>{score}</b></p>
                <button className="gm-btn gm-lg" onClick={act(() => g().resume())}>Resume</button>
              </div>
            </div>
          )}
          {screen === "over" && (
            <div className="gm-bk-over">
              <div>
                <h2>Game over</h2>
                <p>Score <b>{score}</b> · Level <b>{level}</b><br />Best <b>{best}</b></p>
                {newBest && <div className="gm-badge">New best</div>}
                <div><button className="gm-btn gm-lg" onClick={act(() => g().newGame())}>Play again</button></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
