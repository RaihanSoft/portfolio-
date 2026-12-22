import { useEffect, useRef, useState } from "react";
import { store } from "../../lib/util";
import { useOS } from "../../os/OS";
import { Offline } from "../Web";
import { Ico, Seg, getJSON, timeAgo } from "./ui";

const API = "https://hn.algolia.com/api/v1/";
const weekAgo = () => Math.floor(Date.now() / 1000) - 7 * 86400;
const FEEDS = {
  top: () => `${API}search?tags=front_page&hitsPerPage=40`,
  new: () => `${API}search_by_date?tags=story&hitsPerPage=40`,
  ask: () => `${API}search?tags=ask_hn&numericFilters=created_at_i%3E${weekAgo()}&hitsPerPage=40`,
  show: () => `${API}search?tags=show_hn&numericFilters=created_at_i%3E${weekAgo()}&hitsPerPage=40`,
};
const TABS = [["top", "Top"], ["new", "Latest"], ["ask", "Ask HN"], ["show", "Show HN"]];
const itemURL = (id) => `https://news.ycombinator.com/item?id=${id}`;
const openTab = (url) => window.open(url, "_blank", "noopener");
const domain = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };

export default function News() {
  const os = useOS();
  const online = os?.prefs?.wifi !== false;
  const [tab, setTab] = useState(() => store.get("app.news.tab", "top"));
  const [q, setQ] = useState("");
  const [query, setQuery] = useState(""); // submitted search
  const [st, setSt] = useState({ status: "loading", items: [], error: "", at: 0 });
  const [nonce, setNonce] = useState(0);
  const scroller = useRef(null);

  useEffect(() => {
    if (!online) return;
    const ctl = new AbortController();
    const url = query ? `${API}search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=40` : FEEDS[tab]();
    setSt((s) => ({ ...s, status: "loading", error: "" }));
    getJSON(url, { signal: ctl.signal }).then((j) => {
      const items = (j?.hits || []).filter((h) => h.title || h.story_title).map((h) => ({
        id: h.objectID, title: h.title || h.story_title, url: h.url || h.story_url || "", points: h.points || 0,
        author: h.author, comments: h.num_comments || 0, at: (h.created_at_i || 0) * 1000,
      }));
      setSt({ status: "ok", items, error: "", at: Date.now() });
      scroller.current?.scrollTo(0, 0);
    }).catch((e) => { if (!e.aborted) setSt((s) => ({ ...s, status: "error", error: e.message })); });
    return () => ctl.abort();
  }, [tab, query, nonce, online]);

  if (!online) return <div className="main st st-news st-plain"><Offline /></div>;

  const pick = (t) => { setTab(t); store.set("app.news.tab", t); setQuery(""); setQ(""); };
  const search = (e) => { e.preventDefault(); setQuery(q.trim()); };
  const loading = st.status === "loading";

  return (
    <div className="main st st-news">
      <div className="st-tb">
        <div className="st-news-brand"><i>Y</i><b>{query ? "Search" : "Hacker News"}</b></div>
        <div className="st-grow" />
        <form className="st-search st-news-search" onSubmit={search}>
          <Ico n="search" size={14} />
          <input placeholder="Search stories" value={q} onChange={(e) => { setQ(e.target.value); if (!e.target.value && query) setQuery(""); }} aria-label="Search stories" />
          {q && <button type="button" className="st-clear" onClick={() => { setQ(""); setQuery(""); }} aria-label="Clear search"><Ico n="x" size={11} sw={2.6} /></button>}
        </form>
        <button className={"st-ibtn" + (loading ? " st-spinning" : "")} onClick={() => setNonce((n) => n + 1)} disabled={loading} title="Refresh" aria-label="Refresh"><Ico n="refresh" /></button>
      </div>
      <div className="st-tb st-sub">
        {query ? <span className="st-muted">Results for “{query}” · <button className="st-link" onClick={() => { setQ(""); setQuery(""); }}>Back to {TABS.find(([t]) => t === tab)[1]}</button></span>
          : <Seg value={tab} onChange={pick} label="Feed" options={TABS} />}
        <div className="st-grow" />
        {st.at > 0 && !loading && <span className="st-muted st-small">Updated {timeAgo(st.at)}</span>}
      </div>
      <div className="st-scroll st-news-list" ref={scroller}>
        {st.status === "error" && !st.items.length ? (
          <div className="st-empty"><b>Couldn't load stories</b><span>{st.error}</span><button className="st-btn st-sm" onClick={() => setNonce((n) => n + 1)}>Try Again</button></div>
        ) : loading && !st.items.length ? (
          Array.from({ length: 8 }, (_, i) => <div key={i} className="st-story st-skel"><span className="st-rank" /><div><i /><i /></div></div>)
        ) : st.items.length === 0 ? (
          <div className="st-empty"><b>No stories found</b><span>Try a different search.</span></div>
        ) : (
          <>
            {st.status === "error" && <div className="st-banner">Couldn't refresh — {st.error}</div>}
            {st.items.map((it, i) => (
              <article key={it.id} className={"st-story" + (loading ? " st-dim" : "")}>
                <span className="st-rank">{i + 1}</span>
                <div className="st-story-main">
                  <button className="st-story-title" onClick={() => openTab(it.url || itemURL(it.id))}>
                    {it.title}
                    {it.url && <em>{domain(it.url)}</em>}
                  </button>
                  <div className="st-story-meta">
                    <span className="st-pts"><Ico n="up" size={11} sw={2.6} />{it.points}</span>
                    <span>by {it.author}</span>
                    <span>{timeAgo(it.at)}</span>
                    <button className="st-link" onClick={() => openTab(itemURL(it.id))}><Ico n="chat" size={12} /> {it.comments} {it.comments === 1 ? "comment" : "comments"}</button>
                  </div>
                </div>
              </article>
            ))}
            <p className="st-news-foot">Stories from Hacker News via the Algolia HN Search API.</p>
          </>
        )}
      </div>
    </div>
  );
}
