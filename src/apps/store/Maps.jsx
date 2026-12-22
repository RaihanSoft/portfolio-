import { useEffect, useRef, useState } from "react";
import { store } from "../../lib/util";
import { useOS } from "../../os/OS";
import { Offline } from "../Web";
import { Ico, getJSON } from "./ui";

const KEY = "app.maps.view";
const RKEY = "app.maps.recent";
const START = { lat: 51.5074, lon: -0.1278, label: "London", region: "England, United Kingdom", z: 12 };
const LAYERS = [["mapnik", "Standard"], ["hot", "Humanitarian"]];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const placeName = (r) => [r.admin1, r.country].filter((x, i, a) => x && a.indexOf(x) === i && x !== r.name).join(", ");

/** Bounding box for a centre + zoom level that fills a w×h frame (Web Mercator). */
function bbox(lat, lon, z, w, h) {
  const degPerPx = 360 / (256 * 2 ** z);
  const dLon = (w / 2) * degPerPx;
  const y = Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  const dy = (h / 2) * degPerPx * (Math.PI / 180);
  const toLat = (v) => (Math.atan(Math.exp(v)) * 360) / Math.PI - 90;
  const f = (n) => n.toFixed(5);
  return [f(lon - dLon), f(clamp(toLat(y - dy), -85, 85)), f(lon + dLon), f(clamp(toLat(y + dy), -85, 85))].join(",");
}

export default function Maps() {
  const os = useOS();
  const online = os?.prefs?.wifi !== false;
  const [view, setView] = useState(() => ({ ...START, ...store.get(KEY, {}) }));
  const [layer, setLayer] = useState(() => store.get("app.maps.layer", "mapnik"));
  const [recent, setRecent] = useState(() => store.get(RKEY, []));
  const [q, setQ] = useState("");
  const [res, setRes] = useState({ status: "idle", list: [], error: "" });
  const [size, setSize] = useState({ w: 640, h: 480 });
  const [locating, setLocating] = useState(false);
  const frame = useRef(null);
  const ctl = useRef(null);

  useEffect(() => {
    const el = frame.current;
    if (!el || !window.ResizeObserver) return;
    let t = 0;
    const ro = new ResizeObserver(([e]) => {
      clearTimeout(t);
      t = setTimeout(() => setSize({ w: Math.round(e.contentRect.width) || 640, h: Math.round(e.contentRect.height) || 480 }), 250);
    });
    ro.observe(el);
    return () => { ro.disconnect(); clearTimeout(t); };
  }, [online]);

  const go = (v) => { setView(v); store.set(KEY, v); };
  const zoom = (d) => go({ ...view, z: clamp(view.z + d, 2, 18) });
  const pickLayer = (l) => { setLayer(l); store.set("app.maps.layer", l); };

  function open(p) {
    const v = { lat: p.lat, lon: p.lon, label: p.label, region: p.region || "", z: p.z || 12 };
    go(v);
    const r = [v, ...recent.filter((x) => x.label !== v.label || x.region !== v.region)].slice(0, 8);
    setRecent(r);
    store.set(RKEY, r);
  }

  async function search(e) {
    e?.preventDefault();
    const s = q.trim();
    if (!s) { setRes({ status: "idle", list: [], error: "" }); return; }
    ctl.current?.abort();
    const c = (ctl.current = new AbortController());
    setRes({ status: "loading", list: [], error: "" });
    try {
      const j = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(s)}&count=8&language=en&format=json`, { signal: c.signal });
      const list = (j?.results || []).filter((r) => Number.isFinite(r.latitude) && Number.isFinite(r.longitude)).map((r) => ({
        lat: +r.latitude.toFixed(5), lon: +r.longitude.toFixed(5), label: r.name, region: placeName(r),
        z: r.feature_code?.startsWith("PCL") ? 5 : r.feature_code?.startsWith("ADM1") ? 7 : (r.population || 0) > 1e6 ? 11 : 13,
        pop: r.population,
      }));
      setRes({ status: "ok", list, error: list.length ? "" : `No results for “${s}”.` });
      if (list.length === 1) open(list[0]);
    } catch (err) {
      if (!err.aborted) setRes({ status: "error", list: [], error: err.message });
    }
  }

  function locate() {
    if (!navigator.geolocation) { setRes({ status: "error", list: [], error: "This browser can't share your location." }); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setLocating(false); open({ lat: +p.coords.latitude.toFixed(4), lon: +p.coords.longitude.toFixed(4), label: "My Location", region: "", z: 14 }); },
      (er) => { setLocating(false); setRes({ status: "error", list: [], error: er?.code === 1 ? "Location access was denied." : "Couldn't find your location." }); },
      { timeout: 12000, maximumAge: 600000 },
    );
  }

  if (!online) return <div className="main st st-maps st-plain"><Offline /></div>;

  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox(view.lat, view.lon, view.z, size.w, size.h)}&layer=${layer}&marker=${view.lat},${view.lon}`;
  const full = `https://www.openstreetmap.org/?mlat=${view.lat}&mlon=${view.lon}#map=${view.z}/${view.lat}/${view.lon}`;
  const showing = res.status === "idle" ? null : res;

  return (
    <div className="main st st-maps">
      <aside className="st-side st-maps-side">
        <form className="st-search" onSubmit={search}>
          <Ico n="search" size={14} />
          <input placeholder="Search Maps" value={q} onChange={(e) => { setQ(e.target.value); if (!e.target.value) setRes({ status: "idle", list: [], error: "" }); }} aria-label="Search for a place" />
          {q && <button type="button" className="st-clear" onClick={() => { setQ(""); setRes({ status: "idle", list: [], error: "" }); }} aria-label="Clear search"><Ico n="x" size={11} sw={2.6} /></button>}
        </form>
        <div className="st-scroll">
          {showing ? (
            <>
              <h4 className="st-h4">Results</h4>
              {showing.status === "loading" && <p className="st-muted st-pad"><span className="st-spin" /> Searching…</p>}
              {showing.error && <p className="st-muted st-pad">{showing.error}</p>}
              {showing.list.map((r, i) => (
                <button key={i} className={"st-place" + (r.lat === view.lat && r.lon === view.lon ? " st-on" : "")} onClick={() => open(r)}>
                  <i><svg viewBox="0 0 24 24"><path d="M12 2.5a7 7 0 0 0-7 7c0 5.2 7 12 7 12s7-6.8 7-12a7 7 0 0 0-7-7z" fill="currentColor" /><circle cx="12" cy="9.5" r="2.6" fill="#fff" /></svg></i>
                  <span><b>{r.label}</b><em>{r.region || "—"}</em></span>
                </button>
              ))}
            </>
          ) : (
            <>
              <h4 className="st-h4">Recents</h4>
              {recent.length === 0 && <p className="st-muted st-pad">Places you look up will appear here.</p>}
              {recent.map((r, i) => (
                <button key={i} className={"st-place st-recent" + (r.lat === view.lat && r.lon === view.lon ? " st-on" : "")} onClick={() => open(r)}>
                  <i><Ico n="search" size={13} /></i>
                  <span><b>{r.label}</b><em>{r.region || `${r.lat.toFixed(3)}, ${r.lon.toFixed(3)}`}</em></span>
                </button>
              ))}
              {recent.length > 0 && <button className="st-link st-pad" onClick={() => { setRecent([]); store.set(RKEY, []); }}>Clear Recents</button>}
            </>
          )}
        </div>
      </aside>
      <div className="st-maps-view">
        <div className="st-maps-frame" ref={frame}>
          <iframe key={src} title={`Map of ${view.label}`} src={src} referrerPolicy="no-referrer-when-downgrade" />
        </div>
        <div className="st-maps-top">
          <div className="st-maps-card"><b>{view.label}</b>{view.region && <span>{view.region}</span>}</div>
          <div className="st-seg st-float" role="radiogroup" aria-label="Map style">
            {LAYERS.map(([id, n]) => <button key={id} role="radio" aria-checked={layer === id} className={layer === id ? "st-on" : ""} onClick={() => pickLayer(id)}>{n}</button>)}
          </div>
        </div>
        <div className="st-maps-ctrls">
          <button className="st-float-btn" onClick={locate} title="Show my location" aria-label="Show my location">{locating ? <span className="st-spin" /> : <Ico n="loc" size={15} />}</button>
          <div className="st-zoom st-float">
            <button onClick={() => zoom(1)} disabled={view.z >= 18} aria-label="Zoom in"><Ico n="plus" size={15} /></button>
            <button onClick={() => zoom(-1)} disabled={view.z <= 2} aria-label="Zoom out"><Ico n="minus" size={15} /></button>
          </div>
        </div>
        <a className="st-maps-osm st-float" href={full} target="_blank" rel="noopener noreferrer">Open in OpenStreetMap <Ico n="ext" size={12} /></a>
      </div>
    </div>
  );
}
