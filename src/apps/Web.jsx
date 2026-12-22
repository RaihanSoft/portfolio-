import { useEffect, useRef, useState } from "react";
import SITE from "../content";
import { experience, notes, projects, short } from "./meta";
import { SVG, Svg, iconHTML } from "../lib/icons";
import { htmlToText, store } from "../lib/util";
import { media } from "../lib/media";
import { playPop, useOS } from "../os/OS";
import { useBack, useWin } from "../os/Window";
import "./web.css";

const openTab = (url) => window.open(url, "_blank", "noopener");
const isTyping = (t) => t && (t.closest?.("input, textarea, select, [contenteditable=true]"));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mmss = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const fmtCount = (n) => (n == null ? "" : Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(+n));

const I = {
  play: '<svg viewBox="0 0 20 20"><path d="M6 4l10 6-10 6z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 20 20"><path d="M5.5 4h3v12h-3zM11.5 4h3v12h-3z" fill="currentColor"/></svg>',
  next: '<svg viewBox="0 0 20 20"><path d="M4 4l8 6-8 6zM13 4h2.5v12H13z" fill="currentColor"/></svg>',
  prev: '<svg viewBox="0 0 20 20"><path d="M16 4l-8 6 8 6zM4.5 4H7v12H4.5z" fill="currentColor"/></svg>',
  full: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 7.5V3h4.5M12.5 3H17v4.5M17 12.5V17h-4.5M7.5 17H3v-4.5"/></svg>',
  exitFull: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M7.5 3v4.5H3M17 7.5h-4.5V3M12.5 17v-4.5H17M3 12.5h4.5V17"/></svg>',
  like: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M6.5 8.5v8h-3v-8zM6.5 8.5l3.2-5.3c.9-.2 1.9.5 1.8 1.6l-.4 2.7h4.4c1 0 1.7.9 1.5 1.8l-1.3 5.6c-.2.9-1 1.6-1.9 1.6H6.5"/></svg>',
  likeOn: '<svg viewBox="0 0 20 20"><path d="M6.5 8.5v8h-3v-8zM6.5 8.5l3.2-5.3c.9-.2 1.9.5 1.8 1.6l-.4 2.7h4.4c1 0 1.7.9 1.5 1.8l-1.3 5.6c-.2.9-1 1.6-1.9 1.6H6.5" fill="currentColor"/></svg>',
  heart: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M10 16.5s-6.5-3.9-6.5-8.6A3.6 3.6 0 0 1 10 5.6a3.6 3.6 0 0 1 6.5 2.3c0 4.7-6.5 8.6-6.5 8.6z"/></svg>',
  heartOn: '<svg viewBox="0 0 20 20"><path d="M10 16.5s-6.5-3.9-6.5-8.6A3.6 3.6 0 0 1 10 5.6a3.6 3.6 0 0 1 6.5 2.3c0 4.7-6.5 8.6-6.5 8.6z" fill="currentColor"/></svg>',
  plus: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10" cy="10" r="7.5"/><path d="M10 6.5v7M6.5 10h7"/></svg>',
  home: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3.5 9L10 3.5 16.5 9v7.5h-4.2v-4.6H7.7v4.6H3.5z"/></svg>',
  lib: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 3.5v13M8 3.5v13M12 4l4 12.3"/></svg>',
  trash: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 6h12M8 6V4h4v2M5.5 6l.8 10.5h7.4L14.5 6"/></svg>',
  vol: (v) => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 8h3l4-3.5v11L6 12H3z" fill="currentColor"/>${v <= 0 ? '<path d="M13 8l4 4M17 8l-4 4"/>' : (v > 0.05 ? '<path d="M13 7.5a3.5 3.5 0 0 1 0 5"/>' : "") + (v > 0.5 ? '<path d="M15.2 5.2a6.6 6.6 0 0 1 0 9.6"/>' : "")}</svg>`,
};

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

/** Wraps the words of `query` found in `text` in <mark> (as React nodes, never HTML). */
function Hl({ text, query }) {
  const words = String(query || "").trim().split(/\s+/).filter((w) => w.length > 1).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return text;
  const re = new RegExp(`(${words.join("|")})`, "gi");
  return String(text).split(re).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p));
}

/* =================================================================== Search */
const ENGINES = {
  google: ["Google", "https://www.google.com/search?q="],
  duckduckgo: ["DuckDuckGo", "https://duckduckgo.com/?q="],
  bing: ["Bing", "https://www.bing.com/search?q="],
};
const WIKI = "https://en.wikipedia.org/w/api.php?";
const wikiCache = new Map();
async function wiki(params) {
  const url = WIKI + new URLSearchParams({ ...params, format: "json", origin: "*" });
  if (wikiCache.has(url)) return wikiCache.get(url);
  const r = await fetch(url);
  if (!r.ok) throw new Error("The search service didn't answer. Try again.");
  const j = await r.json();
  wikiCache.set(url, j);
  return j;
}
/** Web results shown inside the app (Wikipedia's open search API: no key, no redirect). */
async function webSearch(q) {
  const j = await wiki({ action: "query", generator: "search", gsrsearch: q, gsrlimit: "10", prop: "extracts|pageimages|description", exintro: "1", explaintext: "1", exsentences: "2", exlimit: "10", piprop: "thumbnail", pithumbsize: "160", pilimit: "10" });
  const pages = Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index);
  return pages.map((p) => ({ title: p.title, desc: p.description || "", text: p.extract || "", thumb: p.thumbnail?.source || "" }));
}
async function wikiArticle(title) {
  const j = await wiki({ action: "query", prop: "extracts|pageimages|description", explaintext: "1", exsectionformat: "wiki", titles: title, redirects: "1", piprop: "thumbnail", pithumbsize: "480" });
  const p = Object.values(j.query?.pages || {})[0];
  if (!p || p.missing !== undefined) throw new Error("That page couldn't be found.");
  // Split the plain text into sections at "== Heading ==" lines.
  const blocks = [];
  for (const line of (p.extract || "").split("\n")) {
    const h = line.match(/^(={2,})\s*(.+?)\s*\1$/);
    if (h) blocks.push({ h: h[2], level: h[1].length });
    else if (line.trim()) blocks.push({ p: line.trim() });
  }
  // Drop headings with nothing under them (e.g. "References").
  const clean = blocks.filter((b, i) => !b.h || (blocks[i + 1] && !blocks[i + 1].h) || (blocks[i + 1]?.h && blocks[i + 1].level > b.level));
  return { title: p.title, desc: p.description || "", thumb: p.thumbnail?.source || "", blocks: clean };
}

function siteResults(q) {
  const s = q.toLowerCase();
  return [
    ...notes.map((n, i) => ({ title: n.title.replace(/^\W+\s*/u, ""), text: htmlToText(n.html), where: "Notes", open: ["notes", i] })),
    ...projects.map((p, i) => ({ title: p.title, text: `${p.category} · ${p.year} — ${p.summary}`, where: "Projects", open: ["photos", i] })),
    ...experience.map((x, i) => ({ title: `${x.role} · ${x.company}`, text: `${x.period} — ${x.bullets.join(" ")}`, where: "Experience", open: ["finder", "exp:" + i] })),
  ].filter((r) => s.split(/\s+/).some((w) => w.length > 1 && `${r.title} ${r.text}`.toLowerCase().includes(w))).slice(0, 4);
}

export function Search() {
  const os = useOS();
  const win = useWin();
  const [q, setQ] = useState("");
  const [done, setDone] = useState(null); // the last query searched
  const [res, setRes] = useState({ state: "idle", items: [], error: "" });
  const [page, setPage] = useState(null); // { state, title, data, error } — an article opened in the app
  const [engine, setEngineState] = useState(() => store.get("engine", SITE.searchEngine || "google"));
  const setEngine = (e) => { setEngineState(e); store.set("engine", e); };
  const scroller = useRef(null);
  useBack(page ? "Results" : done ? "Search" : "Home", () => {
    if (page) { setPage(null); return true; }
    if (done) { setDone(null); return true; }
    return false;
  });
  useEffect(() => { win.setTitle(page ? page.title + " — Search" : done ? `${done} — Search` : "Search"); }, [done, page]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!os.prefs.wifi) return <Offline />;

  const run = (term) => {
    const t = (term ?? q).trim();
    if (!t) return;
    setQ(t); setDone(t); setPage(null);
    setRes({ state: "loading", items: [], error: "" });
    webSearch(t).then((items) => setRes({ state: "done", items, error: "" }), (e) => setRes({ state: "error", items: [], error: e.message || "Couldn't search." }));
    scroller.current?.scrollTo(0, 0);
  };
  const read = (title) => {
    setPage({ state: "loading", title });
    wikiArticle(title).then((data) => setPage({ state: "done", title: data.title, data }), (e) => setPage({ state: "error", title, error: e.message }));
    scroller.current?.scrollTo(0, 0);
  };
  const lucky = () => { const p = projects[Math.floor(Math.random() * projects.length)]; if (p) os.open("photos", projects.indexOf(p)); };
  const chips = [`${short} portfolio`, "Web design", "React (software)", "Dhaka", "Artificial intelligence"];
  const box = (
    <form className="sx-box" onSubmit={(e) => { e.preventDefault(); run(); }}>
      <Svg html={SVG.search} />
      <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the web or type a question" aria-label="Search the web" />
      {q && <button type="button" className="sx-clear" aria-label="Clear" onClick={() => setQ("")}>×</button>}
      <button className="sx-go" aria-label="Search">→</button>
    </form>
  );
  const elsewhere = (t) => (
    <a className="sx-else" href={ENGINES[engine][1] + encodeURIComponent(t)} target="_blank" rel="noopener noreferrer">Search “{t}” on {ENGINES[engine][0]} <Svg html={SVG.ext} /></a>
  );

  if (!done) {
    return (
      <div className="main sx">
        <div className="sx-home">
          <div className="sx-mark"><span dangerouslySetInnerHTML={{ __html: iconHTML("search") }} /> Search</div>
          {box}
          <div className="sx-chips">{chips.map((c) => <button key={c} onClick={() => run(c)}>{c}</button>)}</div>
          <div className="sx-actions"><button className="btn ghost" onClick={() => run()}>Search the web</button><button className="btn ghost" onClick={lucky}>Show me a project</button></div>
          <p className="sx-note">Results open right here, in this window.</p>
        </div>
      </div>
    );
  }

  let body;
  if (page) {
    const a = page.data;
    body = (
      <article className="sx-article selectable">
        <button className="sx-backlink" onClick={() => setPage(null)}><Svg html={SVG.chevL} /> Results for “{done}”</button>
        {page.state === "loading" && <div className="sx-loading"><span className="spin" /> Loading {page.title}…</div>}
        {page.state === "error" && <div className="sx-web"><div><b>Couldn't open this page</b><small>{page.error}</small></div><button className="btn" onClick={() => read(page.title)}>Try Again</button></div>}
        {a && (
          <>
            <div className="sx-url">en.wikipedia.org › wiki › {a.title}</div>
            <h1>{a.title}</h1>
            {a.desc && <p className="sx-desc">{a.desc}</p>}
            {a.thumb && <img className="sx-hero" src={a.thumb} alt="" />}
            {a.blocks.map((b, i) => (b.h ? (b.level <= 2 ? <h2 key={i}>{b.h}</h2> : <h3 key={i}>{b.h}</h3>) : <p key={i}>{b.p}</p>))}
            <p className="sx-src">Text from Wikipedia, available under CC BY-SA 4.0. <a href={`https://en.wikipedia.org/wiki/${encodeURIComponent(a.title.replace(/ /g, "_"))}`} target="_blank" rel="noopener noreferrer">Original page <Svg html={SVG.ext} /></a></p>
          </>
        )}
      </article>
    );
  } else {
    const local = siteResults(done);
    const top = res.items[0];
    body = (
      <div className="sx-layout">
        <div className="sx-results">
          <div className="sx-tools">
            <small>{res.state === "done" ? `About ${res.items.length} results` : res.state === "loading" ? "Searching…" : ""}</small>
            <span className="sx-engines">{Object.entries(ENGINES).map(([k, [n]]) => <button key={k} className={"chip" + (k === engine ? " on" : "")} onClick={() => setEngine(k)} title={`Use ${n} for “Search on …”`}>{n}</button>)}</span>
          </div>
          {local.length > 0 && (
            <div className="sx-local">
              <h4 className="set-h">On this portfolio</h4>
              {local.map((r, i) => (
                <button key={i} className="sx-hit" onClick={() => os.open(...r.open)}>
                  <small>{r.where}</small><b><Hl text={r.title} query={done} /></b><span><Hl text={r.text.slice(0, 160) + (r.text.length > 160 ? "…" : "")} query={done} /></span>
                </button>
              ))}
            </div>
          )}
          {res.state === "loading" && Array.from({ length: 4 }, (_, i) => <div key={i} className="sx-hit skel"><small /><b /><span /></div>)}
          {res.state === "error" && <div className="sx-web"><div><b>Couldn't search</b><small>{res.error}</small></div><button className="btn" onClick={() => run(done)}>Try Again</button></div>}
          {res.state === "done" && res.items.map((r) => (
            <button key={r.title} className="sx-hit web" onClick={() => read(r.title)}>
              <small>en.wikipedia.org › wiki › {r.title}</small>
              <b><Hl text={r.title} query={done} /></b>
              <span>{r.desc && <em>{r.desc} — </em>}<Hl text={r.text} query={done} /></span>
            </button>
          ))}
          {res.state === "done" && !res.items.length && <p className="vs-muted" style={{ padding: "4px 2px" }}>No results for “{done}”. Check the spelling or try other words.</p>}
          {res.state !== "loading" && <div className="sx-more">{elsewhere(done)}</div>}
        </div>
        {top && res.state === "done" && (
          <aside className="sx-panel" onClick={() => read(top.title)}>
            {top.thumb && <img src={top.thumb} alt="" />}
            <h3>{top.title}</h3>
            {top.desc && <small>{top.desc}</small>}
            <p>{top.text}</p>
            <span className="sx-readmore">Read more</span>
          </aside>
        )}
      </div>
    );
  }

  return (
    <div className="main sx">
      <div className="sx-top">
        <button className="sx-mini" aria-label="Search home" onClick={() => { setDone(null); setPage(null); }} dangerouslySetInnerHTML={{ __html: iconHTML("search") }} />
        {box}
      </div>
      <div className="scroll" ref={scroller}>{body}</div>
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
 * In-window YouTube search, comments and like counts use the YouTube Data API v3. Put the key in
 * .env.local as VITE_YOUTUBE_API_KEY (restrict it to your site's domains and to the YouTube Data API
 * in Google Cloud — it ships in the page). Without a key, links still play here, suggestions come
 * from the list below, and likes/comments are kept in this browser only.
 */
const YT_KEY = import.meta.env.VITE_YOUTUBE_API_KEY || "";
const YT = "https://www.googleapis.com/youtube/v3/";
const decode = (s) => new DOMParser().parseFromString(s || "", "text/html").documentElement.textContent;
const ytCache = new Map();

async function ytGet(path, params) {
  const cacheKey = path + JSON.stringify(params);
  // Search costs 100 of the 10,000 daily quota units, so remember results for this visit.
  const saved = ytCache.get(cacheKey) || JSON.parse(sessionStorage.getItem("pos.yt." + cacheKey) || "null");
  if (saved) return saved;
  const r = await fetch(YT + path + "?" + new URLSearchParams({ ...params, key: YT_KEY }));
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const reason = j.error?.errors?.[0]?.reason || "";
    const e = new Error(reason === "quotaExceeded" ? "The daily YouTube limit has been reached. Try again tomorrow, or paste a link." : reason === "commentsDisabled" ? "Comments are turned off for this video." : j.error?.message || "YouTube didn't answer.");
    e.reason = reason;
    throw e;
  }
  ytCache.set(cacheKey, j);
  try { sessionStorage.setItem("pos.yt." + cacheKey, JSON.stringify(j)); } catch { /* full */ }
  return j;
}
const toVideos = (j) => (j.items || []).map((it) => ({
  id: typeof it.id === "string" ? it.id : it.id?.videoId,
  title: decode(it.snippet?.title),
  channel: decode(it.snippet?.channelTitle),
  date: it.snippet?.publishedAt,
  thumb: it.snippet?.thumbnails?.high?.url || it.snippet?.thumbnails?.medium?.url,
})).filter((v) => v.id);
const ytSearch = (q) => ytGet("search", { part: "snippet", type: "video", videoEmbeddable: "true", safeSearch: "moderate", maxResults: "24", q }).then(toVideos);
const ytTrending = () => ytGet("videos", { part: "snippet", chart: "mostPopular", maxResults: "12", regionCode: SITE.videoRegion || "US" }).then(toVideos);
const ytStats = (id) => ytGet("videos", { part: "snippet,statistics", id }).then((j) => {
  const it = j.items?.[0];
  return it ? { title: decode(it.snippet.title), channel: decode(it.snippet.channelTitle), date: it.snippet.publishedAt, views: it.statistics.viewCount, likes: it.statistics.likeCount, comments: it.statistics.commentCount } : null;
});
const ytComments = (id) => ytGet("commentThreads", { part: "snippet", videoId: id, maxResults: "20", order: "relevance", textFormat: "plainText" }).then((j) => (j.items || []).map((it) => {
  const c = it.snippet.topLevelComment.snippet;
  return { id: it.id, author: c.authorDisplayName, avatar: c.authorProfileImageUrl, text: c.textDisplay, likes: c.likeCount, date: c.publishedAt };
}));
/** Title and channel for any video without a key (YouTube's oEmbed answers cross-origin requests). */
const oembed = (id) => fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + id)}`)
  .then((r) => (r.ok ? r.json() : null)).then((j) => (j ? { title: j.title, channel: j.author_name } : null)).catch(() => null);

/** Played next when there are no search results, trending videos or featured videos to suggest. */
const SUGGESTED = [
  ["60ItHLz5WEA", "Alan Walker - Faded", "Alan Walker"],
  ["JGwWNGJdvx8", "Ed Sheeran - Shape of You (Official Music Video)", "Ed Sheeran"],
  ["hT_nvWreIhg", "OneRepublic - Counting Stars", "OneRepublicVEVO"],
  ["RgKAFK5djSk", "Wiz Khalifa - See You Again ft. Charlie Puth", "Wiz Khalifa Music"],
  ["OPf0YbXqDm0", "Mark Ronson - Uptown Funk ft. Bruno Mars", "MarkRonsonVEVO"],
  ["YQHsXMglC9A", "Adele - Hello (Official Music Video)", "Adele"],
  ["fJ9rUzIMcZQ", "Queen – Bohemian Rhapsody (Official Video Remastered)", "Queen Official"],
  ["kJQP7kiw5Fk", "Luis Fonsi - Despacito ft. Daddy Yankee", "LuisFonsiVEVO"],
  ["450p7goxZqg", "John Legend - All of Me (Official Video)", "johnlegendVEVO"],
  ["2Vv-BfVoq4g", "Ed Sheeran - Perfect (Official Music Video)", "Ed Sheeran"],
  ["nfWlot6h_JM", "Taylor Swift - Shake It Off", "Taylor Swift"],
  ["pRpeEdMmmQ0", "Shakira - Waka Waka (This Time for Africa)", "shakiraVEVO"],
].map(([id, title, channel]) => ({ id, title, channel }));

const ago = (iso) => {
  if (!iso) return "";
  const d = (Date.now() - new Date(iso)) / 864e5;
  if (d < 1) return "today";
  if (d < 30) return Math.floor(d) + (Math.floor(d) === 1 ? " day ago" : " days ago");
  if (d < 365) return Math.floor(d / 30) + (Math.floor(d / 30) === 1 ? " month ago" : " months ago");
  return Math.floor(d / 365) + (Math.floor(d / 365) === 1 ? " year ago" : " years ago");
};
const thumbOf = (v) => v.thumb || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;

function VideoCard({ v, onPlay, small }) {
  return (
    <button className={"vd-card" + (small ? " small" : "")} onClick={() => onPlay(v)}>
      <span className="vd-thumb" style={{ backgroundImage: `url(${thumbOf(v)})` }}><i>▶</i></span>
      <span className="vd-info">
        <b>{v.title}</b>
        {v.channel && <small>{v.channel}{v.date ? " · " + ago(v.date) : ""}</small>}
      </span>
    </button>
  );
}

/** Likes and comments under the player. Public ones come from YouTube (with a key); yours stay in this browser. */
function VideoSocial({ v }) {
  const [stats, setStats] = useState(null);
  const [comments, setComments] = useState({ state: YT_KEY ? "loading" : "off", items: [], error: "" });
  const [liked, setLiked] = useState(() => store.get("ytLikes", {})[v.id] || 0); // 1 like, -1 dislike
  const [mine, setMine] = useState(() => store.get("ytComments", {})[v.id] || []);
  const [text, setText] = useState("");
  useEffect(() => {
    let live = true;
    setStats(null);
    setLiked(store.get("ytLikes", {})[v.id] || 0);
    setMine(store.get("ytComments", {})[v.id] || []);
    if (!YT_KEY) return () => { live = false; };
    setComments({ state: "loading", items: [], error: "" });
    ytStats(v.id).then((s) => live && setStats(s), () => {});
    ytComments(v.id).then((items) => live && setComments({ state: "done", items, error: "" }), (e) => live && setComments({ state: "error", items: [], error: e.message }));
    return () => { live = false; };
  }, [v.id]);
  const rate = (n) => {
    const next = liked === n ? 0 : n;
    setLiked(next);
    const all = store.get("ytLikes", {});
    if (next) all[v.id] = next; else delete all[v.id];
    store.set("ytLikes", all);
  };
  const post = (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    const next = [{ id: Date.now(), text: t.slice(0, 1000), date: new Date().toISOString() }, ...mine];
    setMine(next); setText("");
    const all = store.get("ytComments", {});
    all[v.id] = next;
    store.set("ytComments", all);
  };
  const delMine = (id) => {
    const next = mine.filter((c) => c.id !== id);
    setMine(next);
    const all = store.get("ytComments", {});
    if (next.length) all[v.id] = next; else delete all[v.id];
    store.set("ytComments", all);
  };
  const likeCount = stats?.likes != null ? +stats.likes + (liked === 1 ? 1 : 0) : null;
  const total = (stats?.comments != null ? +stats.comments : comments.items.length) + mine.length;

  return (
    <div className="vd-social">
      <div className="vd-rate">
        {stats?.views && <span className="vd-views">{fmtCount(stats.views)} views{stats.date ? " · " + ago(stats.date) : ""}</span>}
        <span className="vd-pill">
          <button className={liked === 1 ? "on" : ""} onClick={() => rate(1)} aria-pressed={liked === 1} aria-label="Like"><Svg html={liked === 1 ? I.likeOn : I.like} />{likeCount != null ? fmtCount(likeCount) : liked === 1 ? "Liked" : "Like"}</button>
          <button className={"dis" + (liked === -1 ? " on" : "")} onClick={() => rate(-1)} aria-pressed={liked === -1} aria-label="Dislike"><Svg html={liked === -1 ? I.likeOn : I.like} /></button>
        </span>
      </div>
      <h4 className="vd-ch">{total ? `${fmtCount(total)} Comments` : "Comments"}</h4>
      <form className="vd-cform" onSubmit={post}>
        <span className="vd-me">{(short[0] || "Y").toUpperCase()}</span>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment…" aria-label="Add a comment" maxLength={1000} />
        <button className="btn" disabled={!text.trim()}>Comment</button>
      </form>
      {mine.map((c) => (
        <div key={c.id} className="vd-c">
          <span className="vd-me">{(short[0] || "Y").toUpperCase()}</span>
          <div><b>You <small>{ago(c.date)} · saved in this browser</small></b><p>{c.text}</p></div>
          <button className="vd-cdel" aria-label="Delete comment" onClick={() => delMine(c.id)}><Svg html={I.trash} /></button>
        </div>
      ))}
      {comments.state === "loading" && <div className="vd-cnote"><span className="spin" /> Loading comments…</div>}
      {comments.state === "error" && <div className="vd-cnote">{comments.error}</div>}
      {comments.state === "off" && !mine.length && <div className="vd-cnote">Be the first to comment. Public YouTube comments and like counts appear here when a YouTube API key is set up.</div>}
      {comments.items.map((c) => (
        <div key={c.id} className="vd-c">
          {c.avatar ? <img className="vd-av" src={c.avatar} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="vd-me">{c.author?.[1] || "?"}</span>}
          <div><b>{c.author} <small>{ago(c.date)}</small></b><p>{c.text}</p>{c.likes > 0 && <small className="vd-clikes"><Svg html={I.like} /> {fmtCount(c.likes)}</small>}</div>
        </div>
      ))}
    </div>
  );
}

export function Videos() {
  const os = useOS();
  const win = useWin();
  const [q, setQ] = useState("");
  const [playing, setPlaying] = useState(null); // { id, title, channel, thumb }
  const [sent, setSent] = useState(null); // last search
  const [res, setRes] = useState({ state: "idle", items: [], error: "" });
  const [trend, setTrend] = useState([]);
  const [ps, setPs] = useState(-1); // YouTube player state: -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
  const [autoplay, setAutoplayState] = useState(() => store.get("ytAutoplay", true));
  const [fs, setFs] = useState(false);
  const [hud, setHud] = useState(null); // { kind: "vol" | "play" | "pause", n }
  const scroller = useRef(null);
  const frame = useRef(null);
  const stage = useRef(null);
  const history = useRef([]); // ids played this session, so autoplay doesn't loop between two videos
  const clickT = useRef(0);
  const setAutoplay = (v) => { setAutoplayState(v); store.set("ytAutoplay", v); };

  const post = (func, args = []) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args, id: 1, channel: "widget" }), "*");
  // The player follows the system volume (menu bar Sound, Control Centre, the slider here), like macOS.
  const syncVolume = () => {
    const v = Math.round((+os.prefs.volume || 0) * 100);
    if (v <= 0) post("mute"); else { post("unMute"); post("setVolume", [v]); }
  };
  useEffect(() => {
    syncVolume();
    const t = setTimeout(syncVolume, 1200); // again once the player is ready
    return () => clearTimeout(t);
  }, [os.prefs.volume, playing?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Listen to the player (the same messages the official IFrame API uses) to know when it plays, pauses or ends.
  useEffect(() => {
    if (!playing) return;
    setPs(-1);
    let heard = false, tries = 0;
    const listen = () => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
    const iv = setInterval(() => { if (heard || ++tries > 60) clearInterval(iv); else listen(); }, 250);
    const onMsg = (e) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      let d;
      try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch { return; }
      if (!d || !d.event) return;
      heard = true;
      if (d.event === "onReady") syncVolumeRef.current();
      else if (d.event === "onStateChange" && typeof d.info === "number") setPs(d.info);
      else if (d.event === "infoDelivery" && d.info && typeof d.info.playerState === "number") setPs(d.info.playerState);
    };
    addEventListener("message", onMsg);
    return () => { clearInterval(iv); removeEventListener("message", onMsg); };
  }, [playing?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const syncVolumeRef = useRef(syncVolume);
  syncVolumeRef.current = syncVolume;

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
  useEffect(() => {
    const f = () => setFs(!!stage.current && document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", f);
    return () => document.removeEventListener("fullscreenchange", f);
  }, []);
  useEffect(() => { if (!hud) return; const t = setTimeout(() => setHud(null), 900); return () => clearTimeout(t); }, [hud]);

  const play = (v) => {
    history.current = [...history.current.filter((x) => x !== v.id), v.id].slice(-30);
    setPlaying(v);
    scroller.current?.scrollTo(0, 0);
    if (!v.channel) oembed(v.id).then((m) => m && setPlaying((p) => (p && p.id === v.id ? { ...p, ...m } : p)));
  };
  const upNext = (res.items.length ? res.items : trend.length ? trend : featured.length ? featured : SUGGESTED).filter((v) => !playing || v.id !== playing.id);
  const nextVideo = () => upNext.find((v) => !history.current.includes(v.id)) || upNext[0];
  const playNext = () => { const n = nextVideo(); if (n) play(n); };
  const playPrev = () => {
    const h = history.current;
    const prevId = h[h.length - 2];
    const v = prevId && [...upNext, ...SUGGESTED, ...featured, ...res.items, ...trend].find((x) => x.id === prevId);
    if (v) { history.current = h.slice(0, -1); setPlaying(v); } else post("seekTo", [0, true]);
  };
  const isPlaying = ps === 1 || ps === 3;
  const toggle = () => {
    if (isPlaying) { post("pauseVideo"); setPs(2); setHud({ kind: "pause", n: Date.now() }); }
    else { post("playVideo"); setPs(1); setHud({ kind: "play", n: Date.now() }); }
  };
  const toggleFs = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else stage.current?.requestFullscreen?.().catch(() => {});
  };
  const setVol = (v) => {
    v = Math.round(clamp(v, 0, 1) * 100) / 100;
    if (v > 0) os.setPref("volPrev", v);
    os.setPref("volume", v);
    setHud({ kind: "vol", n: Date.now() });
  };
  const toggleMute = () => setVol(os.prefs.volume > 0 ? 0 : os.prefs.volPrev || 0.6);

  // A video that ends plays the next suggestion when Autoplay is on.
  const endRef = useRef(null);
  endRef.current = () => { if (autoplay) playNext(); };
  useEffect(() => { if (ps === 0) endRef.current(); }, [ps]);

  // Share what's playing with Notification Centre (and its play/pause/next buttons).
  const ctl = useRef({});
  ctl.current = { toggle, next: playNext, prev: playPrev };
  useEffect(() => {
    media.controls("videos", { toggle: () => ctl.current.toggle(), next: () => ctl.current.next(), prev: () => ctl.current.prev() });
    return () => { media.controls("videos", null); media.set("videos", null); };
  }, []);
  useEffect(() => {
    if (!playing) { media.set("videos", null); return; }
    media.set("videos", { title: playing.title, sub: playing.channel || "YouTube", art: thumbOf(playing), playing: isPlaying });
  }, [playing, isPlaying]);

  // Keyboard, like YouTube: ↑/↓ volume, Space/K play-pause, F full screen, M mute, N next.
  const keyRef = useRef(null);
  keyRef.current = (e) => {
    if (!playing || !win.active || isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === "arrowup" || k === "arrowdown") { e.preventDefault(); const v = clamp((+os.prefs.volume || 0) + (k === "arrowup" ? 0.05 : -0.05), 0, 1); setVol(v); playPop(v); }
    else if (k === " " || k === "k") { e.preventDefault(); toggle(); }
    else if (k === "f") { e.preventDefault(); toggleFs(); }
    else if (k === "m") { e.preventDefault(); toggleMute(); }
    else if (k === "n" && e.shiftKey) { e.preventDefault(); playNext(); }
    else if (k === "arrowright") { e.preventDefault(); post("seekBy", [5]); }
  };
  useEffect(() => {
    const f = (e) => keyRef.current(e);
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, []);

  if (!os.prefs.wifi) return <Offline />;

  const submit = (term) => {
    const t = (term ?? q).trim();
    if (!t) return;
    const id = videoId(t);
    if (id) { play({ id, title: "Video" }); setQ(""); return; }
    setQ(t);
    setSent(t);
    setPlaying(null);
    if (!YT_KEY) { setRes({ state: "nokey", items: [], error: "" }); return; }
    setRes((r) => ({ ...r, state: "loading", error: "" }));
    ytSearch(t).then(
      (items) => setRes({ state: "done", items, error: "" }),
      (e) => setRes({ state: "error", items: [], error: e.message }),
    );
  };
  const home = () => { setPlaying(null); setSent(null); setQ(""); setRes({ state: "idle", items: [], error: "" }); };
  const topics = ["Music", "Coding tutorials", "Design", "Tech news", "Podcasts", "Travel"];
  const vol = +os.prefs.volume || 0;

  // Single click on the picture plays/pauses; double-click toggles full screen (and back).
  const onStageClick = () => { clearTimeout(clickT.current); clickT.current = setTimeout(toggle, 230); };
  const onStageDouble = (e) => { e.stopPropagation(); clearTimeout(clickT.current); toggleFs(); };

  let body;
  if (playing) {
    const next = nextVideo();
    body = (
      <div className={"vd-player" + (upNext.length ? " with-next" : "")}>
        <div className="vd-main">
          <div className={"vd-frame" + (fs ? " fs" : "")} ref={stage}>
            <iframe key={playing.id} ref={frame} onLoad={() => { syncVolume(); frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*"); }}
              src={`https://www.youtube-nocookie.com/embed/${playing.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`} title={playing.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" allowFullScreen />
            {/* Sits over the picture (not YouTube's control bar) so clicks and double-clicks reach this app. */}
            <div className="vd-tap" onClick={onStageClick} onDoubleClick={onStageDouble} title="Click to play or pause · Double-click for full screen" />
            {hud && (
              <div key={hud.n} className="vd-hud" role="status">
                {hud.kind === "vol" ? <><Svg html={I.vol(vol)} /><span className="vd-hud-bar"><i style={{ width: vol * 100 + "%" }} /></span><b>{vol <= 0 ? "Muted" : Math.round(vol * 100) + "%"}</b></> : <Svg html={hud.kind === "play" ? I.play : I.pause} />}
              </div>
            )}
            {fs && <button className="vd-fs-exit" onClick={toggleFs} aria-label="Exit full screen"><Svg html={I.exitFull} /></button>}
          </div>
          <div className="vd-bar">
            <button onClick={playPrev} aria-label="Previous" title="Previous"><Svg html={I.prev} /></button>
            <button className="big" onClick={toggle} aria-label={isPlaying ? "Pause" : "Play"} title={isPlaying ? "Pause (K)" : "Play (K)"}><Svg html={isPlaying ? I.pause : I.play} /></button>
            <button onClick={playNext} disabled={!next} aria-label="Next" title={next ? "Next: " + next.title : "Next"}><Svg html={I.next} /></button>
            <span className="vd-vol">
              <button onClick={toggleMute} aria-label={vol > 0 ? "Mute" : "Unmute"} title="Mute (M)"><Svg html={I.vol(vol)} /></button>
              <button className="vd-step" onClick={() => setVol(vol - 0.1)} aria-label="Volume down" title="Volume down (↓)">−</button>
              <input type="range" min="0" max="1" step="0.05" value={vol} onChange={(e) => setVol(+e.target.value)} aria-label="Volume" />
              <button className="vd-step" onClick={() => setVol(vol + 0.1)} aria-label="Volume up" title="Volume up (↑)">+</button>
              <small>{Math.round(vol * 100)}%</small>
            </span>
            <span className="vd-spacer" />
            <label className="vd-auto" title="When a video ends, play the next suggestion">
              Autoplay
              <input type="checkbox" className="vd-switch" checked={autoplay} onChange={(e) => setAutoplay(e.target.checked)} />
            </label>
            <button onClick={toggleFs} aria-label="Full screen" title="Full screen (F or double-click)"><Svg html={fs ? I.exitFull : I.full} /></button>
          </div>
          <div className="vd-meta">
            <div><b>{playing.title}</b>{playing.channel && <small>{playing.channel}</small>}</div>
            <a className="btn ghost" href={`https://www.youtube.com/watch?v=${playing.id}`} target="_blank" rel="noopener noreferrer">YouTube <Svg html={SVG.ext} /></a>
          </div>
          <VideoSocial v={playing} />
        </div>
        {upNext.length > 0 && (
          <aside className="vd-next">
            <h4 className="set-h">{autoplay && next ? "Up next · Autoplay" : "Up next"}</h4>
            {upNext.slice(0, 12).map((v) => <VideoCard key={v.id} v={v} onPlay={play} small />)}
          </aside>
        )}
      </div>
    );
  } else if (sent && res.state === "nokey") {
    const local = [...featured, ...SUGGESTED].filter((v) => sent.toLowerCase().split(/\s+/).some((w) => `${v.title} ${v.channel}`.toLowerCase().includes(w)));
    body = (
      <div className="vd-home">
        <div className="sx-web"><div><b>Searching all of YouTube needs a YouTube API key</b><small>Paste any YouTube link above to play it right here, or pick a suggestion below.</small></div>
          <a className="btn ghost" href={"https://www.youtube.com/results?search_query=" + encodeURIComponent(sent)} target="_blank" rel="noopener noreferrer">YouTube <Svg html={SVG.ext} /></a></div>
        <h4 className="set-h">{local.length ? `Suggestions matching “${sent}”` : "Suggestions"}</h4>
        <div className="vd-grid">{(local.length ? local : SUGGESTED).map((v) => <VideoCard key={v.id} v={v} onPlay={play} />)}</div>
      </div>
    );
  } else if (sent) {
    body = (
      <div className="vd-home">
        <div className="chips vd-topics">{topics.map((t) => <button key={t} className={"chip" + (t === sent ? " on" : "")} onClick={() => submit(t)}>{t}</button>)}</div>
        {res.state === "loading" && <div className="vd-grid">{Array.from({ length: 8 }, (_, i) => <div key={i} className="vd-card skel"><span className="vd-thumb" /><span className="vd-info"><b /><small /></span></div>)}</div>}
        {res.state === "error" && <div className="sx-web"><div><b>Couldn't search YouTube</b><small>{res.error}</small></div><button className="btn" onClick={() => submit(sent)}>Try Again</button></div>}
        {res.state === "done" && (res.items.length
          ? <><h4 className="set-h">Results for “{sent}”</h4><div className="vd-grid">{res.items.map((v) => <VideoCard key={v.id} v={v} onPlay={play} />)}</div></>
          : <div className="vd-empty"><h3>No videos found</h3><p>Nothing on YouTube matches “{sent}”. Try other words.</p></div>)}
      </div>
    );
  } else {
    body = (
      <div className="vd-home">
        <div className="chips vd-topics">{topics.map((t) => <button key={t} className="chip" onClick={() => submit(t)}>{t}</button>)}</div>
        {featured.length > 0 && <><h4 className="set-h">Featured</h4><div className="vd-grid">{featured.map((v) => <VideoCard key={v.id} v={v} onPlay={play} />)}</div></>}
        {trend.length > 0 && <><h4 className="set-h">Trending</h4><div className="vd-grid">{trend.map((v) => <VideoCard key={v.id} v={v} onPlay={play} />)}</div></>}
        {!trend.length && <><h4 className="set-h">Suggested for you</h4><div className="vd-grid">{SUGGESTED.map((v) => <VideoCard key={v.id} v={v} onPlay={play} />)}</div></>}
      </div>
    );
  }

  return (
    <div className="main vd">
      <div className="vd-top">
        <button className="vd-brand" onClick={home}><span dangerouslySetInnerHTML={{ __html: iconHTML("videos") }} />Videos</button>
        <form className="sx-box vd-box" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <Svg html={SVG.search} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={YT_KEY ? "Search videos, or paste a YouTube link" : "Paste a YouTube link to watch here, or search suggestions"} aria-label="Search videos" />
          {q && <button type="button" className="sx-clear" aria-label="Clear" onClick={() => setQ("")}>×</button>}
          <button className="sx-go" aria-label="Search">→</button>
        </form>
      </div>
      <div className="scroll" ref={scroller}>{body}</div>
    </div>
  );
}

/* =================================================================== Spotify */
/**
 * Music: search any song (Apple's open iTunes Search API, no key needed) and play its preview
 * right here; like songs and build your own playlists (saved in this browser). The Spotify
 * playlist from content.js is on the Home page.
 */
const musicCache = new Map();
async function musicSearch(term) {
  const k = term.toLowerCase();
  if (musicCache.has(k)) return musicCache.get(k);
  const r = await fetch("https://itunes.apple.com/search?" + new URLSearchParams({ term, media: "music", entity: "song", limit: "40" }));
  if (!r.ok) throw new Error("The music search didn't answer. Try again.");
  const j = await r.json();
  const items = (j.results || []).filter((t) => t.previewUrl).map((t) => ({
    id: String(t.trackId), title: t.trackName, artist: t.artistName, album: t.collectionName || "",
    art: (t.artworkUrl100 || "").replace("100x100bb", "300x300bb"), preview: t.previewUrl, ms: t.trackTimeMillis || 0, genre: t.primaryGenreName || "",
  }));
  musicCache.set(k, items);
  return items;
}
const loadLib = () => ({ liked: [], playlists: [], recent: [], ...store.get("music", {}) });
const MOODS = [["Today's Top Hits", "#e13300"], ["Chill Lo-fi", "#477d95"], ["Bangla", "#8d67ab"], ["Rock Classics", "#e8115b"], ["Jazz", "#1e3264"], ["Workout", "#148a08"], ["Bollywood", "#d84000"], ["Focus Piano", "#503750"]];
const spotifyLink = (t) => "https://open.spotify.com/search/" + encodeURIComponent(`${t.title} ${t.artist}`);

const songs = (n) => n + (n === 1 ? " song" : " songs");

export function Spotify() {
  const os = useOS();
  const win = useWin();
  const [view, setView] = useState("home"); // home | search | library | liked | pl:<id>
  const [q, setQ] = useState("");
  const [res, setRes] = useState({ state: "idle", items: [], term: "", error: "" });
  const [lib, setLibState] = useState(loadLib);
  const setLib = (fn) => setLibState((l) => { const n = fn(l); store.set("music", n); return n; });
  const [queue, setQueue] = useState([]);
  const [idx, setIdx] = useState(-1);
  const [st, setSt] = useState({ playing: false, t: 0, d: 30 });
  const [adding, setAdding] = useState(null); // track waiting for "Add to playlist"
  const [naming, setNaming] = useState(null); // { id?, name } while creating/renaming a playlist
  const audio = useRef(null);
  const cur = queue[idx] || null;
  useBack(view !== "home" ? "Home" : "Home", () => { if (view !== "home") { setView("home"); return true; } return false; });

  useEffect(() => { if (audio.current) audio.current.volume = clamp(+os.prefs.volume || 0, 0, 1); }, [os.prefs.volume, cur?.id]);
  useEffect(() => { win.setTitle(cur && st.playing ? `${cur.title} · ${cur.artist}` : "Spotify"); }, [cur, st.playing]); // eslint-disable-line react-hooks/exhaustive-deps

  const search = (term) => {
    const t = (term ?? q).trim();
    if (!t) return;
    setQ(t); setView("search");
    setRes({ state: "loading", items: [], term: t, error: "" });
    musicSearch(t).then((items) => setRes({ state: "done", items, term: t, error: "" }), (e) => setRes({ state: "error", items: [], term: t, error: e.message }));
  };
  const playList = (list, i) => {
    if (!list[i]) return;
    setQueue(list); setIdx(i);
    const t = list[i];
    setLib((l) => ({ ...l, recent: [t, ...l.recent.filter((x) => x.id !== t.id)].slice(0, 12) }));
  };
  useEffect(() => {
    const a = audio.current;
    if (!a || !cur) return;
    a.src = cur.preview;
    a.volume = clamp(+os.prefs.volume || 0, 0, 1);
    a.play().catch(() => setSt((s) => ({ ...s, playing: false })));
  }, [cur?.id, idx]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = () => {
    const a = audio.current;
    if (!a || !cur) { const list = view === "liked" ? lib.liked : res.items.length ? res.items : lib.recent; if (list.length) playList(list, 0); return; }
    if (a.paused) a.play().catch(() => {}); else a.pause();
  };
  const next = () => { if (queue.length) playList(queue, (idx + 1) % queue.length); };
  const prev = () => { const a = audio.current; if (a && a.currentTime > 3) a.currentTime = 0; else if (queue.length) playList(queue, (idx - 1 + queue.length) % queue.length); };

  const ctl = useRef({});
  ctl.current = { toggle, next, prev };
  useEffect(() => {
    media.controls("spotify", { toggle: () => ctl.current.toggle(), next: () => ctl.current.next(), prev: () => ctl.current.prev() });
    return () => { media.controls("spotify", null); media.set("spotify", null); };
  }, []);
  useEffect(() => {
    if (!cur) { media.set("spotify", null); return; }
    media.set("spotify", { title: cur.title, sub: cur.artist, art: cur.art, playing: st.playing });
  }, [cur, st.playing]);
  const keyRef = useRef(null);
  keyRef.current = (e) => {
    if (!win.active || isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === " ") { e.preventDefault(); toggle(); }
  };
  useEffect(() => { const f = (e) => keyRef.current(e); addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, []);

  const isLiked = (t) => lib.liked.some((x) => x.id === t.id);
  const like = (t) => setLib((l) => ({ ...l, liked: isLiked(t) ? l.liked.filter((x) => x.id !== t.id) : [t, ...l.liked] }));
  const addTo = (pid, t) => {
    setLib((l) => ({ ...l, playlists: l.playlists.map((p) => (p.id === pid && !p.tracks.some((x) => x.id === t.id) ? { ...p, tracks: [...p.tracks, t] } : p)) }));
    const p = lib.playlists.find((x) => x.id === pid);
    os.toast("Added to playlist", `${t.title} → ${p ? p.name : "playlist"}`, iconHTML("spotify"), true);
    setAdding(null);
  };
  const savePlaylist = () => {
    const name = (naming?.name || "").trim() || `My Playlist #${lib.playlists.length + 1}`;
    if (naming.id) setLib((l) => ({ ...l, playlists: l.playlists.map((p) => (p.id === naming.id ? { ...p, name } : p)) }));
    else {
      const id = "p" + Date.now();
      setLib((l) => ({ ...l, playlists: [...l.playlists, { id, name, tracks: naming.track ? [naming.track] : [] }] }));
      if (!naming.track) setView("pl:" + id);
    }
    setNaming(null); setAdding(null);
  };
  const delPlaylist = (id) => os.setAlert({
    icon: iconHTML("spotify"), title: `Delete “${lib.playlists.find((p) => p.id === id)?.name}”?`, text: "This removes the playlist from your library.",
    okLabel: "Delete", danger: true, ok: () => { setLib((l) => ({ ...l, playlists: l.playlists.filter((p) => p.id !== id) })); setView("library"); },
  });
  const removeFrom = (pid, tid) => setLib((l) => ({ ...l, playlists: l.playlists.map((p) => (p.id === pid ? { ...p, tracks: p.tracks.filter((x) => x.id !== tid) } : p)) }));

  if (!os.prefs.wifi) return <Offline />;

  const mosaic = (tracks, big) => {
    const arts = [...new Set(tracks.map((t) => t.art).filter(Boolean))].slice(0, 4);
    return (
      <span className={"spm-cover" + (big ? " big" : "")}>
        {arts.length >= 4 ? arts.map((a) => <i key={a} style={{ backgroundImage: `url("${a}")` }} />)
          : arts[0] ? <i className="one" style={{ backgroundImage: `url("${arts[0]}")` }} /> : <Svg html={I.lib} />}
      </span>
    );
  };
  const rows = (list, pid) => (
    <div className="spm-rows">
      {list.map((t, i) => {
        const on = cur && cur.id === t.id;
        return (
          <div key={t.id + "-" + i} className={"spm-row" + (on ? " on" : "")} onDoubleClick={() => playList(list, i)}>
            <button className="spm-n" onClick={() => (on ? toggle() : playList(list, i))} aria-label={on && st.playing ? "Pause" : "Play " + t.title}>
              <span>{i + 1}</span><Svg html={on && st.playing ? I.pause : I.play} />
            </button>
            <span className="spm-art" style={{ backgroundImage: t.art ? `url("${t.art}")` : undefined }} />
            <span className="spm-tt"><b>{t.title}</b><small>{t.artist}</small></span>
            <span className="spm-al">{t.album}</span>
            <button className={"spm-ic" + (isLiked(t) ? " liked" : "")} onClick={() => like(t)} aria-label={isLiked(t) ? "Remove from Liked Songs" : "Save to Liked Songs"}><Svg html={isLiked(t) ? I.heartOn : I.heart} /></button>
            {pid ? <button className="spm-ic" onClick={() => removeFrom(pid, t.id)} aria-label="Remove from playlist" title="Remove from playlist"><Svg html={I.trash} /></button>
              : <button className="spm-ic" onClick={() => setAdding(t)} aria-label="Add to playlist" title="Add to playlist"><Svg html={I.plus} /></button>}
            <span className="spm-dur">{mmss(t.ms / 1000)}</span>
          </div>
        );
      })}
    </div>
  );
  const header = ({ title, sub, cover, onPlay, extra }) => (
    <div className="spm-head">
      {cover}
      <div><small>Playlist</small><h1>{title}</h1><p>{sub}</p>
        <div className="spm-head-acts">{onPlay && <button className="spm-play" onClick={onPlay} aria-label="Play"><Svg html={I.play} /></button>}{extra}</div>
      </div>
    </div>
  );

  let body;
  const hour = new Date().getHours();
  if (view === "search") {
    body = (
      <>
        {res.state === "idle" && (
          <><h2 className="spm-h">Browse all</h2><div className="spm-moods">{MOODS.map(([m, c]) => <button key={m} style={{ background: c }} onClick={() => search(m)}>{m}</button>)}</div></>
        )}
        {res.state === "loading" && <div className="spm-note"><span className="spin" /> Searching “{res.term}”…</div>}
        {res.state === "error" && <div className="spm-note">{res.error} <button className="spm-link" onClick={() => search(res.term)}>Try again</button></div>}
        {res.state === "done" && (res.items.length
          ? <><h2 className="spm-h">Songs for “{res.term}”</h2>{rows(res.items)}</>
          : <div className="spm-note">No songs found for “{res.term}”.</div>)}
      </>
    );
  } else if (view === "liked") {
    body = (
      <>
        {header({ title: "Liked Songs", sub: songs(lib.liked.length), cover: <span className="spm-cover big liked"><Svg html={I.heartOn} /></span>, onPlay: lib.liked.length ? () => playList(lib.liked, 0) : null })}
        {lib.liked.length ? rows(lib.liked) : <div className="spm-note">Songs you like appear here. Tap the heart on any song.</div>}
      </>
    );
  } else if (view.startsWith("pl:")) {
    const p = lib.playlists.find((x) => "pl:" + x.id === view);
    body = p ? (
      <>
        {header({ title: p.name, sub: songs(p.tracks.length), cover: mosaic(p.tracks, true), onPlay: p.tracks.length ? () => playList(p.tracks, 0) : null,
          extra: <><button className="spm-link" onClick={() => setNaming({ id: p.id, name: p.name })}>Rename</button><button className="spm-link danger" onClick={() => delPlaylist(p.id)}>Delete</button></> })}
        {p.tracks.length ? rows(p.tracks, p.id) : <div className="spm-note">This playlist is empty. <button className="spm-link" onClick={() => setView("search")}>Search for songs</button> and add them with ⊕.</div>}
      </>
    ) : <div className="spm-note">This playlist was deleted.</div>;
  } else if (view === "library") {
    body = (
      <>
        <div className="spm-lib-h"><h2 className="spm-h">Your Library</h2><button className="spm-pill" onClick={() => setNaming({ name: "" })}>+ New Playlist</button></div>
        <div className="spm-tiles">
          <button className="spm-tile" onClick={() => setView("liked")}><span className="spm-cover liked"><Svg html={I.heartOn} /></span><b>Liked Songs</b><small>{songs(lib.liked.length)}</small></button>
          {lib.playlists.map((p) => <button key={p.id} className="spm-tile" onClick={() => setView("pl:" + p.id)}>{mosaic(p.tracks)}<b>{p.name}</b><small>{songs(p.tracks.length)}</small></button>)}
        </div>
      </>
    );
  } else {
    const embed = SITE.spotify || "";
    body = (
      <>
        <h1 className="spm-greet">{hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"}</h1>
        <div className="spm-quick">
          <button onClick={() => setView("liked")}><span className="spm-cover liked"><Svg html={I.heartOn} /></span>Liked Songs</button>
          {lib.playlists.slice(0, 5).map((p) => <button key={p.id} onClick={() => setView("pl:" + p.id)}>{mosaic(p.tracks)}{p.name}</button>)}
          {MOODS.slice(0, Math.max(0, 5 - lib.playlists.length)).map(([m]) => <button key={m} onClick={() => search(m)}><span className="spm-cover"><Svg html={I.play} /></span>{m}</button>)}
        </div>
        {lib.recent.length > 0 && <><h2 className="spm-h">Recently played</h2>{rows(lib.recent.slice(0, 6))}</>}
        {embed && (
          <>
            <h2 className="spm-h">{short}'s playlist</h2>
            <iframe className="spm-embed" src={embed} title="Spotify playlist" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" />
          </>
        )}
      </>
    );
  }

  return (
    <div className="main spm">
      <audio ref={audio} preload="none"
        onPlay={() => setSt((s) => ({ ...s, playing: true }))} onPause={() => setSt((s) => ({ ...s, playing: false }))}
        onTimeUpdate={(e) => { const t = e.currentTarget.currentTime; setSt((s) => ({ ...s, t })); }} onLoadedMetadata={(e) => { const d = e.currentTarget.duration || 30; setSt((s) => ({ ...s, d })); }}
        onEnded={next} />
      <div className="spm-body">
        <nav className="spm-side">
          <div className="spm-logo"><span dangerouslySetInnerHTML={{ __html: iconHTML("spotify") }} />Spotify</div>
          <button className={view === "home" ? "on" : ""} onClick={() => setView("home")}><Svg html={I.home} />Home</button>
          <button className={view === "search" ? "on" : ""} onClick={() => setView("search")}><Svg html={SVG.search} />Search</button>
          <button className={view === "library" ? "on" : ""} onClick={() => setView("library")}><Svg html={I.lib} />Your Library</button>
          <div className="spm-side-h"><span>Playlists</span><button onClick={() => setNaming({ name: "" })} aria-label="Create playlist" title="Create playlist">+</button></div>
          <div className="spm-pls">
            <button className={view === "liked" ? "on" : ""} onClick={() => setView("liked")}>Liked Songs</button>
            {lib.playlists.map((p) => <button key={p.id} className={view === "pl:" + p.id ? "on" : ""} onClick={() => setView("pl:" + p.id)}>{p.name}</button>)}
          </div>
        </nav>
        <section className="spm-main">
          <form className="spm-search" onSubmit={(e) => { e.preventDefault(); search(); }}>
            <Svg html={SVG.search} />
            <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => view !== "search" && setView("search")} placeholder="What do you want to play?" aria-label="Search songs" />
            {q && <button type="button" aria-label="Clear" onClick={() => { setQ(""); setRes({ state: "idle", items: [], term: "", error: "" }); }}>×</button>}
          </form>
          <div className="spm-scroll">{body}</div>
        </section>
      </div>
      <footer className="spm-player">
        <div className="spm-now">
          {cur ? <><span className="spm-art" style={{ backgroundImage: `url("${cur.art}")` }} /><span className="spm-tt"><b>{cur.title}</b><small>{cur.artist}</small></span>
            <button className={"spm-ic" + (isLiked(cur) ? " liked" : "")} onClick={() => like(cur)} aria-label="Like"><Svg html={isLiked(cur) ? I.heartOn : I.heart} /></button></>
            : <span className="spm-tt"><small>Pick a song to play</small></span>}
        </div>
        <div className="spm-ctl">
          <div>
            <button onClick={prev} aria-label="Previous"><Svg html={I.prev} /></button>
            <button className="spm-pp" onClick={toggle} aria-label={st.playing ? "Pause" : "Play"}><Svg html={st.playing ? I.pause : I.play} /></button>
            <button onClick={next} aria-label="Next"><Svg html={I.next} /></button>
          </div>
          <div className="spm-prog">
            <small>{mmss(st.t)}</small>
            <input type="range" min="0" max={st.d || 30} step="0.1" value={Math.min(st.t, st.d || 30)} disabled={!cur} aria-label="Seek"
              onChange={(e) => { if (audio.current) audio.current.currentTime = +e.target.value; }} style={{ "--p": ((st.t / (st.d || 30)) * 100 || 0) + "%" }} />
            <small>{mmss(st.d)}</small>
          </div>
        </div>
        <div className="spm-right">
          {cur && <a className="spm-full" href={spotifyLink(cur)} target="_blank" rel="noopener noreferrer" title="Previews are 30 seconds. Open the full song in Spotify.">Full song <Svg html={SVG.ext} /></a>}
          <button className="spm-ic" onClick={() => { const v = +os.prefs.volume || 0; if (v > 0) os.setPref("volPrev", v); os.setPref("volume", v > 0 ? 0 : os.prefs.volPrev || 0.6); }} aria-label="Mute"><Svg html={I.vol(+os.prefs.volume || 0)} /></button>
          <input type="range" min="0" max="1" step="0.05" value={+os.prefs.volume || 0} onChange={(e) => os.setPref("volume", +e.target.value)} aria-label="Volume" style={{ "--p": (+os.prefs.volume || 0) * 100 + "%" }} />
        </div>
      </footer>
      {(adding || naming) && (
        <div className="spm-modal" onPointerDown={(e) => { if (e.target === e.currentTarget) { setAdding(null); setNaming(null); } }}>
          {naming ? (
            <form className="spm-sheet" onSubmit={(e) => { e.preventDefault(); savePlaylist(); }}>
              <b>{naming.id ? "Rename playlist" : "Create playlist"}</b>
              <input autoFocus value={naming.name} maxLength={60} placeholder={`My Playlist #${lib.playlists.length + 1}`} onChange={(e) => setNaming((n) => ({ ...n, name: e.target.value }))} aria-label="Playlist name" />
              <div className="spm-sheet-b"><button type="button" className="spm-link" onClick={() => setNaming(null)}>Cancel</button><button className="spm-pill">{naming.id ? "Save" : "Create"}</button></div>
            </form>
          ) : (
            <div className="spm-sheet">
              <b>Add “{adding.title}” to…</b>
              <button className="spm-opt new" onClick={() => setNaming({ name: "", track: adding })}>+ New playlist</button>
              {lib.playlists.map((p) => {
                const has = p.tracks.some((x) => x.id === adding.id);
                return <button key={p.id} className="spm-opt" disabled={has} onClick={() => addTo(p.id, adding)}>{p.name}<small>{has ? "Already added" : songs(p.tracks.length)}</small></button>;
              })}
              <div className="spm-sheet-b"><button className="spm-link" onClick={() => setAdding(null)}>Cancel</button></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
