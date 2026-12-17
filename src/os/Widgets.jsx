import "./widgets.css";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import SITE from "../content";
import { avatarStyle, avatarText } from "../lib/icons";
import { store, useClock } from "../lib/util";
import { batteryStatus, useBattery } from "../lib/system";
import { useOS } from "./OS";

/* =====================================================================
   Desktop widgets (macOS Sonoma style) + live weather from Open-Meteo.
   ===================================================================== */

/** Dispatch `window.dispatchEvent(new Event(EDIT_EVENT))` to open "Edit Widgets". */
export const EDIT_EVENT = "pos:edit-widgets";

const MB = 28;            // menu bar height
const EDGE = 8;           // min distance from the screen edges
const LEFT = 16, TOP = MB + 16, GAP = 16;
const S = 170, M = 356;   // small / medium widget sizes
const REFRESH = 15 * 60 * 1000;
const DEFAULT_CITY = String(SITE.location || "").split(",")[0].trim() || "London";

export const WIDGETS = [
  { id: "weather", name: "Weather", size: "m", desc: "Live conditions and a 5-day forecast" },
  { id: "clock", name: "Clock", size: "s", desc: "Analog clock with today's date" },
  { id: "calendar", name: "Calendar", size: "s", desc: "This month at a glance" },
  { id: "profile", name: "Profile", size: "s", desc: "Availability and a quick hello" },
  { id: "battery", name: "Batteries", size: "s", desc: "This device's charge level" },
  { id: "tips", name: "Tips", size: "s", desc: "Little tricks for exploring" },
];
const BY_ID = Object.fromEntries(WIDGETS.map((w) => [w.id, w]));
const dims = (id) => (BY_ID[id].size === "m" ? { w: M, h: S } : { w: S, h: S });

/* ---------------------------------------------------------------- shared widget state */
const KEY = "widgets";
const num = (v) => typeof v === "number" && Number.isFinite(v);
function cleanPlace(p) {
  if (!p || !num(p.lat) || !num(p.lon)) return null;
  return { label: String(p.label || "Location").slice(0, 60), region: String(p.region || "").slice(0, 80), lat: p.lat, lon: p.lon, mine: !!p.mine };
}
function loadWidgets() {
  const s = store.get(KEY, null) || {};
  const shown = {};
  WIDGETS.forEach((w) => { shown[w.id] = s.shown && typeof s.shown[w.id] === "boolean" ? s.shown[w.id] : true; });
  const pos = {};
  if (s.pos && typeof s.pos === "object") {
    for (const [k, v] of Object.entries(s.pos)) if (BY_ID[k] && v && num(v.x) && num(v.y)) pos[k] = { x: v.x, y: v.y };
  }
  return { shown, pos, unit: s.unit === "f" ? "f" : "c", place: cleanPlace(s.place), editing: false };
}

let wState = loadWidgets();
const wSubs = new Set();
const wSubscribe = (f) => { wSubs.add(f); return () => wSubs.delete(f); };
function setWidgets(patch) {
  const p = typeof patch === "function" ? patch(wState) : patch;
  wState = { ...wState, ...p };
  const keep = { ...wState };
  delete keep.editing; // edit mode is never persisted
  store.set(KEY, keep);
  wSubs.forEach((f) => f());
}

/** Live widget settings: { shown, pos, unit: "c"|"f", place, editing }. */
export const useWidgets = () => useSyncExternalStore(wSubscribe, () => wState);

export const widgetActions = {
  show: (id, on) => setWidgets((s) => ({ shown: { ...s.shown, [id]: !!on } })),
  setUnit: (u) => setWidgets({ unit: u === "f" ? "f" : "c" }),
  setPlace: (place) => setWidgets({ place: cleanPlace(place) }),
  resetLayout: () => setWidgets({ pos: {} }),
  edit: (on) => setWidgets({ editing: !!on }),
};

/* ---------------------------------------------------------------- weather data */
const WX_KEY = "weather";
const validData = (d) => d && d.current && Array.isArray(d.daily) && num(d.lat) && num(d.lon);
let wx = (() => {
  const c = store.get(WX_KEY, null);
  return c && validData(c.data) && num(c.at)
    ? { status: "ok", data: c.data, at: c.at, key: c.key, error: null }
    : { status: "idle", data: null, at: 0, key: null, error: null };
})();
const wxSubs = new Set();
const wxSubscribe = (f) => { wxSubs.add(f); return () => wxSubs.delete(f); };
const setWx = (p) => { wx = { ...wx, ...p }; wxSubs.forEach((f) => f()); };
const placeKey = (place) => (place ? `${place.lat.toFixed(2)},${place.lon.toFixed(2)}` : "city:" + DEFAULT_CITY.toLowerCase());

/** fetch → JSON with a timeout. No cookies, no referrer: only the query itself is sent. */
async function getJSON(url, ms = 12000) {
  const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const t = setTimeout(() => ctl && ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl ? ctl.signal : undefined, credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" });
    if (!r.ok) throw new Error(`The weather service answered with an error (${r.status}).`);
    return await r.json();
  } catch (e) {
    if (e && e.name === "AbortError") throw new Error("The weather service took too long to answer.");
    if (e instanceof TypeError) throw new Error("Couldn't reach the weather service.");
    throw e;
  } finally {
    clearTimeout(t);
  }
}

/** "Paris, France" → best match from Open-Meteo geocoding. */
async function geocode(q) {
  const [city, ...rest] = String(q).split(",").map((s) => s.trim()).filter(Boolean);
  if (!city) throw new Error("Type a city name.");
  const hint = rest.join(" ").toLowerCase();
  const j = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=${hint ? 10 : 1}&language=en&format=json`);
  const list = (j && Array.isArray(j.results) && j.results) || [];
  const match = (r) => [r.country, r.admin1, r.country_code].some((x) => x && (x.toLowerCase().includes(hint) || hint.includes(x.toLowerCase())));
  const r = (hint && list.find(match)) || list[0];
  if (!r || !num(r.latitude) || !num(r.longitude)) throw new Error(`Couldn't find “${city}”.`);
  return { label: r.name, region: [r.admin1, r.country].filter((x, i, a) => x && a.indexOf(x) === i).join(", "), lat: +r.latitude.toFixed(3), lon: +r.longitude.toFixed(3) };
}

const forecastURL = (lat, lon) =>
  `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
  "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day" +
  "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5";

function parseForecast(j, loc) {
  const c = j && j.current, d = j && j.daily;
  if (!c || !d || !Array.isArray(d.time)) throw new Error("The weather service sent something unexpected.");
  return {
    label: loc.label, region: loc.region || "", lat: loc.lat, lon: loc.lon, mine: !!loc.mine,
    current: { temp: c.temperature_2m, feels: c.apparent_temperature, hum: c.relative_humidity_2m, wind: c.wind_speed_10m, code: c.weather_code, day: c.is_day !== 0 },
    daily: d.time.slice(0, 5).map((t, i) => ({ date: t, code: d.weather_code?.[i], hi: d.temperature_2m_max?.[i], lo: d.temperature_2m_min?.[i] })),
  };
}

let inflight = null;
/** Fetch the forecast for the current place (skipped when fresh unless forced; concurrent calls share one request). */
function refreshWeather(force = false) {
  const place = wState.place;
  const key = placeKey(place);
  if (inflight && inflight.key === key) return inflight.p;
  if (!force && wx.key === key && wx.data && Date.now() - wx.at < REFRESH - 30000) return Promise.resolve();
  const prev = wx.key === key ? wx.data : null;
  setWx(prev ? { status: "loading", error: null } : { status: "loading", error: null, data: null, at: 0, key });
  const p = (async () => {
    let loc = place;
    if (!loc) loc = prev ? { label: prev.label, region: prev.region, lat: prev.lat, lon: prev.lon } : await geocode(DEFAULT_CITY);
    return parseForecast(await getJSON(forecastURL(loc.lat, loc.lon)), loc);
  })().then(
    (data) => {
      if (placeKey(wState.place) !== key) return; // the place changed while we were loading
      const at = Date.now();
      store.set(WX_KEY, { key, at, data });
      setWx({ status: "ok", data, at, key, error: null });
    },
    (err) => {
      if (placeKey(wState.place) !== key) return;
      setWx({ status: "error", error: (err && err.message) || "Couldn't load the weather." });
    },
  ).finally(() => { if (inflight && inflight.key === key) inflight = null; });
  inflight = { key, p };
  return p;
}

/** Set the weather city by name (geocoded). Empty name → back to SITE.location. */
export async function setWeatherCity(name) {
  const q = String(name || "").trim();
  if (!q) { widgetActions.setPlace(null); return null; }
  const place = await geocode(q);
  widgetActions.setPlace(place);
  return place;
}

/** Ask the browser for the visitor's position (only ever called from a click). Coordinates are rounded to ~1 km. */
export function locateMe() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) { reject(new Error("This browser can't share your location.")); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const place = { label: "My Location", region: "", lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2), mine: true };
        widgetActions.setPlace(place);
        resolve(place);
      },
      (e) => reject(new Error(e && e.code === 1 ? "Location access was denied." : "Couldn't find your location.")),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 10 * 60 * 1000 },
    );
  });
}

/**
 * Live weather shared by every widget. Shows the cached forecast instantly,
 * refreshes every 15 minutes while online, and never fetches when Wi-Fi is off.
 */
export function useWeather() {
  const os = useOS();
  const online = !os || !os.prefs || os.prefs.wifi !== false;
  const w = useSyncExternalStore(wxSubscribe, () => wx);
  const cfg = useWidgets();
  const key = placeKey(cfg.place);
  useEffect(() => {
    if (!online) return;
    refreshWeather();
    const t = setInterval(() => refreshWeather(), REFRESH);
    const vis = () => { if (document.visibilityState === "visible") refreshWeather(); };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, [online, key]);
  const mine = w.key === key;
  return {
    status: mine ? w.status : "loading", error: mine ? w.error : null, data: mine ? w.data : null, at: mine ? w.at : 0,
    online, unit: cfg.unit, place: cfg.place,
    refresh: () => (online ? refreshWeather(true) : Promise.resolve()),
  };
}

/* ---------------------------------------------------------------- weather helpers */
const WMO = {
  0: ["Clear", "clear"], 1: ["Mostly Clear", "clear"], 2: ["Partly Cloudy", "partly"], 3: ["Cloudy", "cloudy"],
  45: ["Fog", "fog"], 48: ["Freezing Fog", "fog"],
  51: ["Light Drizzle", "drizzle"], 53: ["Drizzle", "drizzle"], 55: ["Heavy Drizzle", "drizzle"],
  56: ["Freezing Drizzle", "drizzle"], 57: ["Freezing Drizzle", "drizzle"],
  61: ["Light Rain", "rain"], 63: ["Rain", "rain"], 65: ["Heavy Rain", "rain"],
  66: ["Freezing Rain", "rain"], 67: ["Freezing Rain", "rain"],
  71: ["Light Snow", "snow"], 73: ["Snow", "snow"], 75: ["Heavy Snow", "snow"], 77: ["Snow Grains", "snow"],
  80: ["Showers", "rain"], 81: ["Showers", "rain"], 82: ["Heavy Showers", "rain"],
  85: ["Snow Showers", "snow"], 86: ["Heavy Snow Showers", "snow"],
  95: ["Thunderstorms", "storm"], 96: ["Thunderstorms & Hail", "storm"], 99: ["Thunderstorms & Hail", "storm"],
};
export const wmo = (code) => { const [label, kind] = WMO[code] || ["Unknown", "cloudy"]; return { label, kind }; };

const SKY = {
  clear: ["#2a7de1", "#6fb8f5", "#0b1236", "#2a3770"],
  partly: ["#3b82d6", "#89bbe8", "#121a3d", "#3a456f"],
  cloudy: ["#617288", "#9fb0c3", "#1e232d", "#424b5b"],
  fog: ["#7a8590", "#b6bec7", "#24282e", "#4a5058"],
  drizzle: ["#4f6780", "#8599ae", "#17202c", "#3a485c"],
  rain: ["#415670", "#75899f", "#121a25", "#334056"],
  snow: ["#7d98b6", "#c8d7e7", "#232e47", "#56637d"],
  storm: ["#2c2e48", "#5c5578", "#0f1022", "#36304f"],
};
const skyBg = (kind, day) => {
  const c = SKY[kind] || SKY.cloudy;
  return `linear-gradient(170deg, ${day ? c[0] : c[2]} 0%, ${day ? c[1] : c[3]} 100%)`;
};
const toUnit = (c, unit) => (unit === "f" ? (c * 9) / 5 + 32 : c);
const deg = (c, unit) => (num(c) ? Math.round(toUnit(c, unit)) + "°" : "--");
const windStr = (kmh, unit) => (num(kmh) ? (unit === "f" ? `${Math.round(kmh / 1.609)} mph` : `${Math.round(kmh)} km/h`) : "--");
const ago = (t) => {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};
const dayName = (iso, i) => {
  if (i === 0) return "Today";
  const [y, m, d] = String(iso).split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return isNaN(dt) ? "" : dt.toLocaleDateString(undefined, { weekday: "short" });
};

/* ---------------------------------------------------------------- icons */
const CLOUD = "M9.5 24h13.2a5.3 5.3 0 0 0 .7-10.55 7.3 7.3 0 0 0-13.9 2.1A4.25 4.25 0 0 0 9.5 24z";
function sunG(s = 1, tx = 0, ty = 0) {
  return (
    <g transform={`translate(${tx} ${ty}) scale(${s})`}>
      <g stroke="#ffd23f" strokeWidth="2.2" strokeLinecap="round">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <line key={a} x1="16" y1="3" x2="16" y2="5.8" transform={`rotate(${a} 16 16)`} />)}
      </g>
      <circle cx="16" cy="16" r="6.4" fill="#ffd23f" />
    </g>
  );
}
const moonG = (s = 1, tx = 0, ty = 0) => (
  <g transform={`translate(${tx} ${ty}) scale(${s})`}><path d="M20.5 5.2a10.5 10.5 0 1 0 6.3 16.3A8.6 8.6 0 0 1 20.5 5.2z" fill="#f4efc8" /></g>
);
const cloudG = (fill = "#fff", ty = 0, tx = 0, s = 1) => <path d={CLOUD} fill={fill} transform={`translate(${tx} ${ty}) scale(${s})`} />;

/** Weather glyph for a WMO code, day/night aware. */
export function WxIcon({ code, day = true, size = 28 }) {
  const { kind } = wmo(code);
  const orb = day ? sunG : moonG;
  let g;
  switch (kind) {
    case "clear": g = orb(); break;
    case "partly": g = <>{orb(0.72, -0.5, -0.5)}{cloudG("#fff", 4)}</>; break;
    case "cloudy": g = <>{cloudG("#cfd6df", -3, 5, 0.8)}{cloudG("#fff", 2)}</>; break;
    case "fog": g = <>{cloudG("#fff", -4)}<g stroke="#e8edf3" strokeWidth="2" strokeLinecap="round"><line x1="7" y1="24.5" x2="25" y2="24.5" /><line x1="10" y1="28.5" x2="22" y2="28.5" /></g></>; break;
    case "drizzle": g = <>{cloudG("#fff", -4)}<g fill="#8fd0ff">{[[11, 25], [16, 27.5], [21, 25], [13.5, 29.5], [18.5, 30]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.2" />)}</g></>; break;
    case "rain": g = <>{cloudG("#fff", -4)}<g stroke="#7cc6ff" strokeWidth="2" strokeLinecap="round">{[11, 16, 21].map((x) => <line key={x} x1={x} y1="23" x2={x - 2} y2="29" />)}</g></>; break;
    case "snow": g = <>{cloudG("#fff", -4)}<g fill="#fff">{[[10.5, 25], [16, 27], [21.5, 25], [13, 30], [19, 30.5]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.5" />)}</g></>; break;
    case "storm": g = <>{cloudG("#dfe3ea", -4)}<path d="M17.5 19.5l-5 6.5h3.6l-1.6 5.2 6-7.4h-3.7l1.8-4.3z" fill="#ffd23f" /></>; break;
    default: g = cloudG();
  }
  return <svg className="wx-ic" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">{g}</svg>;
}

const ARROW = <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M11 1L1 5.2l4.3.9.9 4.3z" fill="currentColor" /></svg>;
const WIFI_OFF = (
  <svg viewBox="0 0 20 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
    <path d="M2 6.2a11.6 11.6 0 0 1 16 0M5 9.4a7.2 7.2 0 0 1 10 0M8 12.5a2.9 2.9 0 0 1 4 0" /><path d="M3 2l14 14" />
  </svg>
);
const BULB = (
  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5a5.5 5.5 0 0 0-3.3 9.9c.5.4.8 1 .8 1.6v.5h5v-.5c0-.6.3-1.2.8-1.6A5.5 5.5 0 0 0 10 2.5z" fill="currentColor" /><rect x="7.5" y="15.3" width="5" height="1.6" rx=".8" fill="currentColor" /><rect x="8.3" y="17.6" width="3.4" height="1.4" rx=".7" fill="currentColor" /></svg>
);
const LAPTOP = (
  <svg viewBox="0 0 24 16" aria-hidden="true"><rect x="4" y="1.5" width="16" height="10.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M1.5 13.3h21l-1.2 1.7H2.7z" fill="currentColor" /></svg>
);
const BOLT = <svg viewBox="0 0 10 14" aria-hidden="true"><path d="M6 0L0 8h3.6L2.8 14 10 5.6H6.2z" fill="currentColor" /></svg>;
const MINI_CLOCK = (
  <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round"><circle cx="10" cy="10" r="7.5" strokeWidth="1.6" /><path d="M10 5.5V10l3 2" strokeWidth="1.8" /></svg>
);

/** Small coloured tile used in the gallery. */
function Glyph({ id }) {
  const d = new Date();
  const g = {
    weather: [skyBg("partly", true), <WxIcon key="w" code={2} size={22} />],
    clock: ["#1c1c1e", MINI_CLOCK],
    calendar: ["#ff3b30", <b key="c">{d.getDate()}</b>],
    profile: ["linear-gradient(135deg,#0a84ff,#5e5ce6)", <b key="p">{avatarText() || "•"}</b>],
    battery: ["#30d158", LAPTOP],
    tips: ["#ffb800", BULB],
  }[id];
  const photo = id === "profile" && avatarStyle();
  return <span className="wg-glyph" style={photo ? { ...photo, backgroundSize: "cover", backgroundPosition: "center" } : { background: g[0] }}>{g[1]}</span>;
}

/* ---------------------------------------------------------------- weather widget */
function WeatherCard({ phone, editable }) {
  const os = useOS();
  const w = useWeather();
  const d = w.data, unit = w.unit;
  const label = (d && d.label) || (w.place && w.place.label) || DEFAULT_CITY;
  const mine = d ? d.mine : !!(w.place && w.place.mine);
  const cond = d ? wmo(d.current.code) : null;
  const sky = d ? skyBg(cond.kind, d.current.day) : skyBg("partly", true);

  const locate = () => {
    locateMe().catch((e) => os && os.toast("Weather", e.message, undefined, true));
  };
  const openMenu = (e) => {
    if (!os) return;
    const r = e.currentTarget.getBoundingClientRect();
    const items = [
      { label: unit === "c" ? "Show in Fahrenheit (°F)" : "Show in Celsius (°C)", act: () => widgetActions.setUnit(unit === "c" ? "f" : "c") },
      { label: "Use My Location", act: locate },
      w.place ? { label: `Use ${DEFAULT_CITY}`, act: () => widgetActions.setPlace(null) } : null,
      { sep: 1 },
      { label: w.online ? "Refresh Now" : "Refresh (Wi-Fi is off)", disabled: !w.online || w.status === "loading", act: () => w.refresh() },
      { label: "Weather Settings…", act: () => os.open("settings", "widgets") },
      editable ? { label: "Edit Widgets…", act: () => widgetActions.edit(true) } : null,
    ].filter(Boolean);
    os.setMenu({ key: "wg-weather", x: Math.min(r.left, innerWidth - 240), y: r.bottom + 4, items });
  };

  let updated = "";
  if (w.at) {
    const t = new Date(w.at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", hour12: !(os && os.prefs && os.prefs.clock24) });
    updated = `Updated ${t} (${ago(w.at)})`;
  }
  const badge = !w.online ? "Offline" : d && w.status === "error" ? "Not updated" : null;

  return (
    <section className={"wg wg-m wg-weather" + (phone ? " wg-phone-w" : "")} style={{ "--wg-sky": sky }} aria-label={`Weather for ${label}`} title={updated || undefined}>
      <div className="wgw-row">
        <span className="wgw-city">{label}{mine && <i className="wgw-arrow">{ARROW}</i>}</span>
        {badge && <span className="wgw-badge" title={!w.online ? "Wi-Fi is off" : w.error || ""}>{!w.online && WIFI_OFF}{badge}</span>}
        {w.status === "loading" && d && <span className="wg-spin" aria-label="Updating" />}
        <span className="wgw-ctl">
          <button type="button" className="wgw-btn" aria-label={unit === "c" ? "Show temperatures in Fahrenheit" : "Show temperatures in Celsius"} onClick={() => widgetActions.setUnit(unit === "c" ? "f" : "c")}>{unit === "c" ? "°F" : "°C"}</button>
          <button type="button" className="wgw-btn" aria-label="Weather options" aria-haspopup="menu" onClick={openMenu}>
            <svg viewBox="0 0 16 4" aria-hidden="true"><circle cx="2" cy="2" r="1.6" fill="currentColor" /><circle cx="8" cy="2" r="1.6" fill="currentColor" /><circle cx="14" cy="2" r="1.6" fill="currentColor" /></svg>
          </button>
        </span>
      </div>

      {d ? (
        <>
          <div className="wgw-top">
            <div className="wgw-temp">{deg(d.current.temp, unit)}</div>
            <div className="wgw-cond">
              <WxIcon code={d.current.code} day={d.current.day} size={32} />
              <span className="wgw-cond-t">
                <span>{cond.label}</span>
                <small>H:{deg(d.daily[0] && d.daily[0].hi, unit)} L:{deg(d.daily[0] && d.daily[0].lo, unit)}</small>
              </span>
            </div>
          </div>
          <div className="wgw-extra">
            Feels like {deg(d.current.feels, unit)} · Humidity {num(d.current.hum) ? Math.round(d.current.hum) + "%" : "--"} · Wind {windStr(d.current.wind, unit)}
          </div>
          <div className="wgw-days">
            {d.daily.map((x, i) => (
              <div key={x.date || i} className="wgw-day">
                <small>{dayName(x.date, i)}</small>
                <WxIcon code={x.code} size={20} />
                <span><b>{deg(x.hi, unit)}</b> <i>{deg(x.lo, unit)}</i></span>
              </div>
            ))}
          </div>
        </>
      ) : !w.online ? (
        <div className="wgw-msg">
          <span className="wgw-msg-ic">{WIFI_OFF}</span>
          <b>You're offline</b>
          <small>Turn Wi-Fi on to see the forecast.</small>
        </div>
      ) : w.status === "error" ? (
        <div className="wgw-msg">
          <b>Weather unavailable</b>
          <small>{w.error}</small>
          <button type="button" className="wg-pill light" onClick={() => w.refresh()}>Try Again</button>
        </div>
      ) : (
        <div className="wgw-skel" aria-label="Loading weather">
          <span className="sk sk-temp" /><span className="sk sk-line" />
          <div className="sk-days">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="sk sk-day" />)}</div>
        </div>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- clock widget */
const NUMS = Array.from({ length: 12 }, (_, i) => {
  const n = i + 1, a = (n * Math.PI) / 6;
  return { n, x: 50 + 36 * Math.sin(a), y: 50 - 36 * Math.cos(a) };
});
function ClockWidget() {
  const now = useClock(30000);
  const h = useRef(null), m = useRef(null), s = useRef(null);
  useEffect(() => {
    let raf = 0, t = 0;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = () => {
      const d = new Date();
      const ms = d.getMilliseconds();
      const sec = d.getSeconds() + (reduce ? 0 : ms / 1000);
      const min = d.getMinutes() + sec / 60;
      const hr = (d.getHours() % 12) + min / 60;
      h.current && h.current.setAttribute("transform", `rotate(${hr * 30} 50 50)`);
      m.current && m.current.setAttribute("transform", `rotate(${min * 6} 50 50)`);
      s.current && s.current.setAttribute("transform", `rotate(${sec * 6} 50 50)`);
      if (reduce) t = setTimeout(tick, 1000 - ms + 5);
      else raf = requestAnimationFrame(tick);
    };
    tick();
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
  }, []);
  return (
    <div className="wg-clock">
      <svg className="wg-face" viewBox="0 0 100 100" role="img" aria-label={now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}>
        <circle cx="50" cy="50" r="48" className="f-bg" />
        {Array.from({ length: 60 }, (_, i) => (
          <line key={i} x1="50" y1="3.5" x2="50" y2={i % 5 ? 5.5 : 7} className={"f-tick" + (i % 5 ? "" : " b")} transform={`rotate(${i * 6} 50 50)`} />
        ))}
        {NUMS.map((p) => <text key={p.n} x={p.x} y={p.y} className="f-num" textAnchor="middle" dominantBaseline="central">{p.n}</text>)}
        <line ref={h} x1="50" y1="53" x2="50" y2="27" className="f-h" />
        <line ref={m} x1="50" y1="54" x2="50" y2="13" className="f-m" />
        <circle cx="50" cy="50" r="2.8" className="f-cap" />
        <g ref={s}><line x1="50" y1="59" x2="50" y2="10" className="f-s" /><circle cx="50" cy="50" r="1.7" className="f-s-cap" /></g>
      </svg>
      <div className="wg-clock-date">
        <b>{now.toLocaleDateString(undefined, { weekday: "long" })}</b>
        <span>{now.toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- calendar widget */
function CalendarWidget() {
  const now = useClock(60000);
  const y = now.getFullYear(), mo = now.getMonth(), today = now.getDate();
  const first = (new Date(y, mo, 1).getDay() + 6) % 7, days = new Date(y, mo + 1, 0).getDate();
  const heads = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(undefined, { weekday: "narrow" }));
  return (
    <div className="wg-cal">
      <div className="wg-cal-head"><b>{now.toLocaleDateString(undefined, { month: "long" }).toUpperCase()}</b><span>{y}</span></div>
      <div className="wg-cal-grid" role="grid" aria-label={now.toLocaleDateString(undefined, { month: "long", year: "numeric" })}>
        {heads.map((x, i) => <span key={"h" + i} className="h" aria-hidden="true">{x}</span>)}
        {Array.from({ length: first }, (_, i) => <span key={"b" + i} />)}
        {Array.from({ length: days }, (_, i) => {
          const wd = (first + i) % 7;
          const cls = i + 1 === today ? "today" : wd >= 5 ? "we" : "";
          return <span key={i} className={cls} aria-current={i + 1 === today ? "date" : undefined}>{i + 1}</span>;
        })}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- profile widget */
function ProfileWidget() {
  const os = useOS();
  const hello = () => {
    if (os && typeof os.copyEmail === "function") os.copyEmail();
    else if (SITE.email) location.href = `mailto:${SITE.email}`;
  };
  return (
    <div className="wg-prof">
      <div className="wg-prof-top">
        <div className="avatar wg-av" style={avatarStyle()}>{avatarText()}</div>
        <span className="wg-online" aria-hidden="true" />
      </div>
      <b className="wg-prof-name">{SITE.name}</b>
      <small className="wg-prof-title">{SITE.title}</small>
      {SITE.status && <span className="wg-avail"><i aria-hidden="true" />{SITE.status}</span>}
      <button type="button" className="wg-pill" onClick={hello} aria-label={`Say hello — copy ${SITE.email || "email address"}`}>Say hello 👋</button>
    </div>
  );
}

/* ---------------------------------------------------------------- battery widget */
function BatteryWidget() {
  const os = useOS();
  const b = useBattery();
  const ok = b.supported === true;
  const level = Math.max(0, Math.min(1, num(b.level) ? b.level : 1));
  const pct = Math.round(level * 100);
  const R = 32, C = 2 * Math.PI * R;
  const color = b.charging ? "#30d158" : pct <= 20 ? "#ff453a" : os && os.prefs && os.prefs.lowPower ? "#ffcc00" : "#30d158";
  return (
    <div className={"wg-batt" + (ok ? "" : " na")}>
      <div className="wg-ring">
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <circle cx="40" cy="40" r={R} className="trk" />
          {ok && <circle cx="40" cy="40" r={R} className="lvl" stroke={color} strokeDasharray={`${(C * level).toFixed(1)} ${C.toFixed(1)}`} transform="rotate(-90 40 40)" />}
        </svg>
        <span className="wg-ring-ic">{LAPTOP}{ok && b.charging && <i className="wg-bolt">{BOLT}</i>}</span>
      </div>
      <b className="wg-batt-pct">{ok ? pct + "%" : b.supported === null ? "…" : "Not available"}</b>
      <small>{ok ? batteryStatus(b) : b.supported === null ? "Checking…" : "This browser doesn't share battery info."}</small>
    </div>
  );
}

/* ---------------------------------------------------------------- tips widget */
const MOD = typeof navigator !== "undefined" && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || "") ? "⌘" : "Ctrl";
const TIPS = [
  `Press ${MOD} + K to search apps, notes and projects.`,
  "Double-click an icon on the desktop to open it.",
  "Right-click the desktop to change the wallpaper.",
  "Drag widgets anywhere. They stay where you leave them.",
  "Click the date in the menu bar for Notification Centre.",
  "Open Terminal and type help for a guided tour.",
  "System Settings has Dark Mode, accent colours and more.",
  "Hover over the Dock to watch the icons magnify.",
];
function TipsWidget() {
  const [i, setI] = useState(() => Math.floor(Math.random() * TIPS.length));
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setI((x) => (x + 1) % TIPS.length), 9000);
    return () => clearInterval(t);
  }, [paused]);
  return (
    <div className="wg-tips" onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}>
      <div className="wg-tips-head"><span className="wg-bulb">{BULB}</span>Tip</div>
      <p key={i} className="wg-tip" aria-live="polite">{TIPS[i]}</p>
      <div className="wg-dots">
        {TIPS.map((_, k) => (
          <button key={k} type="button" className={k === i ? "on" : ""} aria-label={`Show tip ${k + 1}`} aria-current={k === i ? "true" : undefined} onClick={() => setI(k)}><span /></button>
        ))}
      </div>
    </div>
  );
}

/** Body of each small widget, wrapped in the glass card. */
function SmallCard({ id }) {
  const Body = { clock: ClockWidget, calendar: CalendarWidget, profile: ProfileWidget, battery: BatteryWidget, tips: TipsWidget }[id];
  return <section className={"wg wg-s wg-" + id} aria-label={BY_ID[id].name}><Body /></section>;
}

/* ---------------------------------------------------------------- layout helpers */
function useViewport() {
  const [vp, setVp] = useState(() => ({ w: innerWidth, h: innerHeight }));
  useEffect(() => {
    const f = () => setVp({ w: innerWidth, h: innerHeight });
    addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, []);
  return vp;
}
function clampXY(x, y, w, h, vp, bottom) {
  const maxX = Math.max(EDGE, vp.w - w - EDGE);
  const minY = MB + EDGE, maxY = Math.max(minY, vp.h - bottom - h);
  return { x: Math.round(Math.min(maxX, Math.max(EDGE, x))), y: Math.round(Math.min(maxY, Math.max(minY, y))) };
}
/** Saved positions first (clamped to the screen), then the rest flow into free slots in columns from the left. */
function computeLayout(ids, pos, vp, bottom) {
  const out = {}, placed = [];
  const hit = (r) => placed.some((p) => r.x < p.x + p.w && p.x < r.x + r.w && r.y < p.y + p.h && p.y < r.y + r.h);
  for (const id of ids) {
    if (!pos[id]) continue;
    const { w, h } = dims(id);
    const r = { ...clampXY(pos[id].x, pos[id].y, w, h, vp, bottom), w, h };
    out[id] = r; placed.push(r);
  }
  const maxY = vp.h - bottom;
  for (const id of ids) {
    if (out[id]) continue;
    const { w, h } = dims(id);
    let found = null;
    for (let cx = LEFT; !found && cx + w <= vp.w - EDGE; cx += M + GAP) {
      for (let y = TOP; !found && y + h <= maxY; y += S + GAP) {
        for (const x of w === M ? [cx] : [cx, cx + S + GAP]) {
          const r = { x, y, w, h };
          if (x + w <= vp.w - EDGE && !hit(r)) { found = r; break; }
        }
      }
    }
    if (!found) found = { ...clampXY(LEFT, TOP, w, h, vp, bottom), w, h };
    out[id] = found; placed.push(found);
  }
  return out;
}

/* ---------------------------------------------------------------- desktop */
/**
 * Draggable glass widgets on the desktop (desktop only). Render it after the
 * desktop icons and before #windows. Listens for the "pos:edit-widgets" event.
 */
export function DesktopWidgets() {
  const os = useOS();
  const cfg = useWidgets();
  const vp = useViewport();
  const p = (os && os.prefs) || {};
  const bottom = p.dockAutohide ? 12 : Math.max(70, (p.dockSize || 50) + 34);
  const [drag, setDrag] = useState(null);
  const dragRef = useRef(null);
  const [hover, setHover] = useState(false);
  const hoverT = useRef(0);

  useEffect(() => {
    const f = () => { if (!matchMedia("(max-width: 760px)").matches) widgetActions.edit(true); };
    addEventListener(EDIT_EVENT, f);
    return () => { removeEventListener(EDIT_EVENT, f); clearTimeout(hoverT.current); };
  }, []);
  useEffect(() => {
    if (!cfg.editing) return;
    const f = (e) => { if (e.key === "Escape") widgetActions.edit(false); };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, [cfg.editing]);

  const visible = WIDGETS.filter((w) => cfg.shown[w.id]).map((w) => w.id);
  const visKey = visible.join(",");
  const layout = useMemo(() => computeLayout(visible, cfg.pos, vp, bottom), [visKey, cfg.pos, vp, bottom]); // eslint-disable-line react-hooks/exhaustive-deps

  const btnPos = useMemo(() => {
    const rects = visible.map((id) => layout[id]);
    if (!rects.length) return null;
    const minX = Math.min(...rects.map((r) => r.x));
    const col = rects.filter((r) => r.x < minX + M);
    const l = Math.min(...col.map((r) => r.x)), rgt = Math.max(...col.map((r) => r.x + r.w));
    const b = Math.max(...col.map((r) => r.y + r.h));
    return { x: Math.round((l + rgt) / 2), y: Math.min(b + 10, vp.h - bottom - 30) };
  }, [layout, visKey, vp, bottom]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!os || os.isPhone) return null;

  const enter = () => { clearTimeout(hoverT.current); setHover(true); };
  const leave = () => { clearTimeout(hoverT.current); hoverT.current = setTimeout(() => setHover(false), 700); };

  const commit = (id, x, y) => setWidgets((s) => {
    const frozen = {};
    for (const k of visible) frozen[k] = { x: layout[k].x, y: layout[k].y };
    return { pos: { ...frozen, ...s.pos, [id]: { x, y } } };
  });

  const onDown = (id) => (e) => {
    if (e.button !== 0 || e.target.closest("button, a, input, textarea, select")) return;
    const r = layout[id];
    dragRef.current = { id, sx: e.clientX, sy: e.clientY, x: r.x, y: r.y, moved: false, pid: e.pointerId };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  };
  const onMove = (e) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pid) return;
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    const { w, h } = dims(d.id);
    const c = clampXY(d.x + dx, d.y + dy, w, h, vp, bottom);
    d.cx = c.x; d.cy = c.y;
    setDrag({ id: d.id, x: c.x, y: c.y });
  };
  const onUp = (e) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pid) return;
    dragRef.current = null;
    if (d.moved && num(d.cx)) commit(d.id, d.cx, d.cy);
    setDrag(null);
  };
  const onKey = (id) => (e) => {
    if (!cfg.editing || e.target !== e.currentTarget) return;
    const step = e.shiftKey ? 40 : 10;
    const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (mv) {
      e.preventDefault();
      const r = layout[id];
      const c = clampXY(r.x + mv[0], r.y + mv[1], r.w, r.h, vp, bottom);
      commit(id, c.x, c.y);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      widgetActions.show(id, false);
    }
  };
  const onCtx = (id) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    os.setMenu({
      key: "wg-ctx", x: e.clientX, y: e.clientY,
      items: [
        { label: "Edit Widgets…", act: () => widgetActions.edit(true) },
        { label: `Remove “${BY_ID[id].name}”`, act: () => widgetActions.show(id, false) },
        { sep: 1 },
        { label: "Reset Widget Layout", act: widgetActions.resetLayout },
      ],
    });
  };

  const editing = cfg.editing;
  return (
    <div className={"wg-layer" + (editing ? " editing" : "")} style={{ "--wg-bottom": bottom + "px" }}>
      {editing && <div className="wg-backdrop" onPointerDown={() => widgetActions.edit(false)} />}
      {visible.map((id, i) => {
        const r = layout[id];
        const dr = drag && drag.id === id;
        return (
          <div
            key={id}
            className={"wg-slot" + (dr ? " dragging" : "")}
            style={{ left: dr ? drag.x : r.x, top: dr ? drag.y : r.y, width: r.w, height: r.h }}
            onPointerDown={onDown(id)} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
            onPointerEnter={enter} onPointerLeave={leave} onContextMenu={onCtx(id)}
            tabIndex={editing ? 0 : undefined} onKeyDown={onKey(id)}
            aria-label={editing ? `${BY_ID[id].name} widget. Arrow keys move it, Delete removes it.` : undefined}
          >
            <div className="wg-wig" style={{ animationDelay: (i % 3) * -0.11 + "s" }}>
              {id === "weather" ? <WeatherCard editable /> : <SmallCard id={id} />}
              {editing && (
                <button type="button" className="wg-remove" aria-label={`Remove ${BY_ID[id].name} widget`} onClick={() => widgetActions.show(id, false)}>
                  <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 5h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                </button>
              )}
            </div>
          </div>
        );
      })}
      {!editing && btnPos && (
        <button type="button" className={"wg-editbtn" + (hover ? " show" : "")} style={{ left: btnPos.x, top: btnPos.y }}
          onPointerEnter={enter} onPointerLeave={leave} onClick={() => widgetActions.edit(true)}>
          Edit Widgets…
        </button>
      )}
      {editing && <Gallery cfg={cfg} />}
    </div>
  );
}

function Gallery({ cfg }) {
  return (
    <div className="wg-gallery" role="dialog" aria-label="Edit widgets">
      <div className="wg-gal-head">
        <b>Widgets</b>
        <small>Add or remove widgets, then drag them anywhere on the desktop.</small>
      </div>
      <div className="wg-gal-list">
        {WIDGETS.map((w) => {
          const on = !!cfg.shown[w.id];
          return (
            <div key={w.id} className={"wg-gal-item" + (on ? " on" : "")}>
              <Glyph id={w.id} />
              <span className="wg-gal-t"><b>{w.name}</b><small>{w.size === "m" ? "Medium" : "Small"} · {w.desc}</small></span>
              <button type="button" className={"wg-gal-tg" + (on ? " rm" : "")} aria-pressed={on} aria-label={(on ? "Remove " : "Add ") + w.name}
                onClick={() => widgetActions.show(w.id, !on)}>
                <svg viewBox="0 0 10 10" aria-hidden="true"><path d={on ? "M2 5h6" : "M2 5h6M5 2v6"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
              </button>
            </div>
          );
        })}
      </div>
      <div className="wg-gal-foot">
        <button type="button" className="wg-btn ghost" onClick={widgetActions.resetLayout}>Reset Layout</button>
        <button type="button" className="wg-btn" onClick={() => widgetActions.edit(false)}>Done</button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- phone */
/** Compact widgets for the phone home screen (weather card + clock/calendar row). */
export function PhoneWidgets() {
  const os = useOS();
  const cfg = useWidgets();
  if (!os || !os.isPhone) return null;
  const { weather, clock, calendar } = cfg.shown;
  if (!weather && !clock && !calendar) return null;
  return (
    <div className="wg-phone">
      {weather && <WeatherCard phone />}
      {(clock || calendar) && (
        <div className="wg-phone-row">
          {clock && <SmallCard id="clock" />}
          {calendar && <SmallCard id="calendar" />}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- settings pane */
const Toggle = ({ on, onChange, label }) => (
  <button type="button" role="switch" aria-checked={!!on} aria-label={label} className={"switch" + (on ? " on" : "")} onClick={() => onChange(!on)}><span /></button>
);
const Row = ({ label, sub, children }) => (
  <div className="set-row"><span className="set-l">{label}{sub && <small>{sub}</small>}</span><span className="set-r">{children}</span></div>
);
const Group = ({ title, children }) => (
  <>{title && <h4 className="set-h">{title}</h4>}<div className="set-group">{children}</div></>
);

/** System Settings → Widgets pane body (no window chrome). */
export function WidgetsPane() {
  const os = useOS();
  const cfg = useWidgets();
  const w = useWeather();
  const [city, setCity] = useState("");
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState(null);

  const where = (pl) => (pl ? [pl.label, pl.region].filter(Boolean).join(", ") : "");
  const current = cfg.place
    ? where(cfg.place) + (cfg.place.mine ? " (from this device)" : "")
    : `${(w.data && !w.data.mine && where(w.data)) || DEFAULT_CITY} (default)`;

  const save = async (e) => {
    e.preventDefault();
    if (!city.trim() || busy) return;
    setBusy("city"); setMsg(null);
    try {
      const pl = await setWeatherCity(city);
      setMsg({ ok: true, text: `Weather now shows ${where(pl)}.` });
      setCity("");
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(null);
    }
  };
  const mine = async () => {
    if (busy) return;
    setBusy("loc"); setMsg(null);
    try { await locateMe(); setMsg({ ok: true, text: "Weather now uses your location." }); }
    catch (err) { setMsg({ ok: false, text: err.message }); }
    finally { setBusy(null); }
  };

  return (
    <>
      <div className="set-hero">
        <span className="set-ic big wg-hero-ic" style={{ background: skyBg("partly", true) }}><WxIcon code={2} size={34} /></span>
        <div><b>Widgets</b><p>Choose which widgets sit on your desktop, where the weather comes from, and how temperatures are shown.</p></div>
      </div>

      <Group title="Desktop Widgets">
        {WIDGETS.map((x) => (
          <Row key={x.id} label={x.name} sub={x.desc}>
            <Toggle on={cfg.shown[x.id]} label={`Show ${x.name} widget`} onChange={(v) => widgetActions.show(x.id, v)} />
          </Row>
        ))}
      </Group>

      <Group title="Weather">
        <Row label="Temperature">
          <span className="seg" role="radiogroup" aria-label="Temperature unit">
            {[["c", "°C Celsius"], ["f", "°F Fahrenheit"]].map(([k, n]) => (
              <button key={k} type="button" role="radio" aria-checked={cfg.unit === k} className={cfg.unit === k ? "on" : ""} onClick={() => widgetActions.setUnit(k)}>{n}</button>
            ))}
          </span>
        </Row>
        <Row label="Location" sub={current}>
          {cfg.place && <button type="button" className="btn ghost" onClick={() => { widgetActions.setPlace(null); setMsg(null); }}>Use Default</button>}
          <button type="button" className="btn ghost" disabled={!!busy || !w.online} onClick={mine}>
            {busy === "loc" ? <span className="wg-spin dark" aria-label="Locating" /> : "Use My Location"}
          </button>
        </Row>
        <Row label="City" sub="Type a city, optionally with its country">
          <form className="wg-form" onSubmit={save}>
            <input className="wg-input" value={city} onChange={(e) => setCity(e.target.value)} placeholder={DEFAULT_CITY} aria-label="Weather city" maxLength={80} spellCheck="false" />
            <button type="submit" className="btn" disabled={!city.trim() || !!busy || !w.online}>
              {busy === "city" ? <span className="wg-spin" aria-label="Saving" /> : "Save"}
            </button>
          </form>
        </Row>
        {(msg || !w.online || (w.status === "error" && w.error)) && (
          <div className="set-row">
            <span className={"wg-note" + (msg ? (msg.ok ? " ok" : " err") : " err")} role="status">
              {msg ? msg.text : !w.online ? "Wi-Fi is off. The weather won't update until it's back on." : w.error}
            </span>
          </div>
        )}
      </Group>

      {!os.isPhone && (
        <Group title="Layout">
          <Row label="Arrange widgets" sub="Add, remove and move widgets right on the desktop">
            <button type="button" className="btn ghost" onClick={() => window.dispatchEvent(new Event(EDIT_EVENT))}>Edit Widgets on Desktop</button>
          </Row>
          <Row label="Reset widget positions" sub="Put every widget back in the left column">
            <button type="button" className="btn ghost" onClick={widgetActions.resetLayout}>Reset Layout</button>
          </Row>
        </Group>
      )}

      <p className="wg-credit">Weather by Open-Meteo. Only a city name or rounded coordinates are sent; your location is used only when you ask.</p>
    </>
  );
}
