import { useEffect, useMemo, useRef, useState } from "react";
import SITE from "../content";
import { experience, links, notes, projects, short } from "./meta";
import { esc, htmlToText, store } from "../lib/util";
import { Svg } from "../lib/icons";

/* ------------------------------------------------------------------ files built from content.js */
const toMd = (html) => htmlToText(html).replace(/^\s*•\s?/gm, "- ");
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");

function generatedFiles() {
  const about = notes[0];
  const skills = notes.find((n) => /skill/i.test(n.title));
  const files = {
    "README.md": `# ${SITE.name}\n\n> ${SITE.title} · ${SITE.location}\n\n${SITE.status || ""}\n\n## In this folder\n\n- \`profile/about.md\` — who I am\n- \`profile/skills.md\` — what I'm good at\n- \`profile/contact.ts\` — how to reach me\n- \`data/experience.json\` — where I've worked\n- \`data/projects.json\` — things I've made\n\nTip: create your own files with the + button in the Explorer. They are saved in this browser.\n`,
    "package.json": JSON.stringify({ name: slug(short) + "-portfolio", version: "2.0.0", private: true, author: `${SITE.name} <${SITE.email}>`, description: `${SITE.title} based in ${SITE.location}`, scripts: { hire: "open mailto:" + SITE.email } }, null, 2) + "\n",
    "profile/about.md": about ? toMd(about.html).replace(/^(.+)$/m, "# $1") + "\n" : "# About\n",
    "profile/skills.md": skills ? toMd(skills.html).replace(/^(Skills.*)$/m, "# $1") + "\n" : "# Skills\n",
    "profile/contact.ts": `// How to reach ${short}\nexport const contact = {\n  name: "${SITE.name}",\n  title: "${SITE.title}",\n  email: "${SITE.email}",\n  location: "${SITE.location}",\n  status: "${SITE.status || ""}",\n  links: {\n${links.map((l) => `    ${slug(l.name) || "link"}: "${l.url}",`).join("\n")}\n  },\n} as const;\n\nexport function sayHello(message: string) {\n  return \`mailto:\${contact.email}?body=\${encodeURIComponent(message)}\`;\n}\n`,
    "data/experience.json": JSON.stringify(experience, null, 2) + "\n",
    "data/projects.json": JSON.stringify(projects.map(({ title, category, year, summary, link }) => ({ title, category, year, summary, link: link || null })), null, 2) + "\n",
  };
  return files;
}

const LANG = { md: "Markdown", json: "JSON", ts: "TypeScript", js: "JavaScript", jsx: "JavaScript JSX", css: "CSS", html: "HTML", txt: "Plain Text" };
const extOf = (p) => (p.split(".").pop() || "").toLowerCase();
const langOf = (p) => LANG[extOf(p)] || "Plain Text";

/* ------------------------------------------------------------------ syntax colouring */
const KW = /^(const|let|var|export|default|import|from|return|function|as|new|if|else|type|interface|class|extends|async|await|for|of|in|while)$/;
const LIT = /^(true|false|null|undefined)$/;
const CODE_RE = /(\/\/.*$|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_$][\w$]*)\b|([{}()[\],:;.=<>+\-*/!?&|])/gm;

function hlCode(src) {
  let out = "", last = 0, m;
  CODE_RE.lastIndex = 0;
  while ((m = CODE_RE.exec(src))) {
    out += esc(src.slice(last, m.index));
    const [t, com, str, num, word, punc] = m;
    if (com) out += `<span class="t-com">${esc(t)}</span>`;
    else if (str) out += `<span class="${/^\s*:/.test(src.slice(m.index + t.length)) ? "t-key" : "t-str"}">${esc(t)}</span>`;
    else if (num) out += `<span class="t-num">${t}</span>`;
    else if (word) {
      const next = src.slice(m.index + t.length);
      out += KW.test(t) ? `<span class="t-kw">${t}</span>`
        : LIT.test(t) ? `<span class="t-lit">${t}</span>`
        : /^\s*\(/.test(next) ? `<span class="t-fn">${t}</span>`
        : /^\s*:/.test(next) ? `<span class="t-key">${t}</span>`
        : `<span class="t-id">${t}</span>`;
    } else if (punc) out += `<span class="t-p">${esc(t)}</span>`;
    else out += esc(t);
    last = m.index + t.length;
    if (!t.length) CODE_RE.lastIndex++;
  }
  return out + esc(src.slice(last));
}
function hlMd(src) {
  return src.split("\n").map((line) => {
    if (/^#{1,6}\s/.test(line)) return `<span class="t-h">${esc(line)}</span>`;
    if (/^>\s?/.test(line)) return `<span class="t-com">${esc(line)}</span>`;
    let l = esc(line)
      .replace(/`([^`]+)`/g, '<span class="t-str">`$1`</span>')
      .replace(/\*\*([^*]+)\*\*/g, '<span class="t-b">**$1**</span>');
    l = l.replace(/^(\s*)([-*]|\d+\.)(\s)/, '$1<span class="t-kw">$2</span>$3');
    return l;
  }).join("\n");
}
const highlight = (src, path) => (["md", "txt"].includes(extOf(path)) ? (extOf(path) === "md" ? hlMd(src) : esc(src)) : hlCode(src));

/* ------------------------------------------------------------------ icons */
const I = {
  files: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 3H7.5A1.5 1.5 0 0 0 6 4.5v12A1.5 1.5 0 0 0 7.5 18h9a1.5 1.5 0 0 0 1.5-1.5V7z"/><path d="M14 3v4h4M6 7H4.5A1.5 1.5 0 0 0 3 8.5v11A1.5 1.5 0 0 0 4.5 21H13a1.5 1.5 0 0 0 1.5-1.5V18"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5" stroke-linecap="round"/></svg>',
  git: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="6" cy="5.5" r="2"/><circle cx="6" cy="18.5" r="2"/><circle cx="18" cy="9" r="2"/><path d="M6 7.5v9M18 11c0 4-6 3-11.2 6"/></svg>',
  ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3.5" y="10.5" width="5" height="5"/><rect x="9.5" y="10.5" width="5" height="5"/><rect x="3.5" y="16.5" width="5" height="5"/><rect x="9.5" y="16.5" width="5" height="5"/><rect x="15" y="3" width="5" height="5" transform="rotate(12 17.5 5.5)"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1-4 3.8-5.5 7-5.5s6 1.5 7 5.5"/></svg>',
  plus: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M9 1.5H4A1.5 1.5 0 0 0 2.5 3v10A1.5 1.5 0 0 0 4 14.5h8a1.5 1.5 0 0 0 1.5-1.5V6"/><path d="M9 1.5V6h4.5M12.5 9.5v4M10.5 11.5h4" /></svg>',
  trash: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.6 9h5.8l.6-9"/></svg>',
  chev: '<svg viewBox="0 0 16 16"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  x: '<svg viewBox="0 0 16 16"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" stroke-width="1.3"/></svg>',
  branch: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="4.5" cy="3.5" r="1.5"/><circle cx="4.5" cy="12.5" r="1.5"/><circle cx="11.5" cy="5.5" r="1.5"/><path d="M4.5 5v6M11.5 7c0 3-4 2.5-7 4"/></svg>',
};
const FILE_BADGE = { md: ["M↓", "#519aba"], json: ["{}", "#cbcb41"], ts: ["TS", "#3178c6"], js: ["JS", "#cbcb41"], jsx: ["⚛", "#61dafb"], css: ["#", "#42a5f5"], html: ["<>", "#e44d26"], txt: ["≡", "#9e9e9e"] };
const Badge = ({ path }) => {
  const [t, c] = FILE_BADGE[extOf(path)] || ["≡", "#9e9e9e"];
  return <span className="vs-badge" style={{ color: c }}>{t}</span>;
};

/* ------------------------------------------------------------------ the app */
export default function Code() {
  const gen = useMemo(generatedFiles, []);
  const [userFiles, setUserFiles] = useState(() => store.get("codeFiles", {})); // saved edits + new files
  const [buffers, setBuffers] = useState({}); // unsaved edits
  const [tabs, setTabs] = useState(["README.md"]);
  const [active, setActive] = useState("README.md");
  const [view, setView] = useState("files");
  const [sideOpen, setSideOpen] = useState(true); // like VS Code: click the active icon to hide the sidebar
  const [open, setOpen] = useState({ profile: true, data: true });
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [nameErr, setNameErr] = useState("");
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState({ ln: 1, col: 1 });

  const saved = (p) => (p in userFiles ? userFiles[p] : gen[p]);
  const text = (p) => (p in buffers ? buffers[p] : saved(p));
  const exists = (p) => p in gen || p in userFiles;
  const isDirty = (p) => p in buffers && buffers[p] !== saved(p);
  const allPaths = [...new Set([...Object.keys(gen), ...Object.keys(userFiles)])].sort((a, b) => {
    const da = a.includes("/"), db = b.includes("/");
    return da !== db ? (da ? -1 : 1) : a.localeCompare(b);
  });

  const persist = (next) => { setUserFiles(next); store.set("codeFiles", next); };
  const openFile = (p) => { setTabs((t) => (t.includes(p) ? t : [...t, p])); setActive(p); };
  const closeTab = (p, e) => {
    e && e.stopPropagation();
    const n = tabs.filter((x) => x !== p);
    setTabs(n);
    if (active === p) setActive(n[n.length - 1] || null);
  };
  const save = (p = active) => {
    if (!p || !(p in buffers)) return;
    persist({ ...userFiles, [p]: buffers[p] });
    setBuffers((b) => { const n = { ...b }; delete n[p]; return n; });
  };
  const createFile = () => {
    const name = newName.trim();
    if (!name) { setCreating(false); return; }
    if (!/^[\w.\- /]+$/.test(name) || name.endsWith("/")) return setNameErr("Use letters, numbers, - _ . and /");
    if (exists(name)) return setNameErr(`A file named ${name} already exists`);
    const starter = extOf(name) === "md" ? `# ${name.replace(/\.md$/, "")}\n\n` : extOf(name) === "json" ? "{\n  \n}\n" : "";
    persist({ ...userFiles, [name]: starter });
    setCreating(false); setNewName(""); setNameErr("");
    openFile(name);
  };
  const deleteFile = (p, e) => {
    e.stopPropagation();
    const n = { ...userFiles }; delete n[p];
    persist(n);
    setBuffers((b) => { const x = { ...b }; delete x[p]; return x; });
    closeTab(p);
  };

  /* ---------- editor */
  const ta = useRef(null), pre = useRef(null), gutter = useRef(null);
  const value = active ? text(active) ?? "" : "";
  const lines = value.split("\n").length;
  const syncScroll = () => {
    if (!ta.current) return;
    pre.current.scrollTop = ta.current.scrollTop;
    pre.current.scrollLeft = ta.current.scrollLeft;
    gutter.current.scrollTop = ta.current.scrollTop;
  };
  const updateCursor = () => {
    const el = ta.current;
    if (!el) return;
    const before = el.value.slice(0, el.selectionStart).split("\n");
    setCursor({ ln: before.length, col: before[before.length - 1].length + 1 });
  };
  const onKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); return; }
    if (e.key === "Tab") {
      e.preventDefault();
      e.currentTarget.setRangeText("  ", e.currentTarget.selectionStart, e.currentTarget.selectionEnd, "end");
      const v = e.currentTarget.value;
      setBuffers((b) => ({ ...b, [active]: v }));
    }
  };
  useEffect(() => { if (ta.current) { ta.current.scrollTop = 0; syncScroll(); updateCursor(); } }, [active]);

  /* ---------- search */
  const results = query.trim().length < 2 ? [] : allPaths.flatMap((p) => text(p).split("\n").map((l, i) => ({ p, i, l }))
    .filter((x) => x.l.toLowerCase().includes(query.trim().toLowerCase()))).slice(0, 80);
  const changed = allPaths.filter((p) => p in userFiles || isDirty(p));

  /* ---------- tree */
  const rootFiles = allPaths.filter((p) => !p.includes("/"));
  const folders = [...new Set(allPaths.filter((p) => p.includes("/")).map((p) => p.split("/")[0]))];
  const fileRow = (p, depth) => (
    <div key={p} className={"vs-row" + (p === active ? " on" : "")} style={{ paddingLeft: 12 + depth * 12 }} onClick={() => openFile(p)} title={p}>
      <Badge path={p} /><span className="vs-name">{p.split("/").pop()}</span>
      {isDirty(p) && <span className="vs-dot" />}
      {!(p in gen) && <button className="vs-del" title="Delete file" onClick={(e) => deleteFile(p, e)}><Svg html={I.trash} /></button>}
    </div>
  );

  return (
    <div className={"vscode" + (sideOpen ? "" : " no-side")}>
      <div className="vs-activity">
        {[["files", "Explorer"], ["search", "Search"], ["git", "Source Control"], ["ext", "Extensions"]].map(([k, t]) => (
          <button key={k} title={t} className={view === k && sideOpen ? "on" : ""} onClick={() => { if (view === k) setSideOpen((o) => !o); else { setView(k); setSideOpen(true); } }}>
            <Svg html={I[k]} />{k === "git" && changed.length > 0 && <span className="vs-count">{changed.length}</span>}
          </button>
        ))}
        <span className="vs-spacer" />
        <button title={SITE.name}><Svg html={I.user} /></button>
        <button title="Settings" data-open="settings" data-arg="appearance"><Svg html={I.gear} /></button>
      </div>

      <aside className="vs-side" hidden={!sideOpen}>
        {view === "files" && (
          <>
            <div className="vs-head">EXPLORER<button title="New File…" onClick={() => { setCreating(true); (setView("files"), setSideOpen(true)); }}><Svg html={I.plus} /></button></div>
            <div className="vs-section"><Svg html={I.chev} /> {slug(short).toUpperCase() || "PORTFOLIO"}</div>
            {creating && (
              <div className="vs-new">
                <input autoFocus value={newName} placeholder="file-name.md" aria-label="New file name"
                  onChange={(e) => { setNewName(e.target.value); setNameErr(""); }}
                  onKeyDown={(e) => { if (e.key === "Enter") createFile(); if (e.key === "Escape") { setCreating(false); setNewName(""); setNameErr(""); } }}
                  onBlur={() => { if (!newName.trim()) setCreating(false); }} />
                {nameErr && <div className="vs-err">{nameErr}</div>}
              </div>
            )}
            {folders.map((f) => (
              <div key={f}>
                <div className="vs-row" style={{ paddingLeft: 8 }} onClick={() => setOpen((o) => ({ ...o, [f]: !o[f] }))}>
                  <span className={"vs-chev" + (open[f] !== false ? " open" : "")}><Svg html={I.chev} /></span><span className="vs-name">{f}</span>
                </div>
                {open[f] !== false && allPaths.filter((p) => p.startsWith(f + "/")).map((p) => fileRow(p, 1))}
              </div>
            ))}
            {rootFiles.map((p) => fileRow(p, 0))}
          </>
        )}
        {view === "search" && (
          <>
            <div className="vs-head">SEARCH</div>
            <div className="vs-new"><input autoFocus placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search files" /></div>
            <div className="vs-results">
              {results.map((r, k) => (
                <div key={k} className="vs-row res" onClick={() => openFile(r.p)}>
                  <Badge path={r.p} /><span className="vs-name"><b>{r.p.split("/").pop()}</b> <span className="dim">{r.i + 1}:</span> {r.l.trim().slice(0, 60)}</span>
                </div>
              ))}
              {query.trim().length >= 2 && !results.length && <div className="vs-muted">No results found.</div>}
            </div>
          </>
        )}
        {view === "git" && (
          <>
            <div className="vs-head">SOURCE CONTROL</div>
            {changed.length ? changed.map((p) => (
              <div key={p} className="vs-row" onClick={() => openFile(p)}><Badge path={p} /><span className="vs-name">{p}</span><span className="vs-git">{p in gen ? "M" : "U"}</span></div>
            )) : <div className="vs-muted">No changes. Edit a file or create one to see it here.</div>}
          </>
        )}
        {view === "ext" && (
          <>
            <div className="vs-head">EXTENSIONS</div>
            {[["Prettier", "Code formatter"], ["ESLint", "Find problems in JavaScript"], ["Portfolio Theme", `Made by ${short}`]].map(([n, d]) => (
              <div key={n} className="vs-ext"><span className="vs-ext-ic">{n[0]}</span><div><b>{n}</b><small>{d}</small></div><span className="vs-ok">Installed</span></div>
            ))}
          </>
        )}
      </aside>

      <section className="vs-main">
        {tabs.length > 0 && (
          <div className="vs-tabs">
            {tabs.map((p) => (
              <div key={p} className={"vs-tab" + (p === active ? " on" : "")} onClick={() => setActive(p)} onAuxClick={(e) => e.button === 1 && closeTab(p, e)}>
                <Badge path={p} /><span>{p.split("/").pop()}</span>
                <button className={"vs-close" + (isDirty(p) ? " dirty" : "")} title="Close" onClick={(e) => closeTab(p, e)}><Svg html={I.x} /></button>
              </div>
            ))}
          </div>
        )}
        {active && exists(active) ? (
          <>
            <div className="vs-crumbs">{[slug(short) || "portfolio", ...active.split("/")].join("  ›  ")}</div>
            <div className="vs-editor">
              <div className="vs-gutter" ref={gutter}>
                {Array.from({ length: lines }, (_, i) => <div key={i} className={i + 1 === cursor.ln ? "cur" : ""}>{i + 1}</div>)}
              </div>
              <div className="vs-code">
                <pre ref={pre} aria-hidden="true" dangerouslySetInnerHTML={{ __html: highlight(value, active) + "\n" }} />
                <textarea ref={ta} value={value} spellCheck="false" autoCapitalize="off" autoComplete="off" wrap="off" aria-label={`Edit ${active}`}
                  onChange={(e) => { setBuffers((b) => ({ ...b, [active]: e.target.value })); updateCursor(); }}
                  onScroll={syncScroll} onKeyDown={onKeyDown} onKeyUp={updateCursor} onClick={updateCursor} onSelect={updateCursor} />
              </div>
            </div>
          </>
        ) : (
          <div className="vs-welcome">
            <div className="vs-logo"><Svg html={'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 7.5L4 12l4.5 4.5M15.5 7.5L20 12l-4.5 4.5M13.4 5.5l-2.8 13"/></svg>'} /></div>
            <h2>Code</h2><p>Editing evolved — for {short}'s portfolio</p>
            <div className="vs-start">
              <b>Start</b>
              <a onClick={() => { (setView("files"), setSideOpen(true)); setCreating(true); }}>New File…</a>
              <a onClick={() => openFile("README.md")}>Open README.md</a>
              <a onClick={() => openFile("profile/contact.ts")}>Open contact.ts</a>
            </div>
          </div>
        )}
      </section>

      <footer className="vs-status">
        <span><Svg html={I.branch} /> main{changed.length ? "*" : ""}</span>
        <span>⊗ 0 ⚠ 0</span>
        <span className="vs-spacer" />
        {active && <><span>Ln {cursor.ln}, Col {cursor.col}</span><span>Spaces: 2</span><span>UTF-8</span><span>{langOf(active)}</span></>}
        <span>{active && isDirty(active) ? "● Unsaved — Ctrl/⌘+S" : "✓ Saved"}</span>
      </footer>
    </div>
  );
}
