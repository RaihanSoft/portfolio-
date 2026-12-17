import { useEffect, useLayoutEffect, useRef, useState } from "react";
import SITE from "../content";
import { APPS, experience, host, links, notes, projects, short, user } from "./meta";
import { WALLS } from "../lib/icons";
import { esc, htmlToText, store } from "../lib/util";
import { useOS } from "../os/OS";
import { useWin } from "../os/Window";

const appIds = Object.keys(APPS).filter((k) => k !== "about");
const prompt = `<span class="pr">${user}@${esc(host)}</span> <span class="pr2">~ %</span>`;

export default function Terminal({ arg, nonce }) {
  const os = useOS();
  const win = useWin();
  const [lines, setLines] = useState(() => [
    { cls: "dim", text: `Last login: ${new Date().toDateString()} on ttys000` },
    { html: `Welcome to ${esc(short)}'s Mac. Type <span class="hl">help</span> to see what you can do.` },
  ]);
  const [value, setValue] = useState("");
  const hist = useRef(store.get("termHist", []));
  const hp = useRef(hist.current.length);
  const term = useRef(null);
  const input = useRef(null);
  const osRef = useRef(os);
  osRef.current = os;

  const about = notes[0] ? htmlToText(notes[0].html) : "";
  const skills = notes.find((n) => /skill/i.test(n.title));

  function run(line) {
    const out = [{ html: `${prompt} ${esc(line)}` }];
    const print = (text, cls) => out.push({ text, cls });
    const printHTML = (html) => out.push({ html });
    const o = osRef.current;
    const CMDS = {
      help: () => printHTML(
        [["whoami", "who I am"], ["about", "a few words about me"], ["experience", "where I've worked"], ["projects", "things I've made"], ["skills", "what I'm good at"],
          ["contact", "how to reach me"], ["resume", "open my resume"], ["open <app>", "open an app (" + appIds.join(", ") + ")"], ["ls / cat <file>", "look around"],
          ["theme dark|light", "switch appearance"], ["wallpaper", "next wallpaper"], ["clear", "clear the screen"], ["exit", "close Terminal"]]
          .map(([c, d]) => `  <span class="hl">${esc(c.padEnd(18))}</span><span class="dim">${esc(d)}</span>`).join("\n")),
      whoami: () => print(`${SITE.name} — ${SITE.title}, ${SITE.location}`),
      about: () => print(about),
      experience: () => experience.forEach((x) => {
        printHTML(`<span class="hl">${esc(x.role)}</span> @ ${esc(x.company)} <span class="dim">(${esc(x.period)})</span>`);
        x.bullets.forEach((b) => print("  • " + b));
      }),
      projects: () => projects.forEach((p, i) => printHTML(`<span class="dim">${String(i + 1).padStart(2, "0")}</span>  <span class="hl">${esc(p.title)}</span> <span class="dim">— ${esc(p.category)}, ${esc(p.year)}</span>\n    ${esc(p.summary)}`)),
      skills: () => print(skills ? htmlToText(skills.html) : "Skills: lots."),
      contact: () => {
        printHTML(`email     <a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a>`);
        links.forEach((l) => printHTML(`${esc(l.name.toLowerCase().padEnd(10))}<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.url)}</a>`));
      },
      resume: () => { print("Opening Resume…", "dim"); o.open("preview"); },
      open: (a) => {
        const id = (a[0] || "").toLowerCase();
        if (APPS[id] && !o.isInstalled(id)) print(`open: ${APPS[id].name} was deleted. Put it back from the Trash to use it.`, "err");
        else if (APPS[id]) { print(`Opening ${APPS[id].name}…`, "dim"); o.open(id); }
        else print(`open: no app named "${a[0] || ""}". Try: ${appIds.join(", ")}`, "err");
      },
      ls: () => printHTML(`<span class="pr2">Experience/</span>  <span class="pr2">Projects/</span>  About.txt  Skills.txt  Resume.pdf`),
      cat: (a) => {
        const f = (a[0] || "").toLowerCase();
        if (!f) print("usage: cat <file>", "err");
        else if (f.startsWith("about")) CMDS.about();
        else if (f.startsWith("skill")) CMDS.skills();
        else if (f.startsWith("resume")) print("Resume.pdf is a binary file. Try: resume", "err");
        else if (f.startsWith("experience") || f.startsWith("projects")) print(`cat: ${a[0]}: Is a directory`, "err");
        else print(`cat: ${a[0]}: No such file or directory`, "err");
      },
      cd: () => print("This computer only has one room. Try: ls"),
      pwd: () => print(`/Users/${user}`),
      date: () => print(new Date().toString()),
      echo: (a) => print(a.join(" ")),
      uname: () => print("PortfolioOS 1.0 (web)"),
      neofetch: () => printHTML(`<span class="pr">   ___  </span>  <span class="hl">${user}@${esc(host)}</span>\n<span class="pr">  / _ \\ </span>  ------------\n<span class="pr"> | (_) |</span>  <span class="hl">OS</span>: PortfolioOS 1.0\n<span class="pr">  \\___/ </span>  <span class="hl">Owner</span>: ${esc(SITE.name)}\n          <span class="hl">Role</span>: ${esc(SITE.title)}\n          <span class="hl">Location</span>: ${esc(SITE.location)}\n          <span class="hl">Uptime</span>: ${Math.round(performance.now() / 60000)} min\n          <span class="hl">Theme</span>: ${o.isDark ? "Dark" : "Light"}`),
      theme: (a) => {
        const t = (a[0] || "").toLowerCase();
        if (["dark", "light", "auto"].includes(t)) { o.setTheme(t); print(`Appearance set to ${t}.`); }
        else print("usage: theme dark|light|auto", "err");
      },
      wallpaper: () => { o.nextWall(); print(`Wallpaper: ${WALLS[(o.wall + 1) % WALLS.length].name}`); },
      history: () => hist.current.forEach((c, i) => print(`${String(i + 1).padStart(4)}  ${c}`)),
      sudo: () => print(`${user} is not in the sudoers file. This incident will be reported. 😉`, "err"),
      rm: () => print("Nice try. Nothing here is deletable.", "err"),
      hello: () => print(`Hello to you too! Type "contact" to say hi properly.`),
      exit: () => win.close(),
    };
    Object.assign(CMDS, { cls: null, hi: CMDS.hello, exp: CMDS.experience, work: CMDS.projects, cv: CMDS.resume, email: CMDS.contact });

    const [cmd, ...args] = line.trim().split(/\s+/);
    if (cmd) {
      hist.current = [...hist.current, line].slice(-50);
      store.set("termHist", hist.current);
      hp.current = hist.current.length;
      const name = cmd.toLowerCase();
      if (name === "clear" || name === "cls") { setLines([]); return; }
      const fn = CMDS[name];
      if (fn) fn(args);
      else print(`zsh: command not found: ${cmd}`, "err");
    }
    setLines((l) => [...l, ...out]);
  }

  // Commands sent from elsewhere (e.g. Help ▸ Terminal Commands).
  useEffect(() => {
    if (typeof arg === "string" && arg) run(arg);
    input.current?.focus();
  }, [nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => { if (term.current) term.current.scrollTop = term.current.scrollHeight; }, [lines]);

  const onKeyDown = (e) => {
    if (e.key === "Enter") { run(value); setValue(""); }
    else if (e.key === "ArrowUp") { if (hp.current > 0) setValue(hist.current[--hp.current]); e.preventDefault(); }
    else if (e.key === "ArrowDown") { hp.current = Math.min(hist.current.length, hp.current + 1); setValue(hist.current[hp.current] || ""); e.preventDefault(); }
    else if (e.key === "Tab") {
      e.preventDefault();
      const parts = value.split(" ");
      const pool = parts.length > 1 && parts[0] === "open" ? appIds
        : ["help", "whoami", "about", "experience", "projects", "skills", "contact", "resume", "open", "ls", "cat", "pwd", "date", "echo", "neofetch", "theme", "wallpaper", "history", "clear", "exit"];
      const m = pool.filter((c) => c.startsWith(parts[parts.length - 1]));
      if (m.length === 1) { parts[parts.length - 1] = m[0]; setValue(parts.join(" ") + " "); }
      else if (m.length > 1) setLines((l) => [...l, { text: m.join("  "), cls: "dim" }]);
    } else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); setLines([]); }
  };

  return (
    <div className="term selectable" ref={term} onClick={() => { if (!getSelection().toString()) input.current?.focus(); }}>
      <div className="out">
        {lines.map((l, i) => l.html !== undefined
          ? <div key={i} className="ln" dangerouslySetInnerHTML={{ __html: l.html }} />
          : <div key={i} className={"ln" + (l.cls ? " " + l.cls : "")}>{l.text}</div>)}
      </div>
      <div className="term-in">
        <span dangerouslySetInnerHTML={{ __html: prompt }} />
        <input ref={input} value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={onKeyDown}
          spellCheck="false" autoComplete="off" autoCapitalize="off" aria-label="Terminal input" />
      </div>
    </div>
  );
}
