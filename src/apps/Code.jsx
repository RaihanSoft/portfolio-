import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import SITE from "../content";
import { experience, links, notes, projects, short, user } from "./meta";
import { esc, htmlToText, store } from "../lib/util";
import { Svg } from "../lib/icons";
import { useOS } from "../os/OS";
import { useWin } from "../os/Window";
import { answer, askOnDevice, contextFor, onDeviceStatus } from "./codeAssistant";
import "./code.css";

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


/* ------------------------------------------------------------------ color themes */
// [editor bg, side bg, border, text, dim text, accent, list hover, list selection, input bg, status bg, status text, selection, line numbers, caret]
// then token colors: keyword, string, number, comment, key, function, identifier, punctuation, literal
const T = (dark, ui, tk) => {
  const [bg, side, line, fg, dim, acc, hover, on, input, status, statusFg, sel, gutter, caret] = ui;
  const [kw, str, num, com, key, fn, id, p, lit] = tk;
  return { dark, vars: { "--vs-bg": bg, "--vs-side": side, "--vs-line": line, "--vs-fg": fg, "--vs-dim": dim, "--vs-acc": acc, "--vs-hover": hover, "--vs-on": on, "--vs-input": input, "--vs-status": status, "--vs-status-fg": statusFg, "--vs-sel": sel, "--vs-gutter": gutter, "--vs-caret": caret, "--tk-kw": kw, "--tk-str": str, "--tk-num": num, "--tk-com": com, "--tk-key": key, "--tk-fn": fn, "--tk-id": id, "--tk-p": p, "--tk-lit": lit } };
};
const THEMES = {
  "dark-modern": { name: "Dark Modern", builtIn: true, ...T(true, ["#1f1f1f", "#181818", "#2b2b2b", "#cccccc", "#9d9d9d", "#0078d4", "#2a2d2e", "#37373d", "#313131", "#0078d4", "#ffffff", "rgba(38,79,120,.85)", "#6e7681", "#aeafad"], ["#569cd6", "#ce9178", "#b5cea8", "#6a9955", "#9cdcfe", "#dcdcaa", "#9cdcfe", "#cccccc", "#569cd6"]) },
  "light-modern": { name: "Light Modern", builtIn: true, ...T(false, ["#ffffff", "#f8f8f8", "#e5e5e5", "#3b3b3b", "#616161", "#005fb8", "#f2f2f2", "#e4e6f1", "#ffffff", "#005fb8", "#ffffff", "#add6ff", "#6e7681", "#000000"], ["#0000ff", "#a31515", "#098658", "#008000", "#0451a5", "#795e26", "#001080", "#3b3b3b", "#0000ff"]) },
  dracula: { name: "Dracula", publisher: "Dracula Theme", desc: "Official Dracula Theme. A dark theme for many editors, shells, and more.", downloads: "8.1M", ...T(true, ["#282a36", "#21222c", "#191a21", "#f8f8f2", "#6272a4", "#bd93f9", "#343746", "#44475a", "#21222c", "#191a21", "#f8f8f2", "#44475a", "#6272a4", "#f8f8f0"], ["#ff79c6", "#f1fa8c", "#bd93f9", "#6272a4", "#8be9fd", "#50fa7b", "#f8f8f2", "#f8f8f2", "#bd93f9"]) },
  "one-dark-pro": { name: "One Dark Pro", publisher: "binaryify", desc: "Atom's iconic One Dark theme for Visual Studio Code.", downloads: "11.2M", ...T(true, ["#282c34", "#21252b", "#181a1f", "#abb2bf", "#7f848e", "#4d78cc", "#2c313a", "#323842", "#1d1f23", "#21252b", "#9da5b4", "#3e4451", "#495162", "#528bff"], ["#c678dd", "#98c379", "#d19a66", "#7f848e", "#e06c75", "#61afef", "#e5c07b", "#abb2bf", "#d19a66"]) },
  monokai: { name: "Monokai", publisher: "monokai", desc: "The classic Monokai colours: warm, bold and easy on the eyes.", downloads: "3.4M", ...T(true, ["#272822", "#1e1f1c", "#141411", "#f8f8f2", "#90908a", "#a6e22e", "#3e3d32", "#49483e", "#3e3d32", "#414339", "#f8f8f2", "#49483e", "#90908a", "#f8f8f0"], ["#f92672", "#e6db74", "#ae81ff", "#75715e", "#66d9ef", "#a6e22e", "#f8f8f2", "#f8f8f2", "#ae81ff"]) },
  "solarized-light": { name: "Solarized Light", publisher: "ryanolsonx", desc: "Precision colours for machines and people, in their light variant.", downloads: "1.9M", ...T(false, ["#fdf6e3", "#eee8d5", "#ddd6c1", "#586e75", "#93a1a1", "#b58900", "#e8e1cb", "#dfd8c2", "#fdf6e3", "#eee8d5", "#586e75", "rgba(147,161,161,.35)", "#93a1a1", "#657b83"], ["#859900", "#2aa198", "#d33682", "#93a1a1", "#b58900", "#268bd2", "#268bd2", "#657b83", "#cb4b16"]) },
};
const OTHER_EXT = [
  { id: "prettier", name: "Prettier - Code formatter", publisher: "Prettier", desc: "Code formatter using prettier", downloads: "48M", fixed: true, ic: ["P", "#56b3b4"] },
  { id: "eslint", name: "ESLint", publisher: "Microsoft", desc: "Integrates ESLint JavaScript into VS Code.", downloads: "36M", fixed: true, ic: ["ES", "#4b32c3"] },
];

/* ------------------------------------------------------------------ icons */
const I = {
  files: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 3H7.5A1.5 1.5 0 0 0 6 4.5v12A1.5 1.5 0 0 0 7.5 18h9a1.5 1.5 0 0 0 1.5-1.5V7z"/><path d="M14 3v4h4M6 7H4.5A1.5 1.5 0 0 0 3 8.5v11A1.5 1.5 0 0 0 4.5 21H13a1.5 1.5 0 0 0 1.5-1.5V18"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5" stroke-linecap="round"/></svg>',
  git: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="6" cy="5.5" r="2"/><circle cx="6" cy="18.5" r="2"/><circle cx="18" cy="9" r="2"/><path d="M6 7.5v9M18 11c0 4-6 3-11.2 6"/></svg>',
  ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3.5" y="10.5" width="5" height="5"/><rect x="9.5" y="10.5" width="5" height="5"/><rect x="3.5" y="16.5" width="5" height="5"/><rect x="9.5" y="16.5" width="5" height="5"/><rect x="15" y="3" width="5" height="5" transform="rotate(12 17.5 5.5)"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M10.3 3h3.4l.5 2.4 1.6.9 2.3-.8 1.7 2.9-1.8 1.6v1.9l1.8 1.6-1.7 2.9-2.3-.8-1.6.9-.5 2.5h-3.4l-.5-2.5-1.6-.9-2.3.8-1.7-2.9 1.8-1.6v-1.9L4.2 8.4l1.7-2.9 2.3.8 1.6-.9z"/><circle cx="12" cy="12" r="2.6"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1-4 3.8-5.5 7-5.5s6 1.5 7 5.5"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z"/><path d="M8.5 10.7h.01M12 10.7h.01M15.5 10.7h.01" stroke-width="2.4" stroke-linecap="round"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9zM18.5 15l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z"/></svg>',
  panel: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="1.5" y="2.5" width="13" height="11" rx="1"/><path d="M1.5 9.5h13"/></svg>',
  sidebar: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="1.5" y="2.5" width="13" height="11" rx="1"/><path d="M5.5 2.5v11"/></svg>',
  plus: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M9 1.5H4A1.5 1.5 0 0 0 2.5 3v10A1.5 1.5 0 0 0 4 14.5h8a1.5 1.5 0 0 0 1.5-1.5V6"/><path d="M9 1.5V6h4.5M12.5 9.5v4M10.5 11.5h4" /></svg>',
  trash: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.6 9h5.8l.6-9"/></svg>',
  chev: '<svg viewBox="0 0 16 16"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  x: '<svg viewBox="0 0 16 16"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" stroke-width="1.3"/></svg>',
  send: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M2 2.5l12 5.5-12 5.5 1.6-5.5zM3.6 8h5"/></svg>',
  branch: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="4.5" cy="3.5" r="1.5"/><circle cx="4.5" cy="12.5" r="1.5"/><circle cx="11.5" cy="5.5" r="1.5"/><path d="M4.5 5v6M11.5 7c0 3-4 2.5-7 4"/></svg>',
  bell: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M8 2a3.6 3.6 0 0 0-3.6 3.6V8L3 10.5h10L11.6 8V5.6A3.6 3.6 0 0 0 8 2zM6.6 12.5a1.5 1.5 0 0 0 2.8 0"/></svg>',
  sun: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><circle cx="8" cy="8" r="2.8"/><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1"/></svg>',
  moon: '<svg viewBox="0 0 16 16"><path d="M12.5 10A5.5 5.5 0 0 1 6 3.5a5.5 5.5 0 1 0 6.5 6.5z" fill="currentColor"/></svg>',
};
const FILE_BADGE = { md: ["M↓", "#519aba"], json: ["{}", "#cbcb41"], ts: ["TS", "#3178c6"], js: ["JS", "#cbcb41"], jsx: ["⚛", "#61dafb"], css: ["#", "#42a5f5"], html: ["<>", "#e44d26"], txt: ["≡", "#9e9e9e"] };
const Badge = ({ path }) => {
  const [t, c] = FILE_BADGE[extOf(path)] || ["≡", "#9e9e9e"];
  return <span className="vs-badge" style={{ color: c }}>{t}</span>;
};
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const keyLabel = (k) => (isMac ? k.replace(/Ctrl\+/g, "⌘").replace(/Alt\+/g, "⌥").replace(/Shift\+/g, "⇧") : k);
const COMMENT = { js: ["// ", ""], jsx: ["// ", ""], ts: ["// ", ""], tsx: ["// ", ""], css: ["/* ", " */"], md: ["<!-- ", " -->"], html: ["<!-- ", " -->"] };

/** Inline **bold** and `code` in assistant answers, as React nodes (never raw HTML). */
function Rich({ text }) {
  return String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith("`") && p.endsWith("`") && p.length > 1 ? <code key={i}>{p.slice(1, -1)}</code> : p);
}

/* ------------------------------------------------------------------ the app */
export default function Code() {
  const os = useOS();
  const win = useWin();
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
  const [panel, setPanel] = useState(null); // null | "terminal" | "problems"
  const [chatOpen, setChatOpen] = useState(false);
  const [pick, setPick] = useState(null); // quick pick: { mode: "files" | "commands" | "themes", q }
  const [menu, setMenu] = useState(null); // "account" | "manage"
  const [chord, setChord] = useState(false); // Ctrl+K pressed, waiting for the second key
  const [fontSize, setFontSize] = useState(() => store.get("codeFont", 13));
  const [installed, setInstalled] = useState(() => store.get("codeExt", []).filter((id) => THEMES[id]));
  const [installing, setInstalling] = useState({});
  const [themeId, setThemeId] = useState(() => { const t = store.get("codeTheme", "dark-modern"); return THEMES[t] ? t : "dark-modern"; });
  const [preview, setPreview] = useState(null); // theme shown while choosing in the picker
  const [extQ, setExtQ] = useState("");
  const lastDark = useRef(store.get("codeLastDark", "dark-modern"));
  const root = useRef(null);
  const termInput = useRef(null);
  const chatInput = useRef(null);

  const saved = (p) => (p in userFiles ? userFiles[p] : gen[p]);
  const text = (p) => (p in buffers ? buffers[p] : saved(p));
  const exists = (p) => p in gen || p in userFiles;
  const isDirty = (p) => p in buffers && buffers[p] !== saved(p);
  const allPaths = [...new Set([...Object.keys(gen), ...Object.keys(userFiles)])].sort((a, b) => {
    const da = a.includes("/"), db = b.includes("/");
    return da !== db ? (da ? -1 : 1) : a.localeCompare(b);
  });

  const persist = (next) => { setUserFiles(next); store.set("codeFiles", next); };
  const openFile = (p, line) => {
    if (!exists(p)) return;
    setTabs((t) => (t.includes(p) ? t : [...t, p])); setActive(p);
    if (line) setTimeout(() => goToLine(line), 30);
  };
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
  const saveAll = () => {
    const dirty = Object.keys(buffers);
    if (!dirty.length) return;
    persist({ ...userFiles, ...buffers });
    setBuffers({});
  };
  const startNewFile = () => { setView("files"); setSideOpen(true); setCreating(true); };
  const createFile = () => {
    const name = newName.trim();
    if (!name) { setCreating(false); return; }
    if (!/^[\w.\- /]+$/.test(name) || name.endsWith("/")) return setNameErr("Use letters, numbers, - _ . and /");
    if (exists(name)) return setNameErr(`A file named ${name} already exists`);
    const starter = extOf(name) === "md" ? `# ${name.replace(/\.md$/, "")}\n\n` : extOf(name) === "json" ? "{\n  \n}\n" : "";
    persist({ ...userFiles, [name]: starter });
    setCreating(false); setNewName(""); setNameErr("");
    setTabs((t) => [...t, name]); setActive(name);
  };
  const deleteFile = (p, e) => {
    e.stopPropagation();
    const n = { ...userFiles }; delete n[p];
    persist(n);
    setBuffers((b) => { const x = { ...b }; delete x[p]; return x; });
    closeTab(p);
  };

  /* ---------- themes and extensions */
  const theme = THEMES[preview || themeId];
  useLayoutEffect(() => {
    const w = root.current?.closest(".win") || root.current;
    if (!w) return;
    for (const [k, v] of Object.entries(theme.vars)) w.style.setProperty(k, v);
    w.classList.toggle("vs-light", !theme.dark);
  }, [theme]);
  const applyTheme = (id) => {
    if (!THEMES[id]) return;
    setThemeId(id); store.set("codeTheme", id); setPreview(null);
    if (THEMES[id].dark) { lastDark.current = id; store.set("codeLastDark", id); }
  };
  const toggleLight = () => applyTheme(THEMES[themeId].dark ? "light-modern" : (THEMES[lastDark.current] && (THEMES[lastDark.current].builtIn || installed.includes(lastDark.current)) ? lastDark.current : "dark-modern"));
  const available = Object.keys(THEMES).filter((id) => THEMES[id].builtIn || installed.includes(id));
  const install = (id) => {
    if (installing[id] || installed.includes(id)) return;
    setInstalling((s) => ({ ...s, [id]: true }));
    setTimeout(() => {
      setInstalling((s) => { const n = { ...s }; delete n[id]; return n; });
      setInstalled((l) => { const n = [...new Set([...l, id])]; store.set("codeExt", n); return n; });
      applyTheme(id); // like VS Code: a new color theme is applied once installed
    }, 900 + Math.random() * 600);
  };
  const uninstall = (id) => {
    setInstalled((l) => { const n = l.filter((x) => x !== id); store.set("codeExt", n); return n; });
    if (themeId === id) applyTheme(THEMES[id].dark ? "dark-modern" : "light-modern");
  };

  /* ---------- editor */
  const ta = useRef(null), pre = useRef(null), gutter = useRef(null);
  const value = active ? text(active) ?? "" : "";
  const lines = value.split("\n").length;
  const lh = Math.round(fontSize * 1.54);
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
  const goToLine = (n) => {
    const el = ta.current;
    if (!el) return;
    const ls = el.value.split("\n");
    const at = ls.slice(0, Math.max(0, n - 1)).reduce((s, l) => s + l.length + 1, 0);
    el.focus();
    el.setSelectionRange(at, at + (ls[n - 1] || "").length);
    el.scrollTop = Math.max(0, (n - 4) * lh);
    syncScroll(); updateCursor();
  };
  const toggleComment = () => {
    const el = ta.current, c = COMMENT[extOf(active || "")];
    if (!el || !c) return;
    const v = el.value, s = v.lastIndexOf("\n", el.selectionStart - 1) + 1;
    let e = v.indexOf("\n", Math.max(el.selectionEnd - (el.selectionEnd > el.selectionStart && v[el.selectionEnd - 1] === "\n" ? 1 : 0), el.selectionStart));
    if (e < 0) e = v.length;
    const block = v.slice(s, e).split("\n");
    const [pre1, post] = c;
    const isC = (l) => !l.trim() || (l.trimStart().startsWith(pre1.trim()) && (!post || l.trimEnd().endsWith(post.trim())));
    const allC = block.filter((l) => l.trim()).every(isC);
    const out = block.map((l) => {
      if (!l.trim()) return l;
      const ind = l.match(/^\s*/)[0];
      if (allC) { let b = l.slice(ind.length); b = b.startsWith(pre1) ? b.slice(pre1.length) : b.slice(pre1.trim().length); if (post) b = b.endsWith(post) ? b.slice(0, -post.length) : b.replace(new RegExp(post.trim().replace(/[*/]/g, "\\$&") + "$"), ""); return ind + b; }
      return ind + pre1 + l.slice(ind.length) + post;
    }).join("\n");
    el.setSelectionRange(s, e);
    el.setRangeText(out, s, e, "select");
    setBuffers((b) => ({ ...b, [active]: el.value }));
  };
  const onKeyDown = (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      e.currentTarget.setRangeText("  ", e.currentTarget.selectionStart, e.currentTarget.selectionEnd, "end");
      const v = e.currentTarget.value;
      setBuffers((b) => ({ ...b, [active]: v }));
    }
  };
  useEffect(() => { if (ta.current) { ta.current.scrollTop = 0; syncScroll(); updateCursor(); } }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- views, panel and chat */
  const showView = (k) => { setView(k); setSideOpen(true); };
  const toggleView = (k) => { if (view === k && sideOpen) setSideOpen(false); else showView(k); };
  const togglePanel = (which = "terminal") => setPanel((p) => (p ? null : which));
  useEffect(() => { if (panel === "terminal") setTimeout(() => termInput.current?.focus(), 0); else if (!panel) ta.current?.focus(); }, [panel]);
  const openChat = () => { setChatOpen(true); setTimeout(() => chatInput.current?.focus(), 0); };
  const zoom = (d) => setFontSize((f) => { const n = d ? Math.max(9, Math.min(24, f + d)) : 13; store.set("codeFont", n); return n; });

  const COMMANDS = [
    ["File: New File…", "", startNewFile],
    ["File: Save", "Ctrl+S", () => save()],
    ["File: Save All", "Ctrl+Alt+S", saveAll],
    ["View: Close Editor", "Alt+W", () => active && closeTab(active)],
    ["Go to File…", "Ctrl+P", () => setPick({ mode: "files", q: "" })],
    ["View: Toggle Terminal", "Ctrl+J", () => togglePanel("terminal")],
    ["View: Toggle Panel", "Ctrl+J", () => togglePanel(panel || "terminal")],
    ["View: Show Problems", "Ctrl+Shift+M", () => setPanel("problems")],
    ["View: Toggle Primary Side Bar Visibility", "Ctrl+B", () => setSideOpen((o) => !o)],
    ["View: Show Explorer", "Ctrl+Shift+E", () => showView("files")],
    ["View: Show Search", "Ctrl+Shift+F", () => showView("search")],
    ["View: Show Source Control", "Ctrl+Shift+G", () => showView("git")],
    ["View: Show Extensions", "Ctrl+Shift+X", () => showView("ext")],
    ["Chat: Open Chat", "Ctrl+Alt+I", openChat],
    ["View: Toggle Secondary Side Bar (Chat)", "Ctrl+Alt+B", () => setChatOpen((o) => !o)],
    ["Preferences: Color Theme", "Ctrl+K Ctrl+T", () => setPick({ mode: "themes", q: "" })],
    ["Preferences: Toggle between Light/Dark Themes", "", toggleLight],
    ["Preferences: Open Settings", "Ctrl+,", () => os.open("settings", "appearance")],
    ["Help: Keyboard Shortcuts", "Ctrl+K Ctrl+S", () => setPick({ mode: "commands", q: "" })],
    ["Editor: Toggle Line Comment", "Ctrl+/", toggleComment],
    ["View: Zoom In", "Ctrl+=", () => zoom(1)],
    ["View: Zoom Out", "Ctrl+-", () => zoom(-1)],
    ["View: Reset Zoom", "Ctrl+0", () => zoom(0)],
  ];
  const SHORTCUTS = COMMANDS.filter(([, k]) => k).map(([l, k]) => [keyLabel(k), l.replace(/^[^:]+:\s*/, "")]);

  /* ---------- keyboard shortcuts (only while this window is the front one) */
  const keys = useRef(null);
  keys.current = (e) => {
    if (!win.active || os.phase !== "desk") return;
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), code = e.code;
    const run = (fn) => { e.preventDefault(); e.stopPropagation(); fn(); };
    if (chord) {
      setChord(false);
      if (mod && k === "t") return run(() => setPick({ mode: "themes", q: "" }));
      if (mod && k === "s") return run(() => setPick({ mode: "commands", q: "" }));
      if (["control", "meta", "shift", "alt"].includes(k)) return setChord(true);
      return run(() => {});
    }
    if (e.key === "Escape" && (pick || menu)) return run(() => { setPick(null); setMenu(null); setPreview(null); });
    if (e.key === "F1" || (mod && e.shiftKey && k === "p")) return run(() => setPick({ mode: "commands", q: "" }));
    if (e.altKey && !mod && code === "KeyW") return run(() => active && closeTab(active));
    if (!mod) return;
    if (e.altKey) {
      if (code === "KeyI") return run(openChat);
      if (code === "KeyB") return run(() => setChatOpen((o) => !o));
      if (code === "KeyS") return run(saveAll);
      return;
    }
    if (e.shiftKey) {
      const v = { KeyE: "files", KeyF: "search", KeyG: "git", KeyX: "ext" }[code];
      if (v) return run(() => showView(v));
      if (code === "KeyM") return run(() => setPanel("problems"));
      return;
    }
    if (k === "j" || code === "Backquote") return run(() => togglePanel("terminal"));
    if (k === "b") return run(() => setSideOpen((o) => !o));
    if (k === "p") return run(() => setPick({ mode: "files", q: "" }));
    if (k === "s") return run(() => save());
    if (k === "k") return run(() => setChord(true));
    if (k === "/" || code === "Slash") return run(toggleComment);
    if (k === "," ) return run(() => os.open("settings", "appearance"));
    if (k === "=" || k === "+") return run(() => zoom(1));
    if (k === "-") return run(() => zoom(-1));
    if (k === "0") return run(() => zoom(0));
  };
  useEffect(() => {
    // Capture phase on window: runs before the desktop's own shortcuts (Ctrl+K is Spotlight there).
    const f = (e) => keys.current(e);
    addEventListener("keydown", f, true);
    return () => removeEventListener("keydown", f, true);
  }, []);
  useEffect(() => { if (!win.active) { setChord(false); setMenu(null); } }, [win.active]);

  /* ---------- search, source control, tree */
  const results = query.trim().length < 2 ? [] : allPaths.flatMap((p) => text(p).split("\n").map((l, i) => ({ p, i, l }))
    .filter((x) => x.l.toLowerCase().includes(query.trim().toLowerCase()))).slice(0, 80);
  const changed = allPaths.filter((p) => p in userFiles || isDirty(p));
  const rootFiles = allPaths.filter((p) => !p.includes("/"));
  const folders = [...new Set(allPaths.filter((p) => p.includes("/")).map((p) => p.split("/")[0]))];
  const fileRow = (p, depth) => (
    <div key={p} className={"vs-row" + (p === active ? " on" : "")} style={{ paddingLeft: 12 + depth * 12 }} onClick={() => openFile(p)} title={p}>
      <Badge path={p} /><span className="vs-name">{p.split("/").pop()}</span>
      {isDirty(p) && <span className="vs-dot" />}
      {!(p in gen) && <button className="vs-del" title="Delete file" onClick={(e) => deleteFile(p, e)}><Svg html={I.trash} /></button>}
    </div>
  );
  const workspace = Object.fromEntries(allPaths.map((p) => [p, text(p) ?? ""]));

  /* ---------- extensions list */
  const eq = extQ.trim().toLowerCase();
  const themeExts = Object.entries(THEMES).filter(([, t]) => !t.builtIn).filter(([, t]) => !eq || `${t.name} ${t.publisher} theme`.toLowerCase().includes(eq));
  const extRow = (id, t) => {
    const isIn = installed.includes(id), busy = installing[id], on = themeId === id;
    return (
      <div key={id} className="vs-ext">
        <span className="vs-ext-ic theme" style={{ background: t.vars["--vs-bg"], color: t.vars["--tk-kw"], borderColor: t.vars["--vs-line"] }}>
          <i style={{ background: t.vars["--tk-str"] }} /><i style={{ background: t.vars["--tk-fn"] }} /><i style={{ background: t.vars["--tk-kw"] }} />
        </span>
        <div>
          <b>{t.name}</b>
          <small>{t.desc}</small>
          <span className="vs-ext-meta"><em>{t.publisher}</em> · ⤓ {t.downloads}</span>
          <span className="vs-ext-acts">
            {busy ? <button className="vs-btn" disabled>Installing…</button>
              : isIn ? <>
                <button className="vs-btn" disabled={on} onClick={() => applyTheme(id)}>{on ? "Active" : "Set Color Theme"}</button>
                <button className="vs-btn ghost" onClick={() => uninstall(id)}>Uninstall</button>
              </> : <button className="vs-btn" onClick={() => install(id)}>Install</button>}
          </span>
        </div>
      </div>
    );
  };

  const gridCls = ["vscode", sideOpen ? "" : "no-side", chatOpen ? "with-chat" : ""].filter(Boolean).join(" ");
  return (
    <div className={gridCls} ref={root} style={{ "--vs-fs": fontSize + "px", "--vs-lh": lh + "px" }} onPointerDown={(e) => { if (menu && !e.target.closest(".vs-menu, .vs-activity")) setMenu(null); }}>
      <div className="vs-activity">
        {[["files", "Explorer", "Ctrl+Shift+E"], ["search", "Search", "Ctrl+Shift+F"], ["git", "Source Control", "Ctrl+Shift+G"], ["ext", "Extensions", "Ctrl+Shift+X"]].map(([k, t, sc]) => (
          <button key={k} title={`${t} (${keyLabel(sc)})`} aria-label={t} className={view === k && sideOpen ? "on" : ""} onClick={() => toggleView(k)}>
            <Svg html={I[k]} />{k === "git" && changed.length > 0 && <span className="vs-count">{changed.length}</span>}
          </button>
        ))}
        <button title={`Chat (${keyLabel("Ctrl+Alt+I")})`} aria-label="Chat" className={chatOpen ? "on" : ""} onClick={() => (chatOpen ? setChatOpen(false) : openChat())}><Svg html={I.chat} /></button>
        <span className="vs-spacer" />
        <button title="Accounts" aria-label="Accounts" aria-haspopup="menu" aria-expanded={menu === "account"} className={menu === "account" ? "on" : ""} onClick={() => setMenu((m) => (m === "account" ? null : "account"))}><Svg html={I.user} /></button>
        <button title="Manage" aria-label="Manage" aria-haspopup="menu" aria-expanded={menu === "manage"} className={menu === "manage" ? "on" : ""} onClick={() => setMenu((m) => (m === "manage" ? null : "manage"))}><Svg html={I.gear} /></button>
      </div>

      <aside className="vs-side" hidden={!sideOpen}>
        {view === "files" && (
          <>
            <div className="vs-head">EXPLORER<button title="New File…" onClick={startNewFile}><Svg html={I.plus} /></button></div>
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
                <div key={k} className="vs-row res" onClick={() => openFile(r.p, r.i + 1)}>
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
            <div className="vs-new"><input placeholder="Search Extensions in Marketplace" value={extQ} onChange={(e) => setExtQ(e.target.value)} aria-label="Search extensions" /></div>
            <div className="vs-ext-h">INSTALLED</div>
            {OTHER_EXT.filter((x) => !eq || x.name.toLowerCase().includes(eq)).map((x) => (
              <div key={x.id} className="vs-ext">
                <span className="vs-ext-ic" style={{ background: x.ic[1], color: "#fff" }}>{x.ic[0]}</span>
                <div><b>{x.name}</b><small>{x.desc}</small><span className="vs-ext-meta"><em>{x.publisher}</em></span></div>
              </div>
            ))}
            {themeExts.filter(([id]) => installed.includes(id)).map(([id, t]) => extRow(id, t))}
            {themeExts.some(([id]) => !installed.includes(id)) && <div className="vs-ext-h">THEMES · MARKETPLACE</div>}
            {themeExts.filter(([id]) => !installed.includes(id)).map(([id, t]) => extRow(id, t))}
          </>
        )}
      </aside>

      <section className="vs-main">
        <div className="vs-tabs">
          {tabs.map((p) => (
            <div key={p} className={"vs-tab" + (p === active ? " on" : "")} onClick={() => setActive(p)} onAuxClick={(e) => e.button === 1 && closeTab(p, e)}>
              <Badge path={p} /><span>{p.split("/").pop()}</span>
              <button className={"vs-close" + (isDirty(p) ? " dirty" : "")} title={`Close (${keyLabel("Alt+W")})`} onClick={(e) => closeTab(p, e)}><Svg html={I.x} /></button>
            </div>
          ))}
          <span className="vs-spacer" />
          <span className="vs-tabacts">
            <button title={`Toggle Primary Side Bar (${keyLabel("Ctrl+B")})`} aria-label="Toggle side bar" className={sideOpen ? "on" : ""} onClick={() => setSideOpen((o) => !o)}><Svg html={I.sidebar} /></button>
            <button title={`Toggle Panel (${keyLabel("Ctrl+J")})`} aria-label="Toggle panel" className={panel ? "on" : ""} onClick={() => togglePanel("terminal")}><Svg html={I.panel} /></button>
            <button title={`Chat (${keyLabel("Ctrl+Alt+I")})`} aria-label="Toggle chat" className={chatOpen ? "on" : ""} onClick={() => (chatOpen ? setChatOpen(false) : openChat())}><Svg html={I.spark} /></button>
          </span>
        </div>
        <div className="vs-center">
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
                <a onClick={startNewFile}>New File…</a>
                <a onClick={() => openFile("README.md")}>Open README.md</a>
                <a onClick={() => setPick({ mode: "files", q: "" })}>Go to File… <kbd>{keyLabel("Ctrl+P")}</kbd></a>
                <a onClick={() => setPick({ mode: "commands", q: "" })}>Show All Commands <kbd>{keyLabel("Ctrl+Shift+P")}</kbd></a>
                <a onClick={() => togglePanel("terminal")}>Toggle Terminal <kbd>{keyLabel("Ctrl+J")}</kbd></a>
                <a onClick={openChat}>Ask the assistant <kbd>{keyLabel("Ctrl+Alt+I")}</kbd></a>
              </div>
            </div>
          )}
        </div>
        {panel && (
          <div className="vs-panel">
            <div className="vs-panel-tabs">
              <button className={panel === "problems" ? "on" : ""} onClick={() => setPanel("problems")}>PROBLEMS</button>
              <button className={panel === "terminal" ? "on" : ""} onClick={() => setPanel("terminal")}>TERMINAL</button>
              <span className="vs-spacer" />
              <button className="vs-icon-btn" title={`Close Panel (${keyLabel("Ctrl+J")})`} aria-label="Close panel" onClick={() => setPanel(null)}><Svg html={I.x} /></button>
            </div>
            {panel === "problems"
              ? <div className="vs-muted">No problems have been detected in the workspace.</div>
              : <VsTerminal inputRef={termInput} files={workspace} changed={changed} openFile={openFile} close={() => setPanel(null)} os={os} />}
          </div>
        )}
      </section>

      {chatOpen && <VsChat inputRef={chatInput} files={workspace} active={active} changed={changed} shortcuts={SHORTCUTS} close={() => setChatOpen(false)}
        openFile={openFile} run={(cmd, arg) => ({ themes: () => setPick({ mode: "themes", q: "" }), extensions: () => showView("ext"), terminal: () => setPanel("terminal"), palette: () => setPick({ mode: "commands", q: "" }), open: () => openFile(arg) })[cmd]?.()} />}

      <footer className="vs-status">
        <span><Svg html={I.branch} /> main{changed.length ? "*" : ""}</span>
        <button onClick={() => setPanel("problems")} title="Problems">⊗ 0 ⚠ 0</button>
        {chord && <span>(Ctrl+K) was pressed. Waiting for second key of chord…</span>}
        <span className="vs-spacer" />
        {active && <><span>Ln {cursor.ln}, Col {cursor.col}</span><span>Spaces: 2</span><span>UTF-8</span><span>{langOf(active)}</span></>}
        <button onClick={() => setPick({ mode: "themes", q: "" })} title="Color Theme">{theme.name}</button>
        <span>{active && isDirty(active) ? `● Unsaved — ${keyLabel("Ctrl+S")}` : "✓ Saved"}</span>
        <button onClick={() => (chatOpen ? setChatOpen(false) : openChat())} title="Chat" aria-label="Chat"><Svg html={I.spark} /></button>
        <button title="Notifications" aria-label="Notifications" onClick={() => os.setNc(true)}><Svg html={I.bell} /></button>
      </footer>

      {menu === "account" && (
        <div className="vs-menu" role="menu" style={{ bottom: 70 }}>
          <div className="vs-menu-h"><span className="vs-avatar">{(SITE.initial || short[0] || "?").toUpperCase()}</span><div><b>{SITE.name}</b><small>{SITE.email}</small></div></div>
          <button role="menuitem" onClick={() => { setMenu(null); openChat(); }}>Chat with Assistant<kbd>{keyLabel("Ctrl+Alt+I")}</kbd></button>
          {links.find((l) => /github/i.test(l.name)) && <button role="menuitem" onClick={() => { setMenu(null); window.open(links.find((l) => /github/i.test(l.name)).url, "_blank", "noopener"); }}>Open GitHub Profile ↗</button>}
          <button role="menuitem" onClick={() => { setMenu(null); os.copyEmail(); }}>Copy Email Address</button>
          <div className="vs-menu-sep" />
          <button role="menuitem" onClick={() => { setMenu(null); os.open("settings", "general"); }}>Manage Profile…</button>
          <div className="vs-menu-note">Settings Sync: your files, themes and extensions are saved in this browser.</div>
        </div>
      )}
      {menu === "manage" && (
        <div className="vs-menu" role="menu" style={{ bottom: 26 }}>
          <button role="menuitem" onClick={() => { setMenu(null); setPick({ mode: "commands", q: "" }); }}>Command Palette…<kbd>{keyLabel("Ctrl+Shift+P")}</kbd></button>
          <div className="vs-menu-sep" />
          <button role="menuitem" onClick={() => { setMenu(null); os.open("settings", "appearance"); }}>Settings<kbd>{keyLabel("Ctrl+,")}</kbd></button>
          <button role="menuitem" onClick={() => { setMenu(null); showView("ext"); }}>Extensions<kbd>{keyLabel("Ctrl+Shift+X")}</kbd></button>
          <button role="menuitem" onClick={() => { setMenu(null); setPick({ mode: "commands", q: "" }); }}>Keyboard Shortcuts<kbd>{keyLabel("Ctrl+K Ctrl+S")}</kbd></button>
          <div className="vs-menu-sep" />
          <button role="menuitem" onClick={() => { setMenu(null); setPick({ mode: "themes", q: "" }); }}>Color Theme<kbd>{keyLabel("Ctrl+K Ctrl+T")}</kbd></button>
          <button role="menuitem" onClick={() => { setMenu(null); toggleLight(); }}><Svg html={theme.dark ? I.sun : I.moon} />{theme.dark ? "Switch to Light Theme" : "Switch to Dark Theme"}</button>
        </div>
      )}

      {pick && (
        <QuickPick pick={pick} setPick={setPick} paths={allPaths} commands={COMMANDS} themes={available} current={themeId}
          onFile={(p) => openFile(p)} onTheme={applyTheme} onPreview={setPreview} keyLabel={keyLabel} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ quick open / command palette / theme picker */
function QuickPick({ pick, setPick, paths, commands, themes, current, onFile, onTheme, onPreview, keyLabel: kl }) {
  const [sel, setSel] = useState(0);
  const list = useRef(null);
  const mode = pick.mode === "files" && pick.q.startsWith(">") ? "commands" : pick.mode;
  const q = (mode === "commands" && pick.q.startsWith(">") ? pick.q.slice(1) : pick.q).trim().toLowerCase();
  const items = mode === "files" ? paths.filter((p) => p.toLowerCase().includes(q)).map((p) => ({ key: p, label: p.split("/").pop(), sub: p.includes("/") ? p.split("/").slice(0, -1).join("/") : "", go: () => onFile(p), badge: p }))
    : mode === "themes" ? themes.filter((id) => THEMES[id].name.toLowerCase().includes(q)).map((id) => ({ key: id, label: THEMES[id].name, sub: (THEMES[id].dark ? "dark" : "light") + (id === current ? " · current" : ""), go: () => onTheme(id), id }))
    : commands.filter(([l]) => l.toLowerCase().includes(q)).map(([l, k, fn]) => ({ key: l, label: l, kbd: k && kl(k), go: fn }));
  useEffect(() => { setSel(mode === "themes" ? Math.max(0, items.findIndex((x) => x.id === current)) : 0); }, [mode, q]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (mode === "themes" && items[sel]) onPreview(items[sel].id); }, [sel, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { list.current?.querySelector(".on")?.scrollIntoView({ block: "nearest" }); }, [sel]);
  const close = () => { onPreview(null); setPick(null); };
  const choose = (i) => { const it = items[i]; setPick(null); if (mode !== "themes") onPreview(null); it?.go(); };
  return (
    <div className="vs-pick-back" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="vs-pick" role="dialog" aria-label="Quick pick">
        <input autoFocus value={pick.q} aria-label="Type to search"
          placeholder={mode === "files" ? "Search files by name (type > for commands)" : mode === "themes" ? "Select Color Theme (Up/Down Keys to Preview)" : "Type the name of a command to run"}
          onChange={(e) => setPick({ ...pick, q: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
            else if (e.key === "Enter") { e.preventDefault(); choose(sel); }
            else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
          }} />
        {pick.mode === "commands" && !pick.q && <div className="vs-pick-h">All commands · keyboard shortcuts on the right</div>}
        <div className="vs-pick-list" ref={list}>
          {items.map((it, i) => (
            <button key={it.key} className={i === sel ? "on" : ""} onMouseEnter={() => setSel(i)} onClick={() => choose(i)}>
              {it.badge && <Badge path={it.badge} />}<span className="vs-pick-l">{it.label}</span>{it.sub && <small>{it.sub}</small>}{it.kbd && <kbd>{it.kbd}</kbd>}
            </button>
          ))}
          {!items.length && <div className="vs-muted">No matching results</div>}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ integrated terminal (Ctrl+J) */
function VsTerminal({ inputRef, files, changed, openFile, close, os }) {
  const [lines, setLines] = useState([{ t: "Type help to see the commands. Ctrl+J hides this panel.", c: "dim" }]);
  const [v, setV] = useState("");
  const hist = useRef([]), hp = useRef(0), out = useRef(null);
  useLayoutEffect(() => { if (out.current) out.current.scrollTop = out.current.scrollHeight; }, [lines]);
  const prompt = `${slug(short) || "portfolio"} % `;
  const run = (line) => {
    const o = [{ t: prompt + line, c: "cmd" }];
    const p = (t, c) => o.push({ t, c });
    const [cmd, ...a] = line.trim().split(/\s+/);
    const paths = Object.keys(files).sort();
    const find = (name) => paths.find((x) => x === name || x.endsWith("/" + name) || x === name.replace(/^\.\//, ""));
    switch ((cmd || "").toLowerCase()) {
      case "": break;
      case "help": p("ls [folder]      list files\ncat <file>       print a file\ncode <file>      open a file in the editor\ngit status       show changed files\ngrep <text>      search all files\nnpm run hire     say hello\nnode -v · pwd · date · whoami · echo · clear · exit"); break;
      case "ls": { const d = (a[0] || "").replace(/\/$/, ""); const names = [...new Set(paths.filter((x) => !d || x.startsWith(d + "/")).map((x) => { const rest = d ? x.slice(d.length + 1) : x; return rest.includes("/") ? rest.split("/")[0] + "/" : rest; }))]; p(names.length ? names.join("  ") : `ls: ${a[0]}: No such file or directory`, names.length ? "" : "err"); break; }
      case "cat": { const f = a[0] && find(a[0]); if (f) p(files[f]); else p(`cat: ${a[0] || ""}: No such file`, "err"); break; }
      case "code": case "open": { const f = a[0] && find(a[0]); if (f) { openFile(f); p(`Opened ${f}`, "dim"); } else p(`code: ${a[0] || ""}: No such file`, "err"); break; }
      case "git": if (a[0] === "status") p(changed.length ? "On branch main\nChanges:\n" + changed.map((x) => "  modified:   " + x).join("\n") : "On branch main\nnothing to commit, working tree clean"); else if (a[0] === "log") p("commit a1b2c3d (HEAD -> main)\n    Portfolio OS"); else p("usage: git status | git log", "err"); break;
      case "grep": { const t = a.join(" ").toLowerCase(); if (!t) { p("usage: grep <text>", "err"); break; } const hits = paths.flatMap((f) => files[f].split("\n").map((l, i) => [f, i + 1, l]).filter(([, , l]) => l.toLowerCase().includes(t))).slice(0, 30); p(hits.length ? hits.map(([f, n, l]) => `${f}:${n}: ${l.trim()}`).join("\n") : "no matches"); break; }
      case "npm": if (a.join(" ") === "run hire") { p(`> open mailto:${SITE.email}`); p(`Say hello at ${SITE.email} ✉️`); } else if (a[0] === "start" || a.join(" ") === "run dev") p("  VITE ready — you're already looking at it 🙂"); else p("npm: try `npm run hire`", "err"); break;
      case "node": p(a[0] === "-v" || a[0] === "--version" ? "v22.0.0" : "Welcome to Node.js. (This terminal runs a few portfolio commands, not real Node.)"); break;
      case "pwd": p(`/Users/${user}/${slug(short) || "portfolio"}`); break;
      case "date": p(new Date().toString()); break;
      case "whoami": p(user); break;
      case "echo": p(a.join(" ")); break;
      case "theme": if (["dark", "light", "auto"].includes(a[0])) { os.setTheme(a[0]); p(`Appearance set to ${a[0]}.`); } else p("usage: theme dark|light|auto", "err"); break;
      case "clear": case "cls": setLines([]); return;
      case "exit": close(); return;
      default: p(`zsh: command not found: ${cmd}`, "err");
    }
    setLines((l) => [...l, ...o].slice(-400));
  };
  return (
    <div className="vs-term selectable" ref={out} onClick={() => { if (!getSelection().toString()) inputRef.current?.focus(); }}>
      {lines.map((l, i) => <pre key={i} className={l.c || ""}>{l.t}</pre>)}
      <div className="vs-term-in">
        <span>{prompt}</span>
        <input ref={inputRef} value={v} aria-label="Terminal input" spellCheck="false" autoComplete="off" autoCapitalize="off"
          onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") { if (v.trim()) { hist.current = [...hist.current, v].slice(-50); } hp.current = hist.current.length; run(v); setV(""); }
            else if (e.key === "ArrowUp") { e.preventDefault(); if (hp.current > 0) setV(hist.current[--hp.current]); }
            else if (e.key === "ArrowDown") { e.preventDefault(); hp.current = Math.min(hist.current.length, hp.current + 1); setV(hist.current[hp.current] || ""); }
            else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); setLines([]); }
          }} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ chat assistant (right side) */
let chatId = 0;
function VsChat({ inputRef, files, active, changed, shortcuts, close, openFile, run }) {
  const [msgs, setMsgs] = useState([]); // { id, who: "me" | "ai", text?, res?, model? }
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [ai, setAi] = useState("unavailable"); // Chrome's on-device model, if it's ready
  const [useAi, setUseAi] = useState(false);
  const box = useRef(null);
  useEffect(() => { onDeviceStatus().then(setAi); }, []);
  useLayoutEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [msgs, busy]);
  const ask = async (q) => {
    q = q.trim();
    if (!q || busy) return;
    setText("");
    setMsgs((m) => [...m, { id: ++chatId, who: "me", text: q }]);
    const ctx = { files, active, changed, site: SITE, experience, projects, links, shortcuts };
    const res = answer(q, ctx);
    if (useAi && ai === "available") {
      setBusy(true);
      try {
        const out = await askOnDevice(q, contextFor(q, files));
        setMsgs((m) => [...m, { id: ++chatId, who: "ai", model: "On-device model", res: { blocks: String(out).split(/\n{2,}/).map((p) => ({ t: "p", text: p })), refs: res.refs, actions: res.actions } }]);
      } catch {
        setMsgs((m) => [...m, { id: ++chatId, who: "ai", model: "Workspace search", res }]);
      }
      setBusy(false);
    } else {
      setBusy(true);
      setTimeout(() => { setMsgs((m) => [...m, { id: ++chatId, who: "ai", model: "Workspace search", res }]); setBusy(false); }, 250);
    }
  };
  const starters = ["What are my skills?", "Summarize my experience", "How can someone contact me?", "Explain the current file", "Which projects use React?"];
  return (
    <aside className="vs-chat" aria-label="Chat">
      <div className="vs-head">CHAT
        <span>
          {msgs.length > 0 && <button title="Clear chat" aria-label="Clear chat" onClick={() => setMsgs([])}><Svg html={I.trash} /></button>}
          <button title="Close chat" aria-label="Close chat" onClick={close}><Svg html={I.x} /></button>
        </span>
      </div>
      <div className="vs-chat-log" ref={box}>
        {!msgs.length && (
          <div className="vs-chat-hi">
            <span className="vs-chat-mark"><Svg html={I.spark} /></span>
            <b>Ask about your workspace</b>
            <p>Answers come from the files in this editor — your profile, experience, projects and any file you create. Everything stays in your browser.</p>
            {starters.map((s) => <button key={s} onClick={() => ask(s)}>{s}</button>)}
          </div>
        )}
        {msgs.map((m) => (m.who === "me" ? <div key={m.id} className="vs-q">{m.text}</div> : (
          <div key={m.id} className="vs-a">
            <small className="vs-a-who"><Svg html={I.spark} /> Assistant · {m.model}</small>
            {m.res.blocks.map((b, i) => (b.t === "ul" ? <ul key={i}>{b.items.map((x, j) => <li key={j}><Rich text={x} /></li>)}</ul> : b.t === "code" ? <pre key={i}>{b.text}</pre> : <p key={i}><Rich text={b.text} /></p>))}
            {m.res.refs.length > 0 && (
              <div className="vs-refs"><small>References</small>
                {m.res.refs.slice(0, 6).map((r, i) => <button key={i} onClick={() => openFile(r.path, r.line)}><Badge path={r.path} />{r.path}<span>:{r.line}</span></button>)}
              </div>
            )}
            {m.res.actions?.length > 0 && <div className="vs-acts">{m.res.actions.map((a) => <button key={a.label} className="vs-btn" onClick={() => run(a.cmd, a.arg)}>{a.label}</button>)}</div>}
          </div>
        )))}
        {busy && <div className="vs-a"><small className="vs-a-who"><Svg html={I.spark} /> Thinking…</small></div>}
      </div>
      <form className="vs-chat-in" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
        <textarea ref={inputRef} rows={2} value={text} placeholder="Ask a question about your files…" aria-label="Ask the assistant"
          onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(text); } }} />
        <div className="vs-chat-bar">
          {ai === "available"
            ? <label title="Use Chrome's built-in model, which runs on this device"><input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} /> On-device AI</label>
            : <small title="Answers are found in your files, on this device">Local · private</small>}
          <button className="vs-send" aria-label="Send" disabled={!text.trim() || busy}><Svg html={I.send} /></button>
        </div>
      </form>
    </aside>
  );
}
