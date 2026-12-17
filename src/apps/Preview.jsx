import { useEffect, useMemo, useRef } from "react";
import SITE from "../content";
import { experience, links, notes, projects } from "./meta";
import { SVG, Svg } from "../lib/icons";
import { esc, useIsPhone } from "../lib/util";

/** A printable resume built from content.js (used when no PDF is set). */
function resumeHTML() {
  const skills = notes.find((n) => /skill/i.test(n.title));
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(SITE.name)} — Resume</title><style>
    body{font:13.5px/1.55 Inter,-apple-system,Segoe UI,sans-serif;color:#1d1d1f;margin:0;padding:48px 56px;background:#fff}
    h1{font-size:30px;margin:0;letter-spacing:-.02em} .t{font-size:15px;color:#0a84ff;font-weight:600;margin:2px 0 6px}
    .c{color:#6e6e73;font-size:12.5px} .c a{color:#6e6e73}
    h2{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#6e6e73;border-bottom:1px solid #e5e5ea;padding-bottom:4px;margin:26px 0 10px}
    h3{font-size:14.5px;margin:0} .job{margin-bottom:14px} .m{color:#6e6e73;font-size:12.5px} ul{margin:4px 0 0;padding-left:18px} li{margin:2px 0}
    .sk h1{display:none} .sk h2{border:0;margin:12px 0 2px;padding:0;font-size:12.5px;color:#1d1d1f;text-transform:none;letter-spacing:0} .sk ul{columns:2}
    @media print{body{padding:24px 28px}}
  </style></head><body>
    <h1>${esc(SITE.name)}</h1><div class="t">${esc(SITE.title)}</div>
    <div class="c">${esc(SITE.location)} · <a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a>${links.map((l) => ` · <a href="${esc(l.url)}">${esc(l.name)}</a>`).join("")}</div>
    <h2>Experience</h2>${experience.map((x) => `<div class="job"><h3>${esc(x.role)} — ${esc(x.company)}</h3><div class="m">${esc(x.period)}${x.location ? " · " + esc(x.location) : ""}</div><ul>${x.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul></div>`).join("")}
    <h2>Selected projects</h2><ul>${projects.map((p) => `<li><b>${esc(p.title)}</b> (${esc(p.year)}): ${esc(p.summary)}</li>`).join("")}</ul>
    ${skills ? `<h2>Skills</h2><div class="sk">${skills.html}</div>` : ""}
  </body></html>`;
}

export default function Preview({ arg, nonce }) {
  const isPhone = useIsPhone();
  const pdf = SITE.resume;
  const frame = useRef(null);
  const srcDoc = useMemo(() => (pdf ? null : resumeHTML()), [pdf]);

  const print = () => { try { frame.current.contentWindow.focus(); frame.current.contentWindow.print(); } catch { /* blocked */ } };
  const fit = () => { try { frame.current.style.height = frame.current.contentDocument.documentElement.scrollHeight + 8 + "px"; } catch { /* cross-origin */ } };

  useEffect(() => {
    if (arg !== "print") return;
    if (pdf) { window.open(pdf, "_blank", "noopener"); return; }
    const t = setTimeout(print, 500);
    return () => clearTimeout(t);
  }, [nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="main">
      <div className="toolbar">
        <h3>Resume — {SITE.name}</h3>
        {pdf ? (
          <>
            <a className="tbtn" href={pdf} download><Svg html={SVG.download} /> Download</a>
            <a className="tbtn" href={pdf} target="_blank" rel="noopener noreferrer"><Svg html={SVG.ext} /> Open</a>
          </>
        ) : (
          <button className="tbtn" onClick={print}><Svg html={SVG.print} /> Print / Save PDF</button>
        )}
      </div>
      <div className={"preview-wrap" + (pdf ? "" : " paper")}>
        {pdf && isPhone ? (
          <div className="empty" style={{ color: "#fff" }}>
            <p>Open the PDF to read it.</p>
            <a className="btn" href={pdf} target="_blank" rel="noopener noreferrer">Open Resume.pdf</a>
          </div>
        ) : pdf ? (
          <iframe src={pdf} title="Resume" />
        ) : (
          <iframe ref={frame} srcDoc={srcDoc} title="Resume" onLoad={fit} />
        )}
      </div>
    </div>
  );
}
