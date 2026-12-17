import { useEffect, useState } from "react";
import SITE from "../content";
import { short } from "./meta";
import { SVG, Svg, WALLS, avatarStyle, avatarText } from "../lib/icons";
import { useIsPhone } from "../lib/util";
import { useOS } from "../os/OS";
import { useBack } from "../os/Window";

const SECS = [
  { id: "appearance", label: "Appearance", ic: SVG.sun },
  { id: "wallpaper", label: "Wallpaper", ic: SVG.photo },
  { id: "about", label: "About", ic: SVG.doc },
];
const LOOKS = [
  ["light", "Light", "linear-gradient(135deg,#f5f5f7 50%,#d1d1d6 50%)"],
  ["dark", "Dark", "linear-gradient(135deg,#3a3a3c 50%,#1c1c1e 50%)"],
  ["auto", "Auto", "linear-gradient(135deg,#f5f5f7 50%,#1c1c1e 50%)"],
];

function reset() {
  try { Object.keys(localStorage).filter((k) => k.startsWith("pos.")).forEach((k) => localStorage.removeItem(k)); sessionStorage.clear(); } catch { /* ignore */ }
  location.reload();
}

export default function Settings({ arg, nonce }) {
  const os = useOS();
  const isPhone = useIsPhone();
  const [cur, setCur] = useState("appearance");
  const [detail, setDetail] = useState(false);
  const open = (id) => { setCur(id); setDetail(true); };

  useEffect(() => {
    if (SECS.some((s) => s.id === arg)) open(arg);
    else if (!isPhone) setDetail(true);
  }, [nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  useBack(isPhone && detail ? "Settings" : "Home", () => {
    if (isPhone && detail) { setDetail(false); return true; }
    return false;
  });

  let pane;
  if (cur === "appearance") {
    pane = (
      <>
        <div className="set-group">
          <div className="appear">
            {LOOKS.map(([k, label, bg]) => (
              <button key={k} className={os.theme === k ? "on" : ""} onClick={() => os.setTheme(k)}><span className="sw" style={{ background: bg }} />{label}</button>
            ))}
          </div>
        </div>
        <div className="set-group">
          <div className="set-row"><span>Display brightness</span><input type="range" min="40" max="100" value={Math.round(os.bright * 100)} onChange={(e) => os.setBright(e.target.value / 100)} /></div>
          <div className="set-row"><span>Reset everything</span><button className="btn ghost" onClick={reset}>Reset</button></div>
        </div>
      </>
    );
  } else if (cur === "wallpaper") {
    pane = (
      <div className="wall-grid">
        {WALLS.map((w, i) => (
          <button key={i} className={i === os.wall ? "on" : ""} onClick={() => os.setWall(i)}><span className="sw" style={{ background: w.bg }} />{w.name}</button>
        ))}
      </div>
    );
  } else {
    const rows = [["Name", SITE.name], ["Title", SITE.title], ["Location", SITE.location], ["Email", SITE.email], ["Status", SITE.status], ["Built with", "React + Vite"], ["Version", "1.0"]];
    pane = (
      <div className="set-group">
        {rows.map(([k, v]) => <div key={k} className="set-row"><span>{k}</span><span className="selectable">{v || ""}</span></div>)}
      </div>
    );
  }

  return (
    <div className={"split" + (detail ? " m-detail" : "")}>
      <aside className="side">
        <div style={{ display: "flex", gap: 10, alignItems: "center", padding: "4px 10px 12px" }}>
          <div className="msg-av" style={{ backgroundColor: "var(--accent)", ...avatarStyle() }}>{avatarText()}</div>
          <div><b>{short}</b><br /><small style={{ color: "var(--text-2)" }}>Portfolio OS</small></div>
        </div>
        {SECS.map((s) => (
          <button key={s.id} className={"side-item" + (cur === s.id && detail ? " on" : "")} onClick={() => open(s.id)}><Svg html={s.ic} />{s.label}</button>
        ))}
      </aside>
      <div className="main">
        <div className="toolbar"><h3>{SECS.find((s) => s.id === cur).label}</h3></div>
        <div className="scroll"><div className="pad set-sec">{pane}</div></div>
      </div>
    </div>
  );
}
