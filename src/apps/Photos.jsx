import { useEffect, useRef, useState } from "react";
import { projects } from "./meta";
import { SVG, Svg, coverBg } from "../lib/icons";
import { useBack, useWin } from "../os/Window";

const cats = ["All", ...new Set(projects.map((p) => p.category).filter(Boolean))];

export default function Photos({ arg, nonce }) {
  const win = useWin();
  const [cat, setCat] = useState("All");
  const [cur, setCur] = useState(null);
  const scroll = useRef(null);

  useEffect(() => {
    if (arg !== undefined && arg !== null && projects[+arg]) setCur(+arg);
  }, [nonce]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    win.setTitle(cur === null ? "Photos" : projects[cur].title);
    if (scroll.current) scroll.current.scrollTop = 0;
  }, [cur]); // eslint-disable-line react-hooks/exhaustive-deps

  useBack(cur === null ? "Home" : "Projects", () => {
    if (cur !== null) { setCur(null); return true; }
    return false;
  });

  if (cur === null) {
    return (
      <div className="main">
        <div className="toolbar">
          <h3>Projects</h3>
          <div className="chips">
            {cats.map((c) => <button key={c} className={"chip" + (c === cat ? " on" : "")} onClick={() => setCat(c)}>{c}</button>)}
          </div>
        </div>
        <div className="scroll" ref={scroll}>
          <div className="p-grid">
            {projects.map((p, i) => (cat === "All" || p.category === cat) && (
              <button key={i} className="p-card" onClick={() => setCur(i)}>
                <div className="p-cover" style={{ background: coverBg(p) }}>{p.image ? "" : p.title}</div>
                <div className="p-meta"><b>{p.title}</b><small>{p.category} · {p.year}</small></div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const p = projects[cur];
  return (
    <div className="main p-detail">
      <div className="toolbar">
        <button className="tbtn" onClick={() => setCur(null)}><Svg html={SVG.chevL} /> Projects</button>
        <h3 />
        <button className="tbtn" aria-label="Previous" disabled={cur === 0} onClick={() => setCur(cur - 1)}><Svg html={SVG.chevL} /></button>
        <button className="tbtn" aria-label="Next" disabled={cur === projects.length - 1} onClick={() => setCur(cur + 1)}><Svg html={SVG.chevR} /></button>
      </div>
      <div className="scroll selectable" ref={scroll}>
        <div className="p-cover" style={{ background: coverBg(p) }}>{p.image ? "" : p.title}</div>
        <div className="md">
          <p><span className="tag">{p.category}</span><span className="tag">{p.year}</span></p>
          <h2>{p.title}</h2>
          <p><b>{p.summary}</b></p>
          <div dangerouslySetInnerHTML={{ __html: p.html || "" }} />
          {p.link && (
            <p style={{ marginTop: 20 }}>
              <a className="btn" href={p.link} target="_blank" rel="noopener noreferrer">View project <Svg html={SVG.ext} /></a>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
