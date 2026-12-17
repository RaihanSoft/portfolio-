import { useEffect, useRef, useState } from "react";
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

/**
 * In-window YouTube search uses the YouTube Data API v3. Put the key in .env.local as
 * VITE_YOUTUBE_API_KEY (restrict it to your site's domains and to the YouTube Data API in
 * Google Cloud — it ships in the page). Without a key, searches open on youtube.com instead.
 */
const YT_KEY = import.meta.env.VITE_YOUTUBE_API_KEY || "";
const YT = "https://www.googleapis.com/youtube/v3/";
const decode = (s) => new DOMParser().parseFromString(s || "", "text/html").documentElement.textContent;
const ytCache = new Map();

async function ytFetch(path, params) {
  const url = YT + path + "?" + new URLSearchParams({ ...params, key: YT_KEY });
  const cacheKey = path + JSON.stringify(params);
  // Search costs 100 of the 10,000 daily quota units, so remember results for this visit.
  const saved = ytCache.get(cacheKey) || JSON.parse(sessionStorage.getItem("pos.yt." + cacheKey) || "null");
  if (saved) return saved;
  const r = await fetch(url);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const reason = j.error?.errors?.[0]?.reason || "";
    throw new Error(reason === "quotaExceeded" ? "The daily YouTube search limit has been reached. Try again tomorrow, or paste a link." : j.error?.message || "YouTube didn't answer.");
  }
  const items = (j.items || []).map((it) => ({
    id: typeof it.id === "string" ? it.id : it.id?.videoId,
    title: decode(it.snippet?.title),
    channel: decode(it.snippet?.channelTitle),
    date: it.snippet?.publishedAt,
    thumb: it.snippet?.thumbnails?.high?.url || it.snippet?.thumbnails?.medium?.url,
  })).filter((v) => v.id);
  ytCache.set(cacheKey, items);
  try { sessionStorage.setItem("pos.yt." + cacheKey, JSON.stringify(items)); } catch { /* full */ }
  return items;
}
const ytSearch = (q) => ytFetch("search", { part: "snippet", type: "video", videoEmbeddable: "true", safeSearch: "moderate", maxResults: "24", q });
const ytTrending = () => ytFetch("videos", { part: "snippet", chart: "mostPopular", maxResults: "12", regionCode: SITE.videoRegion || "US" });

const ago = (iso) => {
  if (!iso) return "";
  const d = (Date.now() - new Date(iso)) / 864e5;
  if (d < 1) return "today";
  if (d < 30) return Math.floor(d) + (Math.floor(d) === 1 ? " day ago" : " days ago");
  if (d < 365) return Math.floor(d / 30) + (Math.floor(d / 30) === 1 ? " month ago" : " months ago");
  return Math.floor(d / 365) + (Math.floor(d / 365) === 1 ? " year ago" : " years ago");
};

function VideoCard({ v, onPlay, small }) {
  return (
    <button className={"vd-card" + (small ? " small" : "")} onClick={() => onPlay(v)}>
      <span className="vd-thumb" style={{ backgroundImage: `url(${v.thumb || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`})` }}><i>▶</i></span>
      <span className="vd-info">
        <b>{v.title}</b>
        {v.channel && <small>{v.channel}{v.date ? " · " + ago(v.date) : ""}</small>}
      </span>
    </button>
  );
}

export function Videos() {
  const os = useOS();
  const win = useWin();
  const [q, setQ] = useState("");
  const [playing, setPlaying] = useState(null); // { id, title, channel }
  const [sent, setSent] = useState(null); // last search
  const [res, setRes] = useState({ state: "idle", items: [], error: "" });
  const [trend, setTrend] = useState([]);
  const scroller = useRef(null);
  const frame = useRef(null);
  // The player follows the system volume (menu bar Sound, Control Centre), like macOS.
  const syncVolume = () => {
    const w = frame.current?.contentWindow, v = Math.round((+os.prefs.volume || 0) * 100);
    if (!w) return;
    const cmd = (func, args = []) => w.postMessage(JSON.stringify({ event: "command", func, args }), "*");
    if (v <= 0) cmd("mute"); else { cmd("unMute"); cmd("setVolume", [v]); }
  };
  useEffect(() => {
    syncVolume();
    const t = setTimeout(syncVolume, 1200); // again once the player is ready
    return () => clearTimeout(t);
  }, [os.prefs.volume, playing?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const featured = (SITE.videos || []).filter((v) => v && v.id);
  useBack(playing ? "Videos" : sent ? "Videos" : "Home", () => {
    if (playing) { setPlaying(null); return true; }
    if (sent) { setSent(null); setRes({ state: "idle", items: [], error: "" }); return true; }
    return false;
  });

  useEffect(() => {
    if (!YT_KEY || !os.prefs.wifi) return;
    ytTrending().then(setTrend, () => setTrend([]));
  }, [os.prefs.wifi]);
  useEffect(() => { win.setTitle(playing ? playing.title + " — Videos" : sent ? sent + " — Videos" : "Videos"); }, [playing, sent]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!os.prefs.wifi) return <Offline />;

  const play = (v) => { setPlaying(v); scroller.current?.scrollTo(0, 0); };
  const submit = (term) => {
    const t = (term ?? q).trim();
    if (!t) return;
    const id = videoId(t);
    if (id) { play({ id, title: "Video" }); setQ(""); return; }
    setQ(t);
    setSent(t);
    setPlaying(null);
    if (!YT_KEY) { openTab("https://www.youtube.com/results?search_query=" + encodeURIComponent(t)); return; }
    setRes((r) => ({ ...r, state: "loading", error: "" }));
    ytSearch(t).then(
      (items) => setRes({ state: "done", items, error: "" }),
      (e) => setRes({ state: "error", items: [], error: e.message }),
    );
  };
  const home = () => { setPlaying(null); setSent(null); setQ(""); setRes({ state: "idle", items: [], error: "" }); };
  const topics = ["Music", "Coding tutorials", "Design", "Tech news", "Podcasts", "Travel"];
  const upNext = (res.items.length ? res.items : trend.length ? trend : featured).filter((v) => !playing || v.id !== playing.id);

  let body;
  if (playing) {
    body = (
      <div className={"vd-player" + (upNext.length ? " with-next" : "")}>
        <div className="vd-main">
          <div className="vd-frame">
            <iframe key={playing.id} ref={frame} onLoad={syncVolume} src={`https://www.youtube-nocookie.com/embed/${playing.id}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`} title={playing.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
          </div>
          <div className="vd-meta">
            <div><b>{playing.title}</b>{playing.channel && <small>{playing.channel}</small>}</div>
            <a className="btn ghost" href={`https://www.youtube.com/watch?v=${playing.id}`} target="_blank" rel="noopener noreferrer">Watch on YouTube <Svg html={SVG.ext} /></a>
          </div>
        </div>
        {upNext.length > 0 && (
          <aside className="vd-next">
            <h4 className="set-h">Up next</h4>
            {upNext.slice(0, 12).map((v) => <VideoCard key={v.id} v={v} onPlay={play} small />)}
          </aside>
        )}
      </div>
    );
  } else if (sent && YT_KEY) {
    body = (
      <div className="vd-home">
        <div className="chips vd-topics">{topics.map((t) => <button key={t} className={"chip" + (t === sent ? " on" : "")} onClick={() => submit(t)}>{t}</button>)}</div>
        {res.state === "loading" && <div className="vd-grid">{Array.from({ length: 8 }, (_, i) => <div key={i} className="vd-card skel"><span className="vd-thumb" /><span className="vd-info"><b /><small /></span></div>)}</div>}
        {res.state === "error" && (
          <div className="sx-web"><div><b>Couldn't search YouTube</b><small>{res.error}</small></div>
            <button className="btn" onClick={() => openTab("https://www.youtube.com/results?search_query=" + encodeURIComponent(sent))}>Search on YouTube <Svg html={SVG.ext} /></button></div>
        )}
        {res.state === "done" && (res.items.length
          ? <><h4 className="set-h">Results for “{sent}”</h4><div className="vd-grid">{res.items.map((v) => <VideoCard key={v.id} v={v} onPlay={play} />)}</div></>
          : <div className="vd-empty"><h3>No videos found</h3><p>Nothing on YouTube matches “{sent}”. Try other words.</p></div>)}
      </div>
    );
  } else {
    body = (
      <div className="vd-home">
        <div className="chips vd-topics">{topics.map((t) => <button key={t} className="chip" onClick={() => submit(t)}>{t}</button>)}</div>
        {sent && !YT_KEY && <div className="sx-web"><div><b>YouTube results for “{sent}” opened in a new tab</b><small>Paste any video link above to play it right here.</small></div><button className="btn" onClick={() => openTab("https://www.youtube.com/results?search_query=" + encodeURIComponent(sent))}>Open again <Svg html={SVG.ext} /></button></div>}
        {featured.length > 0 && <><h4 className="set-h">Featured</h4><div className="vd-grid">{featured.map((v) => <VideoCard key={v.id} v={v} onPlay={play} />)}</div></>}
        {trend.length > 0 && <><h4 className="set-h">Trending</h4><div className="vd-grid">{trend.map((v) => <VideoCard key={v.id} v={v} onPlay={play} />)}</div></>}
        {!featured.length && !trend.length && (
          <div className="vd-empty">
            <span dangerouslySetInnerHTML={{ __html: iconHTML("videos") }} />
            <h3>Search anything</h3>
            <p>{YT_KEY ? "Type a search and press Enter. Videos play right here." : <>Type a search and press Enter — results open straight on YouTube.<br />Paste a YouTube link and it plays right here.</>}</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="main vd">
      <div className="vd-top">
        <button className="vd-brand" onClick={home}><span dangerouslySetInnerHTML={{ __html: iconHTML("videos") }} />Videos</button>
        <form className="sx-box vd-box" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <Svg html={SVG.search} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={YT_KEY ? "Search videos, or paste a YouTube link" : "Search YouTube, or paste a YouTube link to watch here"} aria-label="Search videos" />
          {q && <button type="button" className="sx-clear" aria-label="Clear" onClick={() => setQ("")}>×</button>}
          <button className="sx-go" aria-label="Search">→</button>
        </form>
      </div>
      <div className="scroll" ref={scroller}>{body}</div>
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
