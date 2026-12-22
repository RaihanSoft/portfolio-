import { useEffect, useRef, useState } from "react";
import { store } from "../../lib/util";
import { Ico, uid } from "./ui";

const KEY = "app.stickies.notes";
const COLORS = [
  ["yellow", "Yellow"], ["blue", "Blue"], ["green", "Green"], ["pink", "Pink"], ["purple", "Purple"], ["grey", "Grey"],
];
const SEED = [
  { id: "s1", color: "yellow", text: "Welcome to Stickies!\n\nClick a note to type. Pick a colour at the bottom of a note, or add a new one with +.", at: 0 },
  { id: "s2", color: "blue", text: "Ideas\n• Learn a new keyboard shortcut\n• Try the 2048 game", at: 0 },
];

export default function Stickies() {
  const [notes, setNotes] = useState(() => { const n = store.get(KEY, null); return Array.isArray(n) ? n : SEED; });
  const [focus, setFocus] = useState(null);
  const refs = useRef({});
  const saveT = useRef(0);

  // Save shortly after typing stops (and right away when the app goes away).
  const latest = useRef(notes);
  latest.current = notes;
  useEffect(() => {
    clearTimeout(saveT.current);
    saveT.current = setTimeout(() => store.set(KEY, notes), 300);
  }, [notes]);
  useEffect(() => () => { clearTimeout(saveT.current); store.set(KEY, latest.current); }, []);

  const patch = (id, p) => setNotes((ns) => ns.map((n) => (n.id === id ? { ...n, ...p, at: Date.now() } : n)));
  const add = () => {
    const id = uid();
    const last = notes[0]?.color;
    const color = COLORS[(COLORS.findIndex(([c]) => c === last) + 1) % COLORS.length][0];
    setNotes((ns) => [{ id, color, text: "", at: Date.now() }, ...ns]);
    setTimeout(() => refs.current[id]?.focus(), 30);
  };
  const del = (id) => setNotes((ns) => ns.filter((n) => n.id !== id));

  return (
    <div className="main st st-stk">
      <div className="st-tb">
        <h2 className="st-title">Stickies</h2>
        <span className="st-muted">{notes.length} {notes.length === 1 ? "note" : "notes"}</span>
        <div className="st-grow" />
        <button className="st-btn st-sm" onClick={add}><Ico n="plus" size={14} /> New Note</button>
      </div>
      <div className="st-scroll">
        {notes.length === 0 ? (
          <div className="st-empty"><b>No notes</b><span>Jot something down on a sticky note.</span><button className="st-btn st-sm" onClick={add}>New Note</button></div>
        ) : (
          <div className="st-stk-grid">
            {notes.map((n) => (
              <div key={n.id} className={`st-note st-c-${n.color}` + (focus === n.id ? " st-focus" : "")}>
                <div className="st-note-bar">
                  <button className="st-note-x" onClick={() => del(n.id)} aria-label="Delete note" title="Delete note"><Ico n="x" size={10} sw={2.8} /></button>
                  <span>{n.at ? new Date(n.at).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : ""}</span>
                </div>
                <textarea ref={(el) => { refs.current[n.id] = el; }} className="selectable" value={n.text} placeholder="Type a note…" spellCheck="false"
                  onChange={(e) => patch(n.id, { text: e.target.value })} onFocus={() => setFocus(n.id)} onBlur={() => setFocus(null)} aria-label="Note" />
                <div className="st-note-colors" role="radiogroup" aria-label="Note colour">
                  {COLORS.map(([c, name]) => (
                    <button key={c} role="radio" aria-checked={n.color === c} aria-label={name} title={name} className={`st-c-${c}` + (n.color === c ? " st-on" : "")}
                      onMouseDown={(e) => e.preventDefault()} onClick={() => setNotes((ns) => ns.map((x) => (x.id === n.id ? { ...x, color: c } : x)))} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
