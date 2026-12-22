import { useMemo, useRef, useState } from "react";
import { store, useClock } from "../../lib/util";
import { Ico, dateKey, fromKey, uid } from "./ui";

const KEY = "app.reminders.data";
const COLORS = ["#0a84ff", "#ff3b30", "#ff9f0a", "#34c759", "#af52de", "#ff2d55", "#8e8e93"];
const DEFAULT = { lists: [{ id: "main", name: "Reminders", color: COLORS[0] }], items: [] };
const SMART = [
  { id: "today", name: "Today", color: "#0a84ff", d: "M5 6h14v13H5zM5 10h14M9 3.5v4M15 3.5v4" },
  { id: "scheduled", name: "Scheduled", color: "#ff3b30", d: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4.5l3 2" },
  { id: "all", name: "All", color: "#5e5e63", d: "M4 7h16M4 12h16M4 17h16" },
  { id: "completed", name: "Completed", color: "#8e8e93", d: "M5 12.5l4.5 4.5L19 7.5" },
];

function load() {
  const d = store.get(KEY, null);
  if (!d || !Array.isArray(d.lists) || !d.lists.length || !Array.isArray(d.items)) return DEFAULT;
  return d;
}
function dueLabel(due, today) {
  if (!due) return "";
  const t = fromKey(today), d = fromKey(due);
  const diff = Math.round((d - t) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", ...(d.getFullYear() !== t.getFullYear() ? { year: "numeric" } : {}) });
}

export default function Reminders() {
  const now = useClock(60000);
  const today = dateKey(now);
  const [data, setData] = useState(load);
  const [view, setView] = useState(() => store.get("app.reminders.view", "today"));
  const [showDone, setShowDone] = useState(false);
  const [draft, setDraft] = useState("");
  const [draftDue, setDraftDue] = useState("");
  const [newList, setNewList] = useState(null); // string while naming a new list
  const recent = useRef(new Set()); // ids ticked just now stay visible until the view changes
  const addRef = useRef(null);

  const save = (fn) => setData((d) => { const n = fn(d); store.set(KEY, n); return n; });
  const go = (v) => { setView(v); store.set("app.reminders.view", v); recent.current.clear(); setShowDone(false); };

  const lists = data.lists;
  const list = lists.find((l) => l.id === view);
  const smart = SMART.find((s) => s.id === view);
  const current = list || smart || SMART[0];
  const color = current.color;

  const open = (i) => !i.done;
  const counts = useMemo(() => ({
    today: data.items.filter((i) => open(i) && i.due && i.due <= today).length,
    scheduled: data.items.filter((i) => open(i) && i.due).length,
    all: data.items.filter(open).length,
    completed: data.items.filter((i) => i.done).length,
  }), [data.items, today]);

  let shown;
  if (view === "today") shown = data.items.filter((i) => i.due && i.due <= today && (open(i) || recent.current.has(i.id)));
  else if (view === "scheduled") shown = data.items.filter((i) => i.due && (open(i) || recent.current.has(i.id))).sort((a, b) => a.due.localeCompare(b.due));
  else if (view === "all") shown = data.items.filter((i) => open(i) || recent.current.has(i.id) || showDone);
  else if (view === "completed") shown = data.items.filter((i) => i.done || recent.current.has(i.id)).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  else shown = data.items.filter((i) => i.listId === view && (open(i) || showDone || recent.current.has(i.id)));
  const doneHere = list ? data.items.filter((i) => i.listId === view && i.done).length : view === "all" ? counts.completed : 0;

  const patch = (id, p) => save((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...p } : i)) }));
  const toggle = (it) => {
    recent.current.add(it.id);
    patch(it.id, { done: !it.done, doneAt: it.done ? 0 : Date.now() });
  };
  const del = (id) => save((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) }));

  function add(e) {
    e.preventDefault();
    const t = draft.trim();
    if (!t) return;
    const listId = list ? list.id : lists[0].id;
    const due = draftDue || (view === "today" ? today : "");
    save((d) => ({ ...d, items: [...d.items, { id: uid(), listId, title: t.slice(0, 200), done: false, due, created: Date.now(), doneAt: 0 }] }));
    setDraft("");
    setDraftDue("");
  }
  function createList(e) {
    e.preventDefault();
    const name = (newList || "").trim();
    if (!name) { setNewList(null); return; }
    const l = { id: uid(), name: name.slice(0, 40), color: COLORS[lists.length % COLORS.length] };
    save((d) => ({ ...d, lists: [...d.lists, l] }));
    setNewList(null);
    go(l.id);
  }
  function deleteList(id) {
    if (lists.length < 2) return;
    save((d) => ({ lists: d.lists.filter((l) => l.id !== id), items: d.items.filter((i) => i.listId !== id) }));
    if (view === id) go("today");
  }
  const recolor = (id) => save((d) => ({ ...d, lists: d.lists.map((l) => (l.id === id ? { ...l, color: COLORS[(COLORS.indexOf(l.color) + 1) % COLORS.length] } : l)) }));
  const clearCompleted = () => save((d) => ({ ...d, items: d.items.filter((i) => !i.done) }));

  // Scheduled view is grouped by day.
  const groups = view === "scheduled"
    ? shown.reduce((g, it) => { (g[it.due] = g[it.due] || []).push(it); return g; }, {})
    : null;
  const listName = (id) => lists.find((l) => l.id === id)?.name || "";

  const row = (it) => {
    const over = !it.done && it.due && it.due < today;
    const l = lists.find((x) => x.id === it.listId);
    return (
      <div key={it.id} className={"st-rem" + (it.done ? " st-done" : "")}>
        <button className="st-check" style={{ "--c": l?.color || color }} onClick={() => toggle(it)} aria-label={it.done ? "Mark as not done" : "Mark as done"} aria-pressed={it.done}>
          {it.done && <Ico n="check" size={11} sw={3} />}
        </button>
        <div className="st-rem-main">
          <input className="st-rem-title" value={it.title} onChange={(e) => patch(it.id, { title: e.target.value })}
            onBlur={(e) => { if (!e.target.value.trim()) del(it.id); }} aria-label="Reminder" />
          <div className="st-rem-meta">
            {!list && <span>{listName(it.listId)}</span>}
            <label className={"st-due" + (over ? " st-over" : "") + (it.due ? " st-has" : "")}>
              {it.due ? dueLabel(it.due, today) : "Add date"}
              <input type="date" value={it.due || ""} onChange={(e) => patch(it.id, { due: e.target.value })} aria-label="Due date" />
            </label>
            {it.due && <button className="st-link" onClick={() => patch(it.id, { due: "" })}>Clear date</button>}
          </div>
        </div>
        <button className="st-x" onClick={() => del(it.id)} aria-label="Delete reminder"><Ico n="x" size={13} /></button>
      </div>
    );
  };

  return (
    <div className="main st st-rems">
      <aside className="st-side">
        <div className="st-smart">
          {SMART.map((s) => (
            <button key={s.id} className={"st-smart-tile" + (view === s.id ? " st-on" : "")} onClick={() => go(s.id)}>
              <i style={{ background: s.color }}><svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={s.d} /></svg></i>
              <b>{counts[s.id]}</b>
              <span>{s.name}</span>
            </button>
          ))}
        </div>
        <h4 className="st-h4">My Lists</h4>
        <div className="st-scroll">
          {lists.map((l) => (
            <div key={l.id} className={"st-side-item" + (view === l.id ? " st-on" : "")} onClick={() => go(l.id)} role="button" tabIndex={0}
              onKeyDown={(e) => { if (e.key === "Enter") go(l.id); }}>
              <i style={{ background: l.color }} onClick={(e) => { e.stopPropagation(); recolor(l.id); }} title="Change colour"><Ico n="flag" size={11} sw={2.4} /></i>
              <span>{l.name}</span>
              <em>{data.items.filter((i) => i.listId === l.id && !i.done).length}</em>
              {lists.length > 1 && <button className="st-x" onClick={(e) => { e.stopPropagation(); deleteList(l.id); }} aria-label={`Delete list ${l.name}`}><Ico n="x" size={12} /></button>}
            </div>
          ))}
          {newList !== null && (
            <form onSubmit={createList} className="st-side-new">
              <input autoFocus className="st-input" placeholder="List name" value={newList} onChange={(e) => setNewList(e.target.value)}
                onBlur={createList} onKeyDown={(e) => { if (e.key === "Escape") setNewList(null); }} aria-label="New list name" />
            </form>
          )}
        </div>
        <button className="st-side-add" onClick={() => setNewList("")}><Ico n="plus" size={14} /> Add List</button>
      </aside>

      <section className="st-rem-pane">
        <header className="st-rem-head" style={{ color }}>
          <h2>{current.name}</h2>
          <b>{view === "completed" ? counts.completed : shown.filter(open).length}</b>
        </header>
        <div className="st-rem-tools">
          {(list || view === "all") && doneHere > 0 && (
            <button className="st-link" onClick={() => setShowDone((v) => !v)}>{showDone ? "Hide" : "Show"} Completed ({doneHere})</button>
          )}
          {view === "completed" && counts.completed > 0 && <button className="st-link" onClick={clearCompleted}>Clear All</button>}
        </div>
        <div className="st-scroll st-rem-list">
          {groups
            ? Object.keys(groups).sort().map((k) => (
              <div key={k}><h4 className={"st-h4" + (k < today ? " st-over" : "")}>{dueLabel(k, today)}</h4>{groups[k].map(row)}</div>
            ))
            : shown.map(row)}
          {shown.length === 0 && (
            <div className="st-empty">
              <b>{view === "completed" ? "No completed reminders" : view === "today" ? "Nothing due today" : "No reminders"}</b>
              {view !== "completed" && <span>Add one below.</span>}
            </div>
          )}
        </div>
        {view !== "completed" && (
          <form className="st-rem-add" onSubmit={add}>
            <span className="st-check st-ghost-check" style={{ "--c": color }} onClick={() => addRef.current?.focus()} />
            <input ref={addRef} className="st-rem-title" placeholder={`New Reminder${list ? "" : " in " + lists[0].name}`} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="New reminder" />
            <label className={"st-due" + (draftDue ? " st-has" : "")}>
              {draftDue ? dueLabel(draftDue, today) : view === "today" ? "Today" : "Date"}
              <input type="date" value={draftDue} onChange={(e) => setDraftDue(e.target.value)} aria-label="Due date for new reminder" />
            </label>
            <button className="st-btn st-sm" disabled={!draft.trim()}>Add</button>
          </form>
        )}
      </section>
    </div>
  );
}
