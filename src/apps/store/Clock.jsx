import { useEffect, useState, useSyncExternalStore } from "react";
import { store, useClock } from "../../lib/util";
import { useOS } from "../../os/OS";
import { Ico, Seg, storeIconHTML } from "./ui";

/* ---------------------------------------------------------------- tiny external stores
   Stopwatch and timer live outside React, so they keep going while the window is
   minimized — or even closed and reopened. */
function makeStore(init) {
  let s = init;
  const subs = new Set();
  return {
    get: () => s,
    set: (p) => { s = { ...s, ...(typeof p === "function" ? p(s) : p) }; subs.forEach((f) => f()); },
    sub: (f) => { subs.add(f); return () => subs.delete(f); },
  };
}
const sw = makeStore({ running: false, since: 0, acc: 0, laps: [] });
const tm = makeStore({ total: 0, end: 0, left: 0, running: false, active: false });
let notify = null; // latest os.toast + volume, kept fresh by any mounted Clock
let tmTimeout = 0;

const swElapsed = (s) => s.acc + (s.running ? performance.now() - s.since : 0);
const tmLeft = (s) => (s.running ? Math.max(0, s.end - Date.now()) : s.left);

function beep(volume = 0.6) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || volume <= 0) return;
    const ctx = new AC(), t0 = ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * 0.28 + (i >= 3 ? 0.3 : 0);
      o.type = "sine";
      o.frequency.value = i % 3 === 2 ? 1320 : 990;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25 * volume, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.24);
    }
    setTimeout(() => ctx.close(), 2600);
  } catch { /* no audio */ }
}
function scheduleTimer() {
  clearTimeout(tmTimeout);
  const s = tm.get();
  if (!s.running) return;
  tmTimeout = setTimeout(() => {
    const cur = tm.get();
    if (!cur.running) return;
    if (Date.now() < cur.end - 20) { scheduleTimer(); return; } // woke up early (throttled tab)
    tm.set({ running: false, active: false, left: 0 });
    beep(notify?.volume ?? 0.6);
    notify?.toast?.("Timer", `Your ${fmtDur(cur.total)} timer is done.`, storeIconHTML("clock"), true);
  }, Math.min(s.end - Date.now(), 2 ** 31 - 1));
}
const timer = {
  start(ms) { tm.set({ total: ms, end: Date.now() + ms, left: ms, running: true, active: true }); scheduleTimer(); },
  pause() { const s = tm.get(); tm.set({ running: false, left: tmLeft(s) }); clearTimeout(tmTimeout); },
  resume() { const s = tm.get(); tm.set({ running: true, end: Date.now() + s.left }); scheduleTimer(); },
  cancel() { clearTimeout(tmTimeout); tm.set({ running: false, active: false, left: 0 }); },
};

function fmtDur(ms) {
  const m = Math.round(ms / 60000), sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}-second`;
  if (ms % 60000 === 0 || m >= 10) return m >= 60 && m % 60 === 0 ? `${m / 60}-hour` : `${m}-minute`;
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}
const pad = (n) => String(n).padStart(2, "0");
function fmtSW(ms) {
  const cs = Math.floor(ms / 10);
  const m = Math.floor(cs / 6000), s = Math.floor(cs / 100) % 60, c = cs % 100;
  return `${pad(m)}:${pad(s)}.${pad(c)}`;
}
function fmtLeft(ms) {
  const t = Math.ceil(ms / 1000);
  const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** Re-render on every animation frame while `on`. */
function useFrame(on) {
  const [, set] = useState(0);
  useEffect(() => {
    if (!on) return;
    let r = 0;
    const f = () => { set((n) => n + 1); r = requestAnimationFrame(f); };
    r = requestAnimationFrame(f);
    return () => cancelAnimationFrame(r);
  }, [on]);
}

/* ---------------------------------------------------------------- world clock */
const ZONES = [
  ["America/Los_Angeles", "Cupertino"], ["America/Denver", "Denver"], ["America/Chicago", "Chicago"],
  ["America/New_York", "New York"], ["America/Sao_Paulo", "São Paulo"], ["Europe/London", "London"],
  ["Europe/Paris", "Paris"], ["Europe/Berlin", "Berlin"], ["Europe/Istanbul", "Istanbul"],
  ["Africa/Cairo", "Cairo"], ["Africa/Lagos", "Lagos"], ["Asia/Dubai", "Dubai"], ["Asia/Karachi", "Karachi"],
  ["Asia/Kolkata", "Mumbai"], ["Asia/Dhaka", "Dhaka"], ["Asia/Bangkok", "Bangkok"], ["Asia/Singapore", "Singapore"],
  ["Asia/Shanghai", "Beijing"], ["Asia/Tokyo", "Tokyo"], ["Australia/Sydney", "Sydney"], ["Pacific/Auckland", "Auckland"],
  ["Pacific/Honolulu", "Honolulu"],
];
const LOCAL = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; } })();
const cityOf = (z) => (ZONES.find(([id]) => id === z) || [z, z.split("/").pop().replace(/_/g, " ")])[1];
const ZKEY = "app.clock.zones";

/** Wall-clock parts of `d` in time zone `tz`. */
function partsIn(d, tz) {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" })
      .formatToParts(d).map((x) => [x.type, x.value]));
    return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, m: +p.minute, s: +p.second };
  } catch { return null; }
}

function Analog({ h, m, s, size = 64 }) {
  const day = h >= 6 && h < 18;
  const hA = ((h % 12) + m / 60) * 30, mA = (m + s / 60) * 6, sA = s * 6;
  return (
    <svg className={"st-analog" + (day ? "" : " st-night")} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48" className="st-face" />
      {Array.from({ length: 12 }, (_, i) => (
        <text key={i} x={50 + 37 * Math.sin((i + 1) * Math.PI / 6)} y={50 - 37 * Math.cos((i + 1) * Math.PI / 6) + 4.5} textAnchor="middle" className="st-num">{i + 1}</text>
      ))}
      <line x1="50" y1="50" x2="50" y2="27" className="st-hand" strokeWidth="5" transform={`rotate(${hA} 50 50)`} />
      <line x1="50" y1="50" x2="50" y2="14" className="st-hand" strokeWidth="3.4" transform={`rotate(${mA} 50 50)`} />
      <line x1="50" y1="58" x2="50" y2="12" stroke="#ff9f0a" strokeWidth="1.6" transform={`rotate(${sA} 50 50)`} />
      <circle cx="50" cy="50" r="3.2" fill="#ff9f0a" />
    </svg>
  );
}

function WorldClock() {
  const now = useClock(1000);
  const [zones, setZones] = useState(() => store.get(ZKEY, ["America/New_York", "Europe/London", "Asia/Tokyo"]).filter((z) => z !== LOCAL));
  const [adding, setAdding] = useState("");
  const save = (z) => { setZones(z); store.set(ZKEY, z); };
  const local = partsIn(now, LOCAL);
  const localUTC = Date.UTC(local.y, local.mo - 1, local.d, local.h, local.m);
  const available = ZONES.filter(([z]) => z !== LOCAL && !zones.includes(z));

  const card = (z, isLocal) => {
    const p = partsIn(now, z);
    if (!p) return null;
    const diffH = Math.round((Date.UTC(p.y, p.mo - 1, p.d, p.h, p.m) - localUTC) / 60000) / 60;
    const dayDiff = Date.UTC(p.y, p.mo - 1, p.d) - Date.UTC(local.y, local.mo - 1, local.d);
    const dayWord = dayDiff > 0 ? "Tomorrow" : dayDiff < 0 ? "Yesterday" : "Today";
    const off = diffH === 0 ? "" : `, ${diffH > 0 ? "+" : "−"}${Math.abs(diffH)}${Math.abs(diffH) === 1 ? "HR" : "HRS"}`;
    const time = new Date(2000, 0, 1, p.h, p.m).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    return (
      <div key={z} className="st-wc">
        <Analog h={p.h} m={p.m} s={p.s} />
        <div className="st-wc-txt">
          <b>{cityOf(z)}</b>
          <span>{isLocal ? "Local time" : dayWord + off}</span>
        </div>
        <div className="st-wc-time">{time}</div>
        {!isLocal && <button className="st-x" onClick={() => save(zones.filter((x) => x !== z))} aria-label={`Remove ${cityOf(z)}`}><Ico n="x" size={13} /></button>}
      </div>
    );
  };

  return (
    <div className="st-scroll st-pad">
      <div className="st-wc-grid">
        {card(LOCAL, true)}
        {zones.map((z) => card(z, false))}
      </div>
      {available.length > 0 && (
        <div className="st-row st-wc-add">
          <select className="st-input" value={adding} onChange={(e) => setAdding(e.target.value)} aria-label="Add a city">
            <option value="">Add a city…</option>
            {available.map(([z, c]) => <option key={z} value={z}>{c}</option>)}
          </select>
          <button className="st-btn st-sm" disabled={!adding} onClick={() => { save([...zones, adding]); setAdding(""); }}><Ico n="plus" size={14} /> Add</button>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- stopwatch */
function Stopwatch() {
  const s = useSyncExternalStore(sw.sub, sw.get);
  useFrame(s.running);
  const el = swElapsed(s);
  const startStop = () => (s.running ? sw.set({ running: false, acc: swElapsed(s) }) : sw.set({ running: true, since: performance.now() }));
  const lapReset = () => {
    if (s.running) sw.set((cur) => ({ laps: [swElapsed(cur), ...cur.laps] }));
    else sw.set({ acc: 0, laps: [] });
  };
  // Each lap's own duration (laps are stored as totals, newest first).
  const splits = s.laps.map((t, i) => t - (s.laps[i + 1] || 0));
  const best = splits.length > 1 ? Math.min(...splits) : -1, worst = splits.length > 1 ? Math.max(...splits) : -1;
  const curLap = el - (s.laps[0] || 0);

  return (
    <div className="st-sw">
      <div className="st-sw-disp">{fmtSW(el)}</div>
      <div className="st-sw-btns">
        <button className="st-round st-grey" onClick={lapReset} disabled={!s.running && el === 0}>{s.running || el === 0 ? "Lap" : "Reset"}</button>
        <button className={"st-round " + (s.running ? "st-red" : "st-green")} onClick={startStop}>{s.running ? "Stop" : "Start"}</button>
      </div>
      <div className="st-scroll st-laps">
        {(s.laps.length > 0 || s.running) && (
          <div className="st-lap"><span>Lap {s.laps.length + 1}</span><b>{fmtSW(curLap)}</b></div>
        )}
        {splits.map((t, i) => (
          <div key={s.laps.length - i} className={"st-lap" + (t === best ? " st-best" : t === worst ? " st-worst" : "")}>
            <span>Lap {s.laps.length - i}</span><b>{fmtSW(t)}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- timer */
const PRESETS = [1, 3, 5, 10, 15, 30];
function Timer() {
  const s = useSyncExternalStore(tm.sub, tm.get);
  useFrame(s.running);
  const [min, setMin] = useState(() => store.get("app.clock.timerMin", 5));
  const [sec, setSec] = useState(0);
  const custom = (Math.max(0, +min || 0) * 60 + Math.max(0, +sec || 0)) * 1000;
  const start = (ms) => { if (ms > 0) { timer.start(ms); store.set("app.clock.timerMin", +min || 0); } };

  if (!s.active) {
    return (
      <div className="st-tm st-scroll st-pad">
        <div className="st-tm-set">
          <label><input className="st-input" type="number" min="0" max="999" value={min} onChange={(e) => setMin(e.target.value.slice(0, 3))} aria-label="Minutes" /><span>min</span></label>
          <label><input className="st-input" type="number" min="0" max="59" value={sec} onChange={(e) => setSec(e.target.value.slice(0, 2))} aria-label="Seconds" /><span>sec</span></label>
        </div>
        <button className="st-round st-green st-mid" disabled={custom <= 0} onClick={() => start(custom)}>Start</button>
        <div className="st-presets">
          {PRESETS.map((m) => <button key={m} className="st-chip" onClick={() => start(m * 60000)}>{m} min</button>)}
        </div>
      </div>
    );
  }
  const left = tmLeft(s);
  const R = 92, C = 2 * Math.PI * R, frac = s.total ? left / s.total : 0;
  const endsAt = new Date(Date.now() + left).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return (
    <div className="st-tm">
      <div className="st-ring">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r={R} className="st-ring-bg" />
          <circle cx="100" cy="100" r={R} className="st-ring-fg" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} transform="rotate(-90 100 100)" />
        </svg>
        <div className="st-ring-txt">
          <b>{fmtLeft(left)}</b>
          <span>{s.running ? `Ends at ${endsAt}` : "Paused"}</span>
        </div>
      </div>
      <div className="st-sw-btns">
        <button className="st-round st-grey" onClick={timer.cancel}>Cancel</button>
        <button className={"st-round " + (s.running ? "st-orange" : "st-green")} onClick={s.running ? timer.pause : timer.resume}>{s.running ? "Pause" : "Resume"}</button>
      </div>
    </div>
  );
}

export default function Clock() {
  const os = useOS();
  notify = { toast: os?.toast, volume: os?.prefs?.volume ?? 0.6 };
  const [tab, setTab] = useState(() => store.get("app.clock.tab", "world"));
  const pick = (t) => { setTab(t); store.set("app.clock.tab", t); };
  return (
    <div className="main st st-clock">
      <div className="st-tb st-center">
        <Seg value={tab} onChange={pick} label="Clock mode" options={[["world", "World Clock"], ["sw", "Stopwatch"], ["timer", "Timer"]]} />
      </div>
      {tab === "world" ? <WorldClock /> : tab === "sw" ? <Stopwatch /> : <Timer />}
    </div>
  );
}
