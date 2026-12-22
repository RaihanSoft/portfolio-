import { useEffect, useState } from "react";
import { Offline } from "../Web";
import { WxIcon, locateMe, setWeatherCity, useWeather, widgetActions, wmo } from "../../os/Widgets";
import { Ico, getJSON } from "./ui";

const SKY = {
  clear: ["#2a7de1", "#6fb8f5", "#0b1236", "#2a3770"],
  partly: ["#3b82d6", "#89bbe8", "#121a3d", "#3a456f"],
  cloudy: ["#5d6d82", "#9aabbe", "#1e232d", "#424b5b"],
  fog: ["#76818c", "#b0b9c2", "#24282e", "#4a5058"],
  drizzle: ["#4f6780", "#8599ae", "#17202c", "#3a485c"],
  rain: ["#3f546d", "#72869c", "#121a25", "#334056"],
  snow: ["#7591b0", "#c2d2e4", "#232e47", "#56637d"],
  storm: ["#2c2e48", "#5c5578", "#0f1022", "#36304f"],
};
const sky = (kind, day) => { const c = SKY[kind] || SKY.cloudy; return `linear-gradient(175deg, ${day ? c[0] : c[2]} 0%, ${day ? c[1] : c[3]} 100%)`; };
const num = (v) => typeof v === "number" && Number.isFinite(v);
const toU = (c, u) => (u === "f" ? (c * 9) / 5 + 32 : c);
const deg = (c, u) => (num(c) ? Math.round(toU(c, u)) + "°" : "--");

/* Extra detail (hourly, 10 days, sunrise…) fetched once per place, cached for 15 minutes. */
const cache = new Map();
const detailURL = (lat, lon) =>
  `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
  "&current=temperature_2m,weather_code,is_day,pressure_msl,visibility" +
  "&hourly=temperature_2m,weather_code,is_day,precipitation_probability" +
  "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max" +
  "&timezone=auto&forecast_days=10";

function useDetail(lat, lon, online, nonce) {
  const key = num(lat) && num(lon) ? `${lat},${lon}` : null;
  const [st, setSt] = useState({ key: null, data: null, error: null });
  useEffect(() => {
    if (!key || !online) return;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < 15 * 60000 && !nonce) { setSt({ key, data: hit.data, error: null }); return; }
    const ctl = new AbortController();
    getJSON(detailURL(lat, lon), { signal: ctl.signal }).then(
      (j) => { if (!j?.hourly || !j?.daily) throw new Error("Unexpected answer from the weather service."); cache.set(key, { at: Date.now(), data: j }); setSt({ key, data: j, error: null }); },
    ).catch((e) => { if (!e.aborted) setSt((s) => ({ ...s, key, error: e.message })); });
    return () => ctl.abort();
  }, [key, online, nonce, lat, lon]);
  return st.key === key ? st : { data: null, error: null };
}

const hourLabel = (iso) => {
  const h = +iso.slice(11, 13);
  return h === 0 ? "12AM" : h < 12 ? `${h}AM` : h === 12 ? "12PM" : `${h - 12}PM`;
};
const clock = (iso) => (iso ? new Date(2000, 0, 1, +iso.slice(11, 13), +iso.slice(14, 16)).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) : "--");
const dayName = (iso, i) => (i === 0 ? "Today" : new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)).toLocaleDateString(undefined, { weekday: "short" }));

export default function Weather() {
  const wx = useWeather();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [nonce, setNonce] = useState(0);
  const d = wx.data;
  const det = useDetail(d?.lat, d?.lon, wx.online, nonce);

  if (!wx.online) return <div className="main st st-wx st-plain"><Offline /></div>;

  const u = wx.unit;
  async function search(e) {
    e.preventDefault();
    if (!q.trim()) return;
    setBusy("search"); setMsg("");
    try { await setWeatherCity(q); setQ(""); } catch (err) { setMsg(err.message || "Couldn't find that place."); }
    setBusy("");
  }
  async function locate() {
    setBusy("loc"); setMsg("");
    try { await locateMe(); } catch (err) { setMsg(err.message); }
    setBusy("");
  }
  const refresh = () => { setNonce((n) => n + 1); wx.refresh(); };

  const j = det.data;
  const cur = d?.current;
  const kind = cur ? wmo(cur.code).kind : "clear";
  const day = cur ? cur.day : true;

  // Next 24 hours, starting at the current hour in the place's own time.
  let hours = [];
  if (j?.hourly?.time) {
    const nowH = (j.current?.time || "").slice(0, 13);
    const start = Math.max(0, j.hourly.time.findIndex((t) => t.slice(0, 13) >= nowH));
    hours = j.hourly.time.slice(start, start + 24).map((t, i) => ({
      t, i, temp: j.hourly.temperature_2m[start + i], code: j.hourly.weather_code[start + i],
      day: j.hourly.is_day[start + i] !== 0, pop: j.hourly.precipitation_probability?.[start + i],
    }));
  }
  const days = j?.daily?.time
    ? j.daily.time.map((t, i) => ({ date: t, code: j.daily.weather_code[i], hi: j.daily.temperature_2m_max[i], lo: j.daily.temperature_2m_min[i], pop: j.daily.precipitation_probability_max?.[i] }))
    : d?.daily || [];
  const lows = days.map((x) => x.lo).filter(num), highs = days.map((x) => x.hi).filter(num);
  const minT = Math.min(...lows), maxT = Math.max(...highs), span = Math.max(1, maxT - minT);
  const today = days[0];

  return (
    <div className="main st st-wx" style={{ "--wx-bg": sky(kind, day) }}>
      <div className="st-wx-bar">
        <form className="st-search st-glass" onSubmit={search}>
          <Ico n="search" size={14} />
          <input placeholder="Search for a city" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search for a city" />
          {busy === "search" && <span className="st-spin" />}
        </form>
        <button className="st-ibtn st-glass" onClick={locate} disabled={!!busy} title="Use my location" aria-label="Use my location">
          {busy === "loc" ? <span className="st-spin" /> : <Ico n="loc" size={15} />}
        </button>
        <div className="st-seg st-glass st-unit" role="radiogroup" aria-label="Units">
          {["c", "f"].map((x) => <button key={x} role="radio" aria-checked={u === x} className={u === x ? "st-on" : ""} onClick={() => widgetActions.setUnit(x)}>°{x.toUpperCase()}</button>)}
        </div>
        <button className="st-ibtn st-glass" onClick={refresh} title="Refresh" aria-label="Refresh"><Ico n="refresh" size={15} /></button>
      </div>
      {msg && <div className="st-wx-msg" role="alert">{msg}<button onClick={() => setMsg("")} aria-label="Dismiss"><Ico n="x" size={12} /></button></div>}

      {!d ? (
        <div className="st-wx-empty">
          {wx.status === "error" ? (
            <><b>Weather isn't available</b><span>{wx.error}</span><button className="st-btn st-glass-btn" onClick={refresh}>Try Again</button></>
          ) : <><span className="st-spin st-big" /><span>Loading weather…</span></>}
        </div>
      ) : (
        <div className="st-scroll st-wx-scroll">
          <div className="st-wx-hero">
            <h1>{d.mine ? "My Location" : d.label}</h1>
            {(d.mine || d.region) && <div className="st-wx-region">{d.mine ? "Current location" : d.region}</div>}
            <div className="st-wx-temp">{deg(cur.temp, u)}</div>
            <div className="st-wx-cond">{wmo(cur.code).label}</div>
            {today && <div className="st-wx-hl">H:{deg(today.hi, u)}  L:{deg(today.lo, u)}</div>}
          </div>

          <section className="st-wx-card">
            <h4>Hourly forecast</h4>
            {hours.length ? (
              <div className="st-wx-hours">
                {hours.map((h) => (
                  <div key={h.t} className="st-wx-hour">
                    <span>{h.i === 0 ? "Now" : hourLabel(h.t)}</span>
                    <WxIcon code={h.code} day={h.day} size={26} />
                    {num(h.pop) && h.pop >= 20 ? <em>{h.pop}%</em> : <em />}
                    <b>{deg(h.temp, u)}</b>
                  </div>
                ))}
              </div>
            ) : <p className="st-wx-note">{det.error ? `Hourly forecast unavailable — ${det.error}` : "Loading hourly forecast…"}</p>}
          </section>

          <div className="st-wx-cols">
            <section className="st-wx-card st-wx-days">
              <h4>{days.length}-day forecast</h4>
              {days.map((x, i) => {
                const l = num(x.lo) ? ((x.lo - minT) / span) * 100 : 0, r = num(x.hi) ? ((x.hi - minT) / span) * 100 : 100;
                return (
                  <div key={x.date} className="st-wx-day">
                    <span className="st-wx-dn">{dayName(x.date, i)}</span>
                    <span className="st-wx-di"><WxIcon code={x.code} size={24} />{num(x.pop) && x.pop >= 30 ? <em>{x.pop}%</em> : null}</span>
                    <span className="st-wx-lo">{deg(x.lo, u)}</span>
                    <span className="st-wx-range"><i style={{ left: l + "%", right: 100 - r + "%" }} /></span>
                    <span className="st-wx-hi">{deg(x.hi, u)}</span>
                  </div>
                );
              })}
            </section>
            <div className="st-wx-tiles">
              <div className="st-wx-card st-wx-tile"><h4>Feels like</h4><b>{deg(cur.feels, u)}</b><span>{num(cur.feels) && num(cur.temp) ? (Math.abs(cur.feels - cur.temp) < 1.5 ? "Similar to the actual temperature." : cur.feels < cur.temp ? "Wind is making it feel cooler." : "Humidity is making it feel warmer.") : ""}</span></div>
              <div className="st-wx-card st-wx-tile"><h4>Humidity</h4><b>{num(cur.hum) ? Math.round(cur.hum) + "%" : "--"}</b><span>{num(cur.hum) ? (cur.hum > 70 ? "It feels humid." : cur.hum < 30 ? "The air is dry." : "Comfortable.") : ""}</span></div>
              <div className="st-wx-card st-wx-tile"><h4>Wind</h4><b>{num(cur.wind) ? (u === "f" ? Math.round(cur.wind / 1.609) : Math.round(cur.wind)) : "--"}<small>{u === "f" ? " mph" : " km/h"}</small></b></div>
              <div className="st-wx-card st-wx-tile"><h4>UV index</h4><b>{num(j?.daily?.uv_index_max?.[0]) ? Math.round(j.daily.uv_index_max[0]) : "--"}</b><span>{num(j?.daily?.uv_index_max?.[0]) ? (j.daily.uv_index_max[0] >= 6 ? "High — use sun protection." : j.daily.uv_index_max[0] >= 3 ? "Moderate." : "Low.") : ""}</span></div>
              <div className="st-wx-card st-wx-tile"><h4>Sunrise</h4><b>{clock(j?.daily?.sunrise?.[0])}</b><span>Sunset {clock(j?.daily?.sunset?.[0])}</span></div>
              <div className="st-wx-card st-wx-tile"><h4>Pressure</h4><b>{num(j?.current?.pressure_msl) ? Math.round(j.current.pressure_msl) : "--"}<small> hPa</small></b><span>{num(j?.current?.visibility) ? `Visibility ${Math.round(j.current.visibility / 1000)} km` : ""}</span></div>
            </div>
          </div>
          <p className="st-wx-src">Weather data by Open-Meteo.com</p>
        </div>
      )}
    </div>
  );
}
