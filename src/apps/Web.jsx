import { useState } from "react";
import SITE from "../content";
import { experience, notes, projects, short } from "./meta";
import { SVG, Svg, iconHTML } from "../lib/icons";
import { htmlToText, store } from "../lib/util";
import { useOS } from "../os/OS";
import { useBack, useWin } from "../os/Window";

const openTab = (url) => window.open(url, "_blank", "noopener");

/** Shown by apps that need the internet when Wi-Fi is switched off in Settings. */
export function Offline() {
  const os = useOS();
  return (
    <div className="offline">
      <div className="off-ic"><Svg html={SVG.wifi} /></div>
      <h3>You're not connected to the internet</h3>
      <p>Wi-Fi is turned off. Turn it on to use this app.</p>
      <button className="btn" onClick={() => os.setPref("wifi", true)}>Turn Wi-Fi On</button>
    </div>
  );
}

/* =================================================================== Search */
const ENGINES = {
  google: ["Google", "https://www.google.com/search?q="],
  duckduckgo: ["DuckDuckGo", "https://duckduckgo.com/?q="],
  bing: ["Bing", "https://www.bing.com/search?q="],
};

function siteResults(q) {
  const s = q.toLowerCase();
  return [
    ...notes.map((n, i) => ({ title: n.title.replace(/^\W+\s*/u, ""), text: htmlToText(n.html), where: "Notes", open: ["notes", i] })),
    ...projects.map((p, i) => ({ title: p.title, text: `${p.category} · ${p.year} — ${p.summary}`, where: "Projects", open: ["photos", i] })),
    ...experience.map((x, i) => ({ title: `${x.role} · ${x.company}`, text: `${x.period} — ${x.bullets.join(" ")}`, where: "Experience", open: ["finder", "exp:" + i] })),
  ].filter((r) => `${r.title} ${r.text}`.toLowerCase().includes(s)).slice(0, 6);
}

export function Search() {
  const os = useOS();
  const win = useWin();
  const [q, setQ] = useState("");
  const [done, setDone] = useState(null); // the last query searched
  const [engine, setEngineState] = useState(() => store.get("engine", SITE.searchEngine || "google"));
  const setEngine = (e) => { setEngineState(e); store.set("engine", e); };
  useBack(done ? "Search" : "Home", () => { if (done) { setDone(null); return true; } return false; });

  if (!os.prefs.wifi) return <Offline />;

  const run = (term) => {
    const t = (term ?? q).trim();
    if (!t) return;
    setQ(t);
    setDone(t);
    win.setTitle(`${t} — Search`);
    openTab(ENGINES[engine][1] + encodeURIComponent(t));
  };
  const lucky = () => { const p = projects[Math.floor(Math.random() * projects.length)]; if (p) os.open("photos", projects.indexOf(p)); };
  const chips = [`${short} portfolio`, `${SITE.title} trends 2026`, "best design inspiration", "latest tech news"];
  const box = (
    <form className="sx-box" onSubmit={(e) => { e.preventDefault(); run(); }}>
      <Svg html={SVG.search} />
      <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${ENGINES[engine][0]} or type a question`} aria-label="Search the web" />
      {q && <button type="button" className="sx-clear" aria-label="Clear" onClick={() => setQ("")}>×</button>}
      <button className="sx-go" aria-label="Search">→</button>
    </form>
  );

  if (!done) {
    return (
      <div className="main sx">
        <div className="sx-home">
          <div className="sx-mark"><span dangerouslySetInnerHTML={{ __html: iconHTML("search") }} /> Search</div>
          {box}
          <div className="sx-engines">
            {Object.entries(ENGINES).map(([k, [n]]) => <button key={k} className={"chip" + (k === engine ? " on" : "")} onClick={() => setEngine(k)}>{n}</button>)}
          </div>
          <div className="sx-chips">{chips.map((c) => <button key={c} onClick={() => run(c)}>{c}</button>)}</div>
          <div className="sx-actions"><button className="btn ghost" onClick={() => run()}>Search the web</button><button className="btn ghost" onClick={lucky}>Show me a project</button></div>
          <p className="sx-note">Results open in a new tab on {ENGINES[engine][0]}.</p>
        </div>
      </div>
    );
  }

  const local = siteResults(done);
  return (
    <div className="main sx">
      <div className="sx-top">
        <button className="sx-mini" onClick={() => { setDone(null); win.setTitle("Search"); }} dangerouslySetInnerHTML={{ __html: iconHTML("search") }} />
        {box}
      </div>
      <div className="scroll">
        <div className="sx-results">
          <div className="sx-web">
            <div>
              <b>Web results for “{done}” opened in a new tab</b>
              <small>{ENGINES[engine][0]} · if your browser blocked the pop-up, use the button.</small>
            </div>
            <button className="btn" onClick={() => openTab(ENGINES[engine][1] + encodeURIComponent(done))}>Open results <Svg html={SVG.ext} /></button>
          </div>
          <h4 className="set-h">On this portfolio</h4>
          {local.length ? local.map((r, i) => (
            <button key={i} className="sx-hit" onClick={() => os.open(...r.open)}>
              <small>{r.where}</small><b>{r.title}</b><span>{r.text.slice(0, 160)}{r.text.length > 160 ? "…" : ""}</span>
            </button>
          )) : <p className="vs-muted" style={{ padding: "4px 2px" }}>Nothing on this portfolio matches “{done}”.</p>}
        </div>
      </div>
    </div>
  );
}

/* =================================================================== Videos */
/** Pulls a YouTube video id out of a link (watch, youtu.be, shorts, embed) or a bare id. */
export function videoId(input) {
  const s = input.trim();
  const m = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (m) return m[1];
  return /^[\w-]{11}$/.test(s) && /[\d_-]/.test(s) && /[A-Z]/.test(s) && /[a-z]/.test(s) ? s : null;
}

export function Videos() {
  const os = useOS();
  const [q, setQ] = useState("");
  const [playing, setPlaying] = useState(null); // { id, title }
  const [sent, setSent] = useState(null);
  const featured = (SITE.videos || []).filter((v) => v && v.id);
  useBack(playing ? "Videos" : "Home", () => { if (playing) { setPlaying(null); return true; } return false; });

  if (!os.prefs.wifi) return <Offline />;

  const submit = (term) => {
    const t = (term ?? q).trim();
    if (!t) return;
    const id = videoId(t);
    if (id) { setPlaying({ id, title: "Video" }); setQ(""); return; }
    setSent(t);
    openTab("https://www.youtube.com/results?search_query=" + encodeURIComponent(t));
  };
  const topics = ["Music", "Coding tutorials", "Design", "Tech news", "Podcasts", "Travel"];

  return (
    <div className="main vd">
      <div className="vd-top">
        <button className="vd-brand" onClick={() => setPlaying(null)}><span dangerouslySetInnerHTML={{ __html: iconHTML("videos") }} />Videos</button>
        <form className="sx-box vd-box" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <Svg html={SVG.search} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search YouTube, or paste a YouTube link to watch here" aria-label="Search videos" />
          <button className="sx-go" aria-label="Search">→</button>
        </form>
      </div>
      <div className="scroll">
        {playing ? (
          <div className="vd-player">
            <div className="vd-frame">
              <iframe src={`https://www.youtube-nocookie.com/embed/${playing.id}?autoplay=1&rel=0`} title={playing.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
            </div>
            <div className="vd-meta">
              <b>{playing.title}</b>
              <a className="btn ghost" href={`https://www.youtube.com/watch?v=${playing.id}`} target="_blank" rel="noopener noreferrer">Watch on YouTube <Svg html={SVG.ext} /></a>
            </div>
          </div>
        ) : (
          <div className="vd-home">
            <div className="chips vd-topics">{topics.map((t) => <button key={t} className="chip" onClick={() => submit(t)}>{t}</button>)}</div>
            {sent && <div className="sx-web"><div><b>YouTube results for “{sent}” opened in a new tab</b><small>Paste any video link above to play it right here.</small></div><button className="btn" onClick={() => openTab("https://www.youtube.com/results?search_query=" + encodeURIComponent(sent))}>Open again <Svg html={SVG.ext} /></button></div>}
            {featured.length > 0 ? (
              <>
                <h4 className="set-h">Featured</h4>
                <div className="vd-grid">
                  {featured.map((v) => (
                    <button key={v.id} className="vd-card" onClick={() => setPlaying(v)}>
                      <span className="vd-thumb" style={{ backgroundImage: `url(https://i.ytimg.com/vi/${v.id}/hqdefault.jpg)` }}><i>▶</i></span>
                      <b>{v.title}</b>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="vd-empty">
                <span dangerouslySetInnerHTML={{ __html: iconHTML("videos") }} />
                <h3>Search anything</h3>
                <p>Type a search and press Enter — results open straight on YouTube.<br />Paste a YouTube link and it plays right here.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* =================================================================== Spotify */
export function Spotify() {
  const os = useOS();
  const embed = SITE.spotify || "";
  if (!os.prefs.wifi) return <Offline />;
  const web = embed.replace("/embed/", "/").replace(/\?.*$/, "");
  return (
    <div className="main sp">
      <div className="sp-head">
        <span dangerouslySetInnerHTML={{ __html: iconHTML("spotify") }} />
        <div><b>{short}'s Music</b><small>What I'm listening to</small></div>
        {web && <a className="btn sp-open" href={web} target="_blank" rel="noopener noreferrer">Open <Svg html={SVG.ext} /></a>}
      </div>
      {embed ? (
        <iframe className="sp-frame" src={embed} title="Spotify player" loading="lazy"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" />
      ) : <div className="empty">Add a Spotify embed link in content.js to show a playlist here.</div>}
    </div>
  );
}
