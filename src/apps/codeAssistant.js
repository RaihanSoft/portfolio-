/**
 * The Code app's chat assistant. It runs entirely in the browser: it answers from the files open
 * in the workspace (the portfolio's own data plus anything the visitor wrote), and never sends
 * them anywhere. If Chrome's built-in on-device model (the Prompt API) is ready, it can phrase
 * the answer from the same local context instead.
 *
 * answer(question, ctx) -> { blocks: [{ t: "p" | "ul" | "code", text | items }], refs: [{ path, line }], actions: [{ label, cmd, arg }] }
 * ctx = { files: { path: text }, active, changed: [path], site, experience, projects, links, shortcuts: [[keys, label]] }
 */

const STOP = new Set("a an and are as at be but by can could did do does for from had has have how i in is it its me my of on or our so that the their them then there these this to was we were what when where which who why will with would you your about tell show give list please any some all much many ki ke kon koto ami amar tumi apni ache".split(" "));
const words = (s) => String(s).toLowerCase().match(/[a-z0-9#+.]+/g)?.map((w) => w.replace(/^\.+|\.+$/g, "")).filter((w) => w && !STOP.has(w)) || [];
const has = (q, re) => re.test(q);

/** Lines of every file, for keyword search with file:line references. */
function lineIndex(files) {
  const rows = [];
  for (const [path, text] of Object.entries(files)) {
    String(text).split("\n").forEach((l, i) => { if (l.trim()) rows.push({ path, line: i + 1, text: l.trim(), toks: words(l + " " + path.replace(/[/.]/g, " ")) }); });
  }
  return rows;
}

function search(files, q, k = 6) {
  const rows = lineIndex(files);
  const terms = [...new Set(words(q))];
  if (!terms.length) return [];
  const df = Object.fromEntries(terms.map((t) => [t, rows.filter((r) => r.toks.some((x) => x.startsWith(t))).length]));
  const N = rows.length || 1;
  const scored = rows.map((r) => {
    let s = 0;
    for (const t of terms) {
      const tf = r.toks.filter((x) => x === t || (t.length > 3 && x.startsWith(t))).length;
      if (tf) s += (1 + Math.log(tf)) * Math.log(1 + N / (1 + df[t]));
    }
    return { ...r, s: s / Math.sqrt(1 + r.toks.length / 12) };
  }).filter((r) => r.s > 0).sort((a, b) => b.s - a.s);
  const out = [];
  for (const r of scored) {
    if (out.some((o) => o.path === r.path && Math.abs(o.line - r.line) < 3)) continue;
    out.push(r);
    if (out.length >= k) break;
  }
  return out;
}

const lineOf = (files, path, needle) => {
  const lines = String(files[path] || "").split("\n");
  const i = lines.findIndex((l) => l.toLowerCase().includes(String(needle).toLowerCase()));
  return i >= 0 ? i + 1 : 1;
};
const bullets = (md) => String(md || "").split("\n").filter((l) => /^\s*[-*]\s+/.test(l)).map((l) => l.replace(/^\s*[-*]\s+/, "").trim());

function describeFile(path, text) {
  const ext = (path.split(".").pop() || "").toLowerCase();
  const lines = String(text).split("\n");
  const blocks = [{ t: "p", text: `**${path}** — ${lines.length} lines, ${String(text).split(/\s+/).filter(Boolean).length} words.` }];
  if (ext === "md") {
    const heads = lines.filter((l) => /^#{1,6}\s/.test(l)).map((l) => l.replace(/^#+\s*/, ""));
    if (heads.length) blocks.push({ t: "p", text: "Sections:" }, { t: "ul", items: heads.slice(0, 12) });
    const first = lines.find((l) => l.trim() && !/^#|^>/.test(l));
    if (first) blocks.push({ t: "p", text: "It starts: “" + first.trim().slice(0, 200) + "”" });
  } else if (ext === "json") {
    try {
      const j = JSON.parse(text);
      if (Array.isArray(j)) blocks.push({ t: "p", text: `A JSON array of ${j.length} item${j.length === 1 ? "" : "s"}${j[0] && typeof j[0] === "object" ? ", each with: " + Object.keys(j[0]).map((k) => "`" + k + "`").join(", ") : ""}.` });
      else if (j && typeof j === "object") blocks.push({ t: "p", text: "A JSON object with the keys " + Object.keys(j).map((k) => "`" + k + "`").join(", ") + "." });
    } catch (e) { blocks.push({ t: "p", text: "⚠️ This JSON doesn't parse: " + e.message }); }
  } else if (/^(ts|js|jsx|tsx)$/.test(ext)) {
    const exp = lines.filter((l) => /^\s*export\s/.test(l)).map((l) => l.trim().replace(/\s*[{=(].*$/, ""));
    const fns = lines.map((l) => l.match(/function\s+([A-Za-z_$][\w$]*)/)?.[1]).filter(Boolean);
    if (exp.length) blocks.push({ t: "p", text: "Exports:" }, { t: "ul", items: exp.map((e) => "`" + e + "`") });
    if (fns.length) blocks.push({ t: "p", text: "Functions: " + fns.map((f) => "`" + f + "()`").join(", ") });
  }
  const todos = lines.map((l, i) => [l, i + 1]).filter(([l]) => /\b(TODO|FIXME|HACK)\b/.test(l));
  if (todos.length) blocks.push({ t: "p", text: `${todos.length} TODO/FIXME note${todos.length > 1 ? "s" : ""}:` }, { t: "ul", items: todos.slice(0, 6).map(([l, n]) => `line ${n}: ${l.trim()}`) });
  return blocks;
}

export function answer(question, ctx) {
  const q = String(question).toLowerCase().trim();
  const { files, active, site = {}, experience = [], projects = [], links = [] } = ctx;
  const refs = [];
  const ref = (path, needle) => { if (files[path] !== undefined) refs.push({ path, line: needle ? lineOf(files, path, needle) : 1 }); };
  const say = (blocks, actions = []) => ({ blocks, refs, actions });

  if (!q) return say([{ t: "p", text: "Ask me anything about this workspace." }]);

  if (has(q, /^(hi|hello|hey|yo|salam|assalam|hola)\b/) || has(q, /what can you do|help me|how do you work|who are you/)) {
    return say([
      { t: "p", text: `Hi! I'm the workspace assistant. I read the files in this editor — ${Object.keys(files).length} of them, including anything you create — and answer from them. Nothing leaves your browser.` },
      { t: "p", text: "Try asking:" },
      { t: "ul", items: ["What are my skills?", "Summarize my experience", "Which projects use React?", "How can someone contact me?", "Explain the current file", "What did I change?", "Show keyboard shortcuts"] },
    ]);
  }

  if (has(q, /shortcut|keybinding|hotkey|keyboard/)) {
    return say([{ t: "p", text: "Keyboard shortcuts that work in this editor:" }, { t: "ul", items: (ctx.shortcuts || []).map(([k, l]) => `\`${k}\` — ${l}`) }], [{ label: "Open Command Palette", cmd: "palette" }]);
  }

  if (has(q, /\btheme|colou?r scheme|dark mode|light mode/)) {
    return say([{ t: "p", text: "Pick a color theme with `Ctrl+K Ctrl+T`. More themes (Dracula, One Dark Pro, Monokai, Solarized Light) are in the Extensions view (`Ctrl+Shift+X`) — install one and it applies straight away." }],
      [{ label: "Choose Color Theme", cmd: "themes" }, { label: "Browse Themes", cmd: "extensions" }]);
  }

  if (has(q, /terminal|console|command line/)) {
    return say([{ t: "p", text: "Press `Ctrl+J` (or Ctrl+Backquote) to open or close the terminal panel. Type `help` there to see its commands." }], [{ label: "Open Terminal", cmd: "terminal" }]);
  }

  const fileHit = Object.keys(files).find((p) => q.includes(p.toLowerCase()) || q.includes(p.split("/").pop().toLowerCase()));
  if (has(q, /(this|current|open|active) (file|tab|document)|explain (it|this)|summari[sz]e (it|this)|what does this/) || (fileHit && has(q, /explain|summari|describe|what.*(in|inside)|about/))) {
    const path = fileHit || active;
    if (!path || files[path] === undefined) return say([{ t: "p", text: "There's no file open. Open one from the Explorer (`Ctrl+Shift+E`) or with `Ctrl+P`." }]);
    ref(path);
    return say(describeFile(path, files[path]), [{ label: "Open " + path.split("/").pop(), cmd: "open", arg: path }]);
  }

  if (has(q, /chang|modif|unsaved|git status|diff|commit/)) {
    const ch = ctx.changed || [];
    ch.forEach((p) => ref(p));
    return say(ch.length
      ? [{ t: "p", text: `${ch.length} file${ch.length > 1 ? "s have" : " has"} changes (Source Control, \`Ctrl+Shift+G\`):` }, { t: "ul", items: ch.map((p) => "`" + p + "`") }]
      : [{ t: "p", text: "No changes yet. Edit a file or create one and it shows up in Source Control." }]);
  }

  if (has(q, /\b(files?|folders?|structure|tree|workspace)\b/) && has(q, /list|what|which|show|how many|structure|tree/)) {
    const paths = Object.keys(files).sort();
    return say([{ t: "p", text: `This workspace has ${paths.length} files:` }, { t: "ul", items: paths.map((p) => "`" + p + "`") }]);
  }

  if (has(q, /contact|email|e-mail|reach|hire|get in touch|phone|linkedin|github|social/)) {
    ref("profile/contact.ts", "email");
    const items = [site.email && `Email: ${site.email}`, ...links.map((l) => `${l.name}: ${l.url}`)].filter(Boolean);
    return say([{ t: "p", text: `You can reach ${site.name || "me"}${site.location ? ` (${site.location})` : ""} here:` }, { t: "ul", items }, site.status ? { t: "p", text: `Status: ${site.status}` } : null].filter(Boolean));
  }

  if (has(q, /where.*(based|live|from|located)|location|city|country/)) {
    ref("README.md", site.location || "");
    return say([{ t: "p", text: `${site.name || "I"} ${site.location ? "is based in **" + site.location + "**." : "hasn't set a location yet."}` }]);
  }

  const skillsPath = Object.keys(files).find((p) => /skill/i.test(p));
  if (has(q, /skill|stack|tech|tools?|good at|languages?|framework|expertise/) && !has(q, /project/)) {
    const list = bullets(files[skillsPath]);
    if (skillsPath) ref(skillsPath);
    return say(list.length ? [{ t: "p", text: "From your skills file:" }, { t: "ul", items: list.slice(0, 20) }] : [{ t: "p", text: skillsPath ? "Your skills file has no bullet points yet." : "I couldn't find a skills file in this workspace." }]);
  }

  if (has(q, /experience|work(ed)?\b|job|career|company|companies|employ|role|position|cv|resume/)) {
    ref("data/experience.json", experience[0]?.role || "");
    if (!experience.length) return say([{ t: "p", text: "There's no experience in data/experience.json yet." }]);
    if (has(q, /current|latest|recent|now|last/)) {
      const x = experience[0];
      return say([{ t: "p", text: `Most recent: **${x.role}** at **${x.company}** (${x.period}).` }, { t: "ul", items: x.bullets || [] }]);
    }
    if (has(q, /how many|count|number/)) return say([{ t: "p", text: `${experience.length} roles are listed in data/experience.json.` }]);
    return say([{ t: "p", text: `${experience.length} role${experience.length > 1 ? "s" : ""}, newest first:` }, { t: "ul", items: experience.map((x) => `**${x.role}** · ${x.company} (${x.period})${x.bullets?.[0] ? " — " + x.bullets[0] : ""}`) }]);
  }

  if (has(q, /project|portfolio|built|made|case stud|work samples?/)) {
    ref("data/projects.json", projects[0]?.title || "");
    const terms = words(q).filter((w) => !/^(projects?|portfolio|built|made|use|uses|using|case|studies|study|work|samples?|show)$/.test(w));
    const hits = terms.length ? projects.filter((p) => terms.some((t) => `${p.title} ${p.category} ${p.summary} ${p.year}`.toLowerCase().includes(t))) : projects;
    if (has(q, /how many|count|number/)) return say([{ t: "p", text: `${projects.length} projects are listed in data/projects.json.` }]);
    if (!hits.length) return say([{ t: "p", text: `None of the ${projects.length} projects mention ${terms.map((t) => "“" + t + "”").join(" or ")}.` }, { t: "ul", items: projects.map((p) => `${p.title} — ${p.category}`) }]);
    return say([{ t: "p", text: terms.length ? `${hits.length} project${hits.length > 1 ? "s" : ""} match:` : `${projects.length} projects:` }, { t: "ul", items: hits.map((p) => `**${p.title}** (${p.category}, ${p.year}) — ${p.summary}`) }]);
  }

  if (has(q, /about (me|him|her|them)|who (am i|is)|bio|introduc|summary of me|myself|profile/)) {
    const about = Object.keys(files).find((p) => /about/i.test(p));
    if (about) ref(about);
    const paras = String(files[about] || "").split("\n").filter((l) => l.trim() && !/^#/.test(l)).slice(0, 4);
    return say([{ t: "p", text: `${site.name || "You"} — ${site.title || ""}${site.location ? ", " + site.location : ""}.` }, ...paras.map((p) => ({ t: "p", text: p.replace(/^[-*]\s+/, "") }))]);
  }

  if (has(q, /todo|fixme/)) {
    const hits = lineIndex(files).filter((r) => /\b(TODO|FIXME)\b/.test(r.text));
    hits.slice(0, 10).forEach((h) => refs.push({ path: h.path, line: h.line }));
    return say(hits.length ? [{ t: "p", text: `${hits.length} TODO/FIXME notes:` }, { t: "ul", items: hits.slice(0, 10).map((h) => `\`${h.path}:${h.line}\` ${h.text}`) }] : [{ t: "p", text: "No TODO or FIXME notes in the workspace." }]);
  }

  // Anything else: search every line of every file.
  const hits = search(files, q);
  if (!hits.length) {
    return say([{ t: "p", text: `I couldn't find anything about “${question.trim()}” in this workspace.` }, { t: "p", text: "Try asking about skills, experience, projects, contact details, or a file by name." }]);
  }
  hits.forEach((h) => refs.push({ path: h.path, line: h.line }));
  return say([{ t: "p", text: "Here's what I found in your files:" }, { t: "ul", items: hits.map((h) => `\`${h.path}:${h.line}\` ${h.text.slice(0, 160)}`) }]);
}

/** The text the on-device model gets: the best-matching lines plus small files in full. */
export function contextFor(question, files, max = 6000) {
  let out = "";
  for (const h of search(files, question, 12)) out += `${h.path}:${h.line}: ${h.text}\n`;
  for (const [p, t] of Object.entries(files)) {
    const chunk = `\n--- ${p} ---\n${String(t).slice(0, 1500)}\n`;
    if (out.length + chunk.length > max) break;
    out += chunk;
  }
  return out;
}

/** Chrome's built-in model (Prompt API). Returns "available" only if it can answer now without downloading. */
export async function onDeviceStatus() {
  try {
    const LM = globalThis.LanguageModel;
    if (!LM?.availability) return "unavailable";
    return await LM.availability();
  } catch { return "unavailable"; }
}

export async function askOnDevice(question, context) {
  const session = await globalThis.LanguageModel.create({
    initialPrompts: [{ role: "system", content: "You are a helpful assistant inside a code editor. Answer using only the workspace files given. Be brief and concrete. If the files don't contain the answer, say so." }],
  });
  try { return await session.prompt(`Workspace files:\n${context}\n\nQuestion: ${question}`); } finally { session.destroy?.(); }
}
