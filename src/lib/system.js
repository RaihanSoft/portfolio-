import { useEffect, useRef, useState } from "react";

/** Wi-Fi glyph with 1–3 bars lit. */
export function wifiGlyph(strength = 3) {
  const arc = (d, on) => `<path d="${d}" fill="currentColor"${on ? "" : ' opacity=".28"'}/>`;
  return `<svg viewBox="0 0 20 16">${arc("M10 14.2l2.2-2.6a3.2 3.2 0 0 0-4.4 0z", true)}${arc("M5.4 9.1a6.8 6.8 0 0 1 9.2 0l1.5-1.7a9.1 9.1 0 0 0-12.2 0z", strength >= 2)}${arc("M2.2 5.4a11.6 11.6 0 0 1 15.6 0l1.5-1.7a13.9 13.9 0 0 0-18.6 0z", strength >= 3)}</svg>`;
}

export const LOCK_GLYPH = '<svg viewBox="0 0 12 14"><rect x="1.5" y="6" width="9" height="7" rx="1.5" fill="currentColor"/><path d="M3.5 6V4.3a2.5 2.5 0 0 1 5 0V6" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';

/** Battery glyph that shows the real charge level; red when low, yellow in Low Power Mode, a bolt while charging. */
export function batteryGlyph(level = 1, charging = false, lowPower = false) {
  const w = Math.max(1.5, 17 * Math.max(0, Math.min(1, level)));
  const fill = charging ? "#34c759" : lowPower ? "#ffcc00" : level <= 0.2 ? "#ff3b30" : "currentColor";
  const bolt = charging ? '<path d="M13.2 2.6L9 7.6h3.1l-1.3 4.2 4.4-5.3h-3.2z" fill="#fff" stroke="rgba(0,0,0,.45)" stroke-width=".5"/>' : "";
  return `<svg viewBox="0 0 28 14"><rect x="1" y="1.5" width="22" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".55"/><rect x="3" y="3.5" width="${w.toFixed(1)}" height="7" rx="1.5" fill="${fill}"/><path d="M25 5v4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>${bolt}</svg>`;
}

let batteryPromise = null;
const EVENTS = ["levelchange", "chargingchange", "chargingtimechange", "dischargingtimechange"];

/**
 * The device battery, live, from the Battery Status API (Chrome, Edge, Opera).
 * `supported` is null while checking and false in browsers that don't share it.
 */
export function useBattery() {
  const [s, setS] = useState({ supported: null, level: 1, charging: true, chargingTime: Infinity, dischargingTime: Infinity });
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.getBattery) { setS((x) => ({ ...x, supported: false })); return; }
    let b = null, alive = true;
    const read = () => { if (alive && b) setS({ supported: true, level: b.level, charging: b.charging, chargingTime: b.chargingTime, dischargingTime: b.dischargingTime }); };
    (batteryPromise ||= navigator.getBattery())
      .then((x) => { b = x; read(); EVENTS.forEach((e) => b.addEventListener(e, read)); })
      .catch(() => alive && setS((x) => ({ ...x, supported: false })));
    return () => { alive = false; if (b) EVENTS.forEach((e) => b.removeEventListener(e, read)); };
  }, []);
  return s;
}

/** 5400 → "1:30". */
export function fmtDuration(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return "";
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
  return `${h}:${String(m).padStart(2, "0")}`;
}

/** One line describing the battery, as the menu and Settings show it. */
export function batteryStatus(b) {
  if (b.supported === false) return "This browser doesn't share battery details.";
  if (b.supported === null) return "Checking…";
  if (b.charging) return b.level >= 1 ? "Fully charged" : fmtDuration(b.chargingTime) ? `${fmtDuration(b.chargingTime)} until full` : "Charging";
  return fmtDuration(b.dischargingTime) ? `${fmtDuration(b.dischargingTime)} remaining` : "On battery power";
}

/** Speaker with 0–3 sound waves for the volume level (a slash when muted). */
export function volumeGlyph(v = 0.6) {
  const waves = v <= 0 ? 0 : v < 0.34 ? 1 : v < 0.67 ? 2 : 3;
  const arcs = ["M13.2 7.6a3.4 3.4 0 0 1 0 4.8", "M15.4 5.4a6.5 6.5 0 0 1 0 9.2", "M17.6 3.2a9.6 9.6 0 0 1 0 13.6"];
  return `<svg viewBox="0 0 20 20" fill="none"><path d="M3 7.6h2.6L9.6 4.2v11.6L5.6 12.4H3z" fill="currentColor"/>${
    v <= 0 ? '<path d="M13 7.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'
      : arcs.map((d, i) => `<path d="${d}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity="${i < waves ? 1 : 0.28}"/>`).join("")}</svg>`;
}
/** A filled sun: the menu bar's Display (brightness) icon. */
export const BRIGHT_GLYPH = '<svg viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="3.6" fill="currentColor"/><path d="M10 1.8v2.2M10 16v2.2M1.8 10H4M16 10h2.2M4.2 4.2l1.6 1.6M14.2 14.2l1.6 1.6M4.2 15.8l1.6-1.6M14.2 5.8l1.6-1.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

/* ---------------------------------------------------------------- real network */
// Browsers don't reveal Wi-Fi network names or nearby networks, but they do report whether the device is online
// and (in Chromium) an estimate of the link: type, speed and round-trip time. Latency is measured for real.
const conn = () => navigator.connection || navigator.mozConnection || navigator.webkitConnection;
const readNet = () => {
  const c = conn();
  return { online: navigator.onLine, type: c?.type, effectiveType: c?.effectiveType, downlink: c?.downlink, rtt: c?.rtt, saveData: !!c?.saveData, detailed: !!c };
};
/** Time one tiny request to a public connectivity-check endpoint (no data is sent). */
async function pingOnce() {
  const t = performance.now();
  await fetch("https://www.gstatic.com/generate_204?_=" + Date.now(), { mode: "no-cors", cache: "no-store" });
  return performance.now() - t;
}
/** Median of a few pings in ms, or null when the internet can't be reached. */
export async function measureLatency(n = 3) {
  const times = [];
  for (let i = 0; i < n; i++) { try { times.push(await pingOnce()); } catch { return null; } }
  times.sort((x, y) => x - y);
  return Math.round(times[Math.floor(times.length / 2)]);
}
/**
 * The device's live connection. With measure=true it also pings (now and every 15 s) to get a real latency
 * and to notice "connected to Wi-Fi but no internet".
 */
export function useNetwork(measure = false) {
  const [net, setNet] = useState(readNet);
  const [ping, setPing] = useState({ ms: undefined, at: 0, testing: false });
  const alive = useRef(true);
  const test = async () => {
    if (!navigator.onLine) { setPing({ ms: null, at: Date.now(), testing: false }); return; }
    setPing((p) => ({ ...p, testing: true }));
    const ms = await measureLatency();
    if (alive.current) setPing({ ms, at: Date.now(), testing: false });
  };
  useEffect(() => {
    alive.current = true;
    const up = () => { setNet(readNet()); if (measure) test(); };
    const c = conn();
    addEventListener("online", up); addEventListener("offline", up); c?.addEventListener?.("change", up);
    let t;
    if (measure) { test(); t = setInterval(test, 15000); }
    return () => { alive.current = false; removeEventListener("online", up); removeEventListener("offline", up); c?.removeEventListener?.("change", up); clearInterval(t); };
  }, [measure]);
  const reachable = net.online && ping.ms !== null;
  return { ...net, reachable, latency: ping.ms, testing: ping.testing, retest: test, ...netInfo(net, ping.ms) };
}
/** Signal bars (0–3), a friendly connection name and a quality word, from what the browser reports. */
function netInfo(n, ms) {
  if (!n.online || ms === null) return { bars: 0, kind: n.online ? "No internet" : "Offline", quality: "Offline" };
  const kind = { wifi: "Wi-Fi", ethernet: "Ethernet", cellular: "Mobile Data", bluetooth: "Bluetooth", wimax: "WiMAX" }[n.type] || "Internet";
  const rtt = ms ?? n.rtt;
  let bars = 3;
  if (n.effectiveType === "slow-2g" || n.effectiveType === "2g" || rtt > 600) bars = 1;
  else if (n.effectiveType === "3g" || rtt > 250 || (n.downlink != null && n.downlink < 2)) bars = 2;
  return { bars, kind, quality: ["Offline", "Weak", "Good", "Excellent"][bars] };
}
