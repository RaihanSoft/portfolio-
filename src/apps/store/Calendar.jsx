import { useMemo, useRef, useState } from "react";
import { store, useClock } from "../../lib/util";
import { Ico, dateKey, fromKey, uid } from "./ui";

const KEY = "app.calendar.events";
const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** 6×7 grid of dates covering the month (Sunday first). */
function monthGrid(y, m) {
  const first = new Date(y, m, 1);
  const start = new Date(y, m, 1 - first.getDay());
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}
const fmtTime = (t) => {
  if (!t) return "All-day";
  const [h, mi] = t.split(":").map(Number);
  return new Date(2000, 0, 1, h, mi).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
};

export default function Calendar() {
  const now = useClock(60000);
  const todayKey = dateKey(now);
  const [view, setView] = useState(() => ({ y: now.getFullYear(), m: now.getMonth() }));
  const [sel, setSel] = useState(todayKey);
  const [events, setEvents] = useState(() => store.get(KEY, {}));
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const inputRef = useRef(null);

  const save = (next) => { setEvents(next); store.set(KEY, next); };
  const days = useMemo(() => monthGrid(view.y, view.m), [view]);
  const monthName = new Date(view.y, view.m, 1).toLocaleDateString(undefined, { month: "long" });

  const shift = (d) => setView((v) => { const n = new Date(v.y, v.m + d, 1); return { y: n.getFullYear(), m: n.getMonth() }; });
  const goToday = () => { setView({ y: now.getFullYear(), m: now.getMonth() }); setSel(todayKey); };
  function pick(d) {
    setSel(dateKey(d));
    if (d.getMonth() !== view.m) setView({ y: d.getFullYear(), m: d.getMonth() });
  }

  const list = (events[sel] || []).slice().sort((a, b) => (a.time || "").localeCompare(b.time || ""));
  function add(e) {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    save({ ...events, [sel]: [...(events[sel] || []), { id: uid(), title: t.slice(0, 120), time }] });
    setTitle("");
    setTime("");
  }
  function remove(id) {
    const left = (events[sel] || []).filter((ev) => ev.id !== id);
    const next = { ...events };
    if (left.length) next[sel] = left; else delete next[sel];
    save(next);
  }

  const selDate = fromKey(sel);
  const selLabel = selDate.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const upcoming = useMemo(() => Object.keys(events).filter((k) => k >= todayKey).sort().slice(0, 4).flatMap((k) =>
    events[k].map((ev) => ({ ...ev, k }))).slice(0, 5), [events, todayKey]);

  return (
    <div className="main st st-cal">
      <div className="st-tb">
        <h2 className="st-cal-title"><b>{monthName}</b> {view.y}</h2>
        <div className="st-grow" />
        <div className="st-group">
          <button className="st-ibtn" onClick={() => shift(-1)} aria-label="Previous month"><Ico n="left" /></button>
          <button className="st-btn st-ghost st-sm" onClick={goToday}>Today</button>
          <button className="st-ibtn" onClick={() => shift(1)} aria-label="Next month"><Ico n="right" /></button>
        </div>
      </div>
      <div className="st-cal-body">
        <div className="st-cal-month">
          <div className="st-cal-wk">{WEEK.map((w) => <span key={w}>{w}</span>)}</div>
          <div className="st-cal-grid">
            {days.map((d) => {
              const k = dateKey(d);
              const out = d.getMonth() !== view.m;
              const n = (events[k] || []).length;
              const cls = ["st-cal-day", out && "st-out", k === todayKey && "st-today", k === sel && "st-sel", (d.getDay() === 0 || d.getDay() === 6) && "st-wkend"].filter(Boolean).join(" ");
              return (
                <button key={k} className={cls} onClick={() => pick(d)} onDoubleClick={() => { pick(d); setTimeout(() => inputRef.current?.focus(), 0); }}
                  aria-label={d.toDateString() + (n ? `, ${n} event${n > 1 ? "s" : ""}` : "")} aria-pressed={k === sel}>
                  <span className="st-cal-num">{d.getDate()}</span>
                  {n > 0 && (
                    <span className="st-cal-evs">
                      {(events[k] || []).slice(0, 2).map((ev) => <i key={ev.id}>{ev.title}</i>)}
                      {n > 2 && <i className="st-more">+{n - 2} more</i>}
                    </span>
                  )}
                  {n > 0 && <span className="st-dot" />}
                </button>
              );
            })}
          </div>
        </div>
        <aside className="st-cal-side">
          <div className="st-cal-sel">
            <span>{sel === todayKey ? "Today" : selDate.toLocaleDateString(undefined, { weekday: "long" })}</span>
            <b>{selLabel}</b>
          </div>
          <form className="st-cal-add" onSubmit={add}>
            <input ref={inputRef} className="st-input" placeholder="New event" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Event title" />
            <div className="st-row">
              <input className="st-input st-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time (optional)" />
              <button className="st-btn st-sm" disabled={!title.trim()}><Ico n="plus" size={14} /> Add</button>
            </div>
          </form>
          <div className="st-scroll st-cal-list">
            {list.length === 0 ? (
              <p className="st-muted st-pad">No events. {sel === todayKey ? "Enjoy your day!" : ""}</p>
            ) : list.map((ev) => (
              <div key={ev.id} className="st-cal-ev">
                <i />
                <div><b>{ev.title}</b><span>{fmtTime(ev.time)}</span></div>
                <button className="st-x" onClick={() => remove(ev.id)} aria-label={`Delete ${ev.title}`}><Ico n="x" size={13} /></button>
              </div>
            ))}
            {upcoming.length > 0 && (
              <>
                <h4 className="st-h4">Upcoming</h4>
                {upcoming.map((ev) => (
                  <button key={ev.id} className="st-cal-up" onClick={() => pick(fromKey(ev.k))}>
                    <span>{fromKey(ev.k).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                    <b>{ev.title}</b>
                    <em>{ev.time ? fmtTime(ev.time) : ""}</em>
                  </button>
                ))}
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
