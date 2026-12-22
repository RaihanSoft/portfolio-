import { useEffect, useRef, useState } from "react";
import { store } from "../../lib/util";
import { useOS } from "../../os/OS";
import { useWin } from "../../os/Window";
import { Offline } from "../Web";
import { Ico, getJSON } from "./ui";

const RKEY = "app.dictionary.recent";
const SUGGEST = ["serendipity", "ephemeral", "petrichor", "eloquent", "luminous", "resilience", "wanderlust", "quixotic"];
const cache = new Map();

/** Merge the API's entries (one per etymology) into one view of the word. */
function shape(entries) {
  const first = entries[0];
  const phon = entries.flatMap((e) => e.phonetics || []);
  const audio = (phon.find((p) => p.audio && /-us\.mp3$/.test(p.audio)) || phon.find((p) => p.audio))?.audio || "";
  const text = first.phonetic || phon.find((p) => p.text)?.text || "";
  const byPos = new Map();
  for (const e of entries) for (const m of e.meanings || []) {
    const cur = byPos.get(m.partOfSpeech) || { pos: m.partOfSpeech, defs: [], syn: new Set(), ant: new Set() };
    (m.definitions || []).forEach((d) => { cur.defs.push(d); (d.synonyms || []).forEach((x) => cur.syn.add(x)); (d.antonyms || []).forEach((x) => cur.ant.add(x)); });
    (m.synonyms || []).forEach((x) => cur.syn.add(x));
    (m.antonyms || []).forEach((x) => cur.ant.add(x));
    byPos.set(m.partOfSpeech, cur);
  }
  const sources = [...new Set(entries.flatMap((e) => e.sourceUrls || []))];
  return { word: first.word, text, audio, meanings: [...byPos.values()].map((m) => ({ ...m, syn: [...m.syn].slice(0, 14), ant: [...m.ant].slice(0, 10) })), sources };
}

export default function Dictionary() {
  const os = useOS();
  const win = useWin();
  const online = os?.prefs?.wifi !== false;
  const [q, setQ] = useState("");
  const [st, setSt] = useState({ status: "idle", word: "", data: null, error: "" });
  const [recent, setRecent] = useState(() => store.get(RKEY, []));
  const [hist, setHist] = useState([]); // words visited this session, for Back
  const ctl = useRef(null);
  const audio = useRef(null);
  const scroller = useRef(null);
  const input = useRef(null);

  useEffect(() => { win?.setTitle?.(st.data ? `Dictionary — ${st.data.word}` : "Dictionary"); }, [st.data, win]);
  useEffect(() => () => { ctl.current?.abort(); audio.current?.pause(); }, []);

  async function look(word, { push = true } = {}) {
    const w = String(word || "").trim().toLowerCase();
    if (!w) return;
    setQ(w);
    if (push && st.data) setHist((h) => [...h, st.data.word].slice(-30));
    ctl.current?.abort();
    scroller.current?.scrollTo(0, 0);
    const save = (wd) => { const r = [wd, ...recent.filter((x) => x !== wd)].slice(0, 12); setRecent(r); store.set(RKEY, r); };
    if (cache.has(w)) { const data = cache.get(w); setSt({ status: "ok", word: w, data, error: "" }); save(data.word); return; }
    const c = (ctl.current = new AbortController());
    setSt({ status: "loading", word: w, data: null, error: "" });
    try {
      const j = await getJSON(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`, { signal: c.signal });
      if (!Array.isArray(j) || !j.length) throw Object.assign(new Error("No definitions found."), { status: 404 });
      const data = shape(j);
      cache.set(w, data);
      setSt({ status: "ok", word: w, data, error: "" });
      save(data.word);
    } catch (e) {
      if (e.aborted) return;
      setSt({ status: e.status === 404 ? "none" : "error", word: w, data: null, error: e.status === 404 ? (e.body?.message || "We couldn't find a definition for that word.") : e.message });
    }
  }
  function back() {
    const prev = hist[hist.length - 1];
    if (!prev) return;
    setHist((h) => h.slice(0, -1));
    look(prev, { push: false });
  }
  function play() {
    if (!st.data?.audio) return;
    audio.current?.pause();
    const a = (audio.current = new Audio(st.data.audio));
    a.volume = Math.max(0, Math.min(1, os?.prefs?.volume ?? 1));
    a.play().catch(() => {});
  }
  const home = () => { setSt({ status: "idle", word: "", data: null, error: "" }); setQ(""); setHist([]); input.current?.focus(); };

  if (!online) return <div className="main st st-dict st-plain"><Offline /></div>;
  const d = st.data;

  return (
    <div className="main st st-dict">
      <div className="st-tb">
        <button className="st-ibtn" onClick={back} disabled={!hist.length} aria-label="Back" title="Back"><Ico n="left" /></button>
        <form className="st-search st-grow" onSubmit={(e) => { e.preventDefault(); look(q); }}>
          <Ico n="search" size={14} />
          <input ref={input} placeholder="Look up a word" value={q} onChange={(e) => setQ(e.target.value)} autoCapitalize="off" spellCheck="false" aria-label="Word to look up" />
          {q && <button type="button" className="st-clear" onClick={home} aria-label="Clear"><Ico n="x" size={11} sw={2.6} /></button>}
        </form>
      </div>
      <div className="st-scroll st-dict-body" ref={scroller}>
        {st.status === "idle" && (
          <div className="st-dict-home">
            <h2>Dictionary</h2>
            <p className="st-muted">Type a word above and press Return.</p>
            {recent.length > 0 && (
              <>
                <div className="st-row st-between"><h4 className="st-h4">Recent</h4><button className="st-link" onClick={() => { setRecent([]); store.set(RKEY, []); }}>Clear</button></div>
                <div className="st-chips">{recent.map((w) => <button key={w} className="st-chip" onClick={() => look(w)}>{w}</button>)}</div>
              </>
            )}
            <h4 className="st-h4">Try</h4>
            <div className="st-chips">{SUGGEST.map((w) => <button key={w} className="st-chip" onClick={() => look(w)}>{w}</button>)}</div>
          </div>
        )}
        {st.status === "loading" && <div className="st-empty"><span className="st-spin st-big" /><span>Looking up “{st.word}”…</span></div>}
        {(st.status === "none" || st.status === "error") && (
          <div className="st-empty">
            <b>{st.status === "none" ? `No definitions for “${st.word}”` : "Couldn't look that up"}</b>
            <span>{st.error}</span>
            {st.status === "error" ? <button className="st-btn st-sm" onClick={() => look(st.word, { push: false })}>Try Again</button>
              : <span className="st-muted">Check the spelling, or try another form of the word.</span>}
          </div>
        )}
        {d && (
          <article className="st-dict-entry selectable">
            <header>
              <h1>{d.word}</h1>
              <div className="st-row">
                {d.text && <span className="st-dict-ph">{d.text}</span>}
                {d.audio && <button className="st-ibtn st-dict-play" onClick={play} aria-label="Play pronunciation" title="Play pronunciation"><Ico n="speaker" size={15} /></button>}
              </div>
            </header>
            {d.meanings.map((m) => (
              <section key={m.pos} className="st-dict-pos">
                <h3>{m.pos}</h3>
                <ol>
                  {m.defs.slice(0, 8).map((x, i) => (
                    <li key={i}>
                      <p>{x.definition}</p>
                      {x.example && <p className="st-dict-ex">“{x.example}”</p>}
                    </li>
                  ))}
                </ol>
                {m.syn.length > 0 && (
                  <div className="st-dict-rel"><span>Synonyms</span><div className="st-chips">{m.syn.map((w) => <button key={w} className="st-chip st-link-chip" onClick={() => look(w)}>{w}</button>)}</div></div>
                )}
                {m.ant.length > 0 && (
                  <div className="st-dict-rel"><span>Antonyms</span><div className="st-chips">{m.ant.map((w) => <button key={w} className="st-chip" onClick={() => look(w)}>{w}</button>)}</div></div>
                )}
              </section>
            ))}
            {d.sources.length > 0 && (
              <footer className="st-dict-src">
                Source: {d.sources.map((u, i) => <a key={u} href={u} target="_blank" rel="noopener noreferrer">{i ? ", " : ""}{u.replace(/^https?:\/\/(www\.)?/, "")}</a>)} · Free Dictionary API (CC BY-SA)
              </footer>
            )}
          </article>
        )}
      </div>
    </div>
  );
}
