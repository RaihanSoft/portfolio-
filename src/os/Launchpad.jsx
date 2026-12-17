import { useEffect, useState } from "react";
import { APPS } from "../apps/meta";
import { SVG, Svg, iconHTML } from "../lib/icons";
import { useOS } from "./OS";

/* ---------------------------------------------------------------- launchpad */
export function Launchpad() {
  const os = useOS();
  const [q, setQ] = useState("");
  const [closing, setClosing] = useState(false);
  useEffect(() => { if (os.launchpad) { setQ(""); setClosing(false); } }, [os.launchpad]);
  if (!os.launchpad) return null;
  const close = (then) => { setClosing(true); setTimeout(() => { setClosing(false); os.setLaunchpad(false); then && then(); }, 180); };
  const list = os.launchList.filter((k) => APPS[k].name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className={"launchpad" + (closing ? " out" : "")} onPointerDown={(e) => { if (e.target === e.currentTarget || e.target.classList.contains("lp-grid")) close(); }}>
      <div className="lp-search">
        <Svg html={SVG.search} />
        <input autoFocus placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search apps"
          onKeyDown={(e) => { if (e.key === "Enter" && list[0]) close(() => os.open(list[0])); }} />
      </div>
      <div className="lp-grid">
        {list.map((k, i) => (
          <button key={k} className="lp-app" style={{ animationDelay: Math.min(i, 20) * 12 + "ms" }} onClick={() => close(() => os.open(k))}>
            <span className="lp-icon" dangerouslySetInnerHTML={{ __html: iconHTML(k) }} />
            <span>{APPS[k].name}</span>
          </button>
        ))}
        {!list.length && <div className="lp-empty">No Results</div>}
      </div>
      <div className="lp-dots"><span className="on" /></div>
    </div>
  );
}
