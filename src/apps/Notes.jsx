import { useEffect, useMemo, useRef, useState } from "react";
import { notes } from "./meta";
import { htmlToText, useIsPhone } from "../lib/util";
import { useBack } from "../os/Window";

export default function Notes({ arg, nonce }) {
  const isPhone = useIsPhone();
  const [cur, setCur] = useState(-1);
  const [q, setQ] = useState("");
  const [detail, setDetail] = useState(false);
  const scroll = useRef(null);
  const texts = useMemo(() => notes.map((n) => htmlToText(n.html)), []);

  const select = (i) => {
    if (!notes[i]) return;
    setCur(i);
    setDetail(true);
    if (scroll.current) scroll.current.scrollTop = 0;
  };

  useEffect(() => {
    if (arg !== undefined && arg !== null) {
      select(typeof arg === "number" ? arg : Math.max(0, notes.findIndex((n) => n.title.toLowerCase().includes(String(arg).toLowerCase()))));
    } else if (!isPhone) select(0);
  }, [nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  useBack(isPhone && detail ? "Notes" : "Home", () => {
    if (isPhone && detail) { setDetail(false); return true; }
    return false;
  });

  const query = q.trim().toLowerCase();
  const idx = notes.map((_, i) => i).filter((i) => !query || (notes[i].title + texts[i]).toLowerCase().includes(query));
  const pinned = idx.filter((i) => notes[i].pinned), rest = idx.filter((i) => !notes[i].pinned);
  const preview = (i) => (texts[i].split("\n").find((l, k) => k > 0 && l.trim()) || "").slice(0, 40);
  const Item = ({ i }) => (
    <button className={"note-item" + (i === cur ? " on" : "")} onClick={() => select(i)}>
      <b>{notes[i].title}</b>
      <small>{notes[i].date || ""} · {preview(i)}</small>
    </button>
  );
  const note = notes[cur];

  return (
    <div className={"split notes" + (detail ? " m-detail" : "")}>
      <aside className="side">
        <input className="notes-search" placeholder="Search" aria-label="Search notes" value={q} onChange={(e) => setQ(e.target.value)} />
        {pinned.length > 0 && <><h6>Pinned</h6>{pinned.map((i) => <Item key={i} i={i} />)}</>}
        {rest.length > 0 && <><h6>Notes</h6>{rest.map((i) => <Item key={i} i={i} />)}</>}
        {!idx.length && <div className="empty">No notes</div>}
      </aside>
      <div className="main">
        <div className="toolbar"><h3>{note?.title}</h3></div>
        <div className="scroll selectable" ref={scroll}>
          <div className="note-date">{note?.date}</div>
          <div className="note-body" dangerouslySetInnerHTML={{ __html: note?.html || "" }} />
        </div>
      </div>
    </div>
  );
}
