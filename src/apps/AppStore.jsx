import { useEffect, useRef, useState } from "react";
import { APPS } from "./meta";
import { STORE_APPS, STORE_ORDER } from "./store/meta";
import { SVG, Svg, iconHTML } from "../lib/icons";
import { PROTECTED, useOS } from "../os/OS";
import { useBack, useWin } from "../os/Window";
import "./appstore.css";

/** Apps that came with this Mac and can be deleted or put back (not the system ones). */
const BUILT_IN = Object.keys(APPS).filter((id) => !APPS[id].store && !PROTECTED.has(id) && !["appstore", "launchpad"].includes(id));
const CATS = [...new Set(STORE_ORDER.map((id) => STORE_APPS[id].category))];
const Icon = ({ id, big }) => <span className={"as-icon" + (big ? " big" : "")} dangerouslySetInnerHTML={{ __html: iconHTML(id) }} />;

export default function AppStore({ arg, nonce }) {
  const os = useOS();
  const win = useWin();
  const [view, setView] = useState("discover"); // discover | installed | cat:<name>
  const [detail, setDetail] = useState(null); // app id
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState({}); // id -> progress 0..1 while "downloading"
  const timers = useRef({});
  useEffect(() => () => Object.values(timers.current).forEach(clearInterval), []);
  // Opened with an app id (e.g. from "isn't installed"): show that app's page.
  useEffect(() => { if (typeof arg === "string" && APPS[arg]) setDetail(arg); }, [nonce]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { win.setTitle(detail ? APPS[detail].name + " — App Store" : "App Store"); }, [detail]); // eslint-disable-line react-hooks/exhaustive-deps
  useBack(detail ? "App Store" : "Home", () => { if (detail) { setDetail(null); return true; } return false; });

  const installed = (id) => os.isInstalled(id);
  const get = (id) => {
    if (busy[id] !== undefined) return;
    if (!os.prefs.wifi) { os.toast("You're offline", "Turn on Wi-Fi to download apps.", iconHTML("appstore"), true); return; }
    if (!APPS[id].store) { os.reinstall(id); return; }
    const total = 900 + Math.random() * 900, start = Date.now();
    setBusy((b) => ({ ...b, [id]: 0 }));
    timers.current[id] = setInterval(() => {
      const p = Math.min(1, (Date.now() - start) / total);
      setBusy((b) => ({ ...b, [id]: p }));
      if (p < 1) return;
      clearInterval(timers.current[id]);
      setBusy((b) => { const n = { ...b }; delete n[id]; return n; });
      os.install(id);
      os.notify(`${APPS[id].name} is installed`, "Find it in Launchpad and the Dock.", iconHTML(id));
    }, 60);
  };
  const remove = (id) => os.askUninstall(id);

  const Action = ({ id, wide }) => {
    if (busy[id] !== undefined) {
      const p = busy[id];
      return (
        <span className="as-ring" title="Downloading…" style={{ "--p": p }} aria-label={`Downloading ${Math.round(p * 100)}%`}>
          <svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" /><circle className="on" cx="18" cy="18" r="15" pathLength="1" strokeDasharray={`${p} 1`} /></svg>
        </span>
      );
    }
    if (installed(id)) {
      return (
        <span className="as-acts">
          <button className="as-get" onClick={(e) => { e.stopPropagation(); os.open(id); }}>Open</button>
          {wide && !PROTECTED.has(id) && <button className="as-get danger" onClick={(e) => { e.stopPropagation(); remove(id); }}>Uninstall</button>}
        </span>
      );
    }
    return <button className="as-get" onClick={(e) => { e.stopPropagation(); get(id); }}>{APPS[id].store ? "Get" : "Reinstall"}</button>;
  };

  const Card = ({ id }) => {
    const m = STORE_APPS[id] || {};
    return (
      <div className="as-card" role="button" tabIndex={0} onClick={() => setDetail(id)} onKeyDown={(e) => e.key === "Enter" && setDetail(id)}>
        <Icon id={id} />
        <div className="as-card-t"><b>{APPS[id].name}</b><small>{m.blurb || "Comes with this Mac"}</small></div>
        <Action id={id} />
      </div>
    );
  };

  let body;
  if (detail) {
    const m = STORE_APPS[detail] || {};
    body = (
      <div className="as-detail">
        <button className="as-back" onClick={() => setDetail(null)}><Svg html={SVG.chevL} /> Back</button>
        <div className="as-hero-app">
          <Icon id={detail} big />
          <div>
            <h1>{APPS[detail].name}</h1>
            <p>{m.blurb || "Comes with this Mac"}</p>
            <Action id={detail} wide />
          </div>
        </div>
        <div className="as-facts">
          <div><small>Category</small><b>{m.category || "System"}</b></div>
          <div><small>Size</small><b>{m.size || "Built in"}</b></div>
          <div><small>Price</small><b>Free</b></div>
          <div><small>Status</small><b>{installed(detail) ? "Installed" : "Not installed"}</b></div>
        </div>
        <p className="as-desc">{m.desc || `${APPS[detail].name} came with this Mac. You can delete it and put it back at any time.`}</p>
      </div>
    );
  } else {
    const query = q.trim().toLowerCase();
    const match = (id) => `${APPS[id].name} ${STORE_APPS[id]?.blurb || ""} ${STORE_APPS[id]?.category || ""}`.toLowerCase().includes(query);
    if (query) {
      const hits = [...STORE_ORDER, ...BUILT_IN].filter(match);
      body = <><h2 className="as-h">Results for “{q.trim()}”</h2>{hits.length ? <div className="as-grid">{hits.map((id) => <Card key={id} id={id} />)}</div> : <div className="empty">No apps found.</div>}</>;
    } else if (view === "installed") {
      const mine = STORE_ORDER.filter(installed);
      body = (
        <>
          <h2 className="as-h">From the App Store</h2>
          {mine.length ? <div className="as-grid">{mine.map((id) => <Card key={id} id={id} />)}</div> : <div className="empty">You haven't got any apps yet. Pick one from Discover.</div>}
          <h2 className="as-h">Came with this Mac</h2>
          <div className="as-grid">{BUILT_IN.map((id) => <Card key={id} id={id} />)}</div>
        </>
      );
    } else if (view.startsWith("cat:")) {
      const c = view.slice(4);
      body = <><h2 className="as-h">{c}</h2><div className="as-grid">{STORE_ORDER.filter((id) => STORE_APPS[id].category === c).map((id) => <Card key={id} id={id} />)}</div></>;
    } else {
      const feat = STORE_ORDER[0];
      body = (
        <>
          {feat && (
            <div className="as-banner" onClick={() => setDetail(feat)}>
              <div><small>APP OF THE DAY</small><h1>{APPS[feat].name}</h1><p>{STORE_APPS[feat].blurb}</p></div>
              <Icon id={feat} big />
            </div>
          )}
          <h2 className="as-h">Essential apps for your Mac</h2>
          <div className="as-grid">{STORE_ORDER.map((id) => <Card key={id} id={id} />)}</div>
        </>
      );
    }
  }

  const nav = (v) => { setView(v); setDetail(null); setQ(""); };
  return (
    <div className={"split as" + (detail ? " m-detail" : "")}>
      <aside className="side">
        <input className="notes-search" placeholder="Search" aria-label="Search the App Store" value={q} onChange={(e) => { setQ(e.target.value); setDetail(null); }} />
        <button className={"side-item" + (view === "discover" && !q ? " on" : "")} onClick={() => nav("discover")}><Svg html={SVG.search} />Discover</button>
        <button className={"side-item" + (view === "installed" && !q ? " on" : "")} onClick={() => nav("installed")}><Svg html={SVG.download} />Installed</button>
        <h6>Categories</h6>
        {CATS.map((c) => <button key={c} className={"side-item" + (view === "cat:" + c && !q ? " on" : "")} onClick={() => nav("cat:" + c)}><span className="as-dot" />{c}</button>)}
      </aside>
      <div className="main">
        <div className="scroll"><div className="as-page">{body}</div></div>
      </div>
    </div>
  );
}
