import { useRef, useState } from "react";
import { useKeys } from "./ui";

const OPS = { "+": (a, b) => a + b, "−": (a, b) => a - b, "×": (a, b) => a * b, "÷": (a, b) => (b === 0 ? NaN : a / b) };
const KEY_OP = { "+": "+", "-": "−", "*": "×", x: "×", X: "×", "/": "÷" };
const MAX_DIGITS = 9;

/** Number → display string (up to 9 significant digits, exponent when huge or tiny). */
function fmtNum(n) {
  if (!Number.isFinite(n)) return "Error";
  if (n === 0) return "0";
  const a = Math.abs(n);
  if (a >= 1e9 || a < 1e-8) return n.toExponential(5).replace(/\.?0+e/, "e").replace("e+", "e");
  return String(+n.toPrecision(MAX_DIGITS));
}
/** Raw entry "1234.5" → "1,234.5" (keeps a trailing "." or zeros while typing). */
function pretty(s) {
  if (s === "Error" || /e/.test(s)) return s;
  const neg = s.startsWith("-");
  const [i, f] = (neg ? s.slice(1) : s).split(".");
  const int = Number(i || 0).toLocaleString("en-US");
  return (neg ? "-" : "") + int + (f !== undefined ? "." + f : "");
}

const KEYS = [
  ["clear", "fn"], ["±", "fn"], ["%", "fn"], ["÷", "op"],
  ["7"], ["8"], ["9"], ["×", "op"],
  ["4"], ["5"], ["6"], ["−", "op"],
  ["1"], ["2"], ["3"], ["+", "op"],
  ["0", "zero"], ["."], ["=", "op eq"],
];

export default function Calculator() {
  const [s, setS] = useState({ cur: "0", prev: null, op: null, fresh: true, repeat: null });
  const [pressed, setPressed] = useState(null);
  const flashT = useRef(0);
  const flash = (k) => { setPressed(k); clearTimeout(flashT.current); flashT.current = setTimeout(() => setPressed(null), 120); };

  const err = s.cur === "Error";
  const canClear = !err && !s.fresh && s.cur !== "0";

  function press(k) {
    setS((st) => {
      const e = st.cur === "Error";
      if (/^[0-9]$/.test(k)) {
        if (st.fresh || e) return { ...st, cur: k, fresh: false, ...(e ? { prev: null, op: null } : {}) };
        if (st.cur.replace(/[-.]/g, "").length >= MAX_DIGITS) return st;
        return { ...st, cur: st.cur === "0" ? k : st.cur === "-0" ? "-" + k : st.cur + k };
      }
      if (k === ".") {
        if (st.fresh || e) return { ...st, cur: "0.", fresh: false };
        return st.cur.includes(".") ? st : { ...st, cur: st.cur + "." };
      }
      if (e && k !== "clear") return st;
      if (OPS[k]) {
        if (st.op && !st.fresh) {
          const r = OPS[st.op](st.prev, parseFloat(st.cur));
          const out = fmtNum(r);
          return { ...st, cur: out, prev: out === "Error" ? null : parseFloat(out), op: out === "Error" ? null : k, fresh: true, repeat: null };
        }
        return { ...st, prev: parseFloat(st.cur), op: k, fresh: true, repeat: null };
      }
      if (k === "=") {
        if (st.op) {
          const b = st.fresh ? st.prev : parseFloat(st.cur);
          const out = fmtNum(OPS[st.op](st.prev, b));
          return { cur: out, prev: null, op: null, fresh: true, repeat: out === "Error" ? null : { op: st.op, b } };
        }
        if (st.repeat) return { ...st, cur: fmtNum(OPS[st.repeat.op](parseFloat(st.cur), st.repeat.b)), fresh: true };
        return { ...st, fresh: true };
      }
      if (k === "clear") {
        if (!e && !st.fresh && st.cur !== "0") return { ...st, cur: "0", fresh: true };
        return { cur: "0", prev: null, op: null, fresh: true, repeat: null };
      }
      if (k === "±") {
        if (st.fresh && st.op) return { ...st, cur: "-0", fresh: false };
        return { ...st, cur: st.cur.startsWith("-") ? st.cur.slice(1) : "-" + st.cur };
      }
      if (k === "%") {
        const v = parseFloat(st.cur);
        const pct = st.op === "+" || st.op === "−" ? (st.prev * v) / 100 : v / 100;
        return { ...st, cur: fmtNum(pct), fresh: false };
      }
      if (k === "back") {
        if (st.fresh) return st;
        const c = st.cur.slice(0, -1);
        return { ...st, cur: c === "" || c === "-" ? "0" : c };
      }
      return st;
    });
  }

  useKeys((e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    let k = null;
    if (/^[0-9]$/.test(e.key)) k = e.key;
    else if (e.key === "." || e.key === ",") k = ".";
    else if (KEY_OP[e.key]) k = KEY_OP[e.key];
    else if (e.key === "Enter" || e.key === "=") k = "=";
    else if (e.key === "Escape") k = "clear";
    else if (e.key === "Delete") k = canClear ? "clear" : null;
    else if (e.key === "Backspace") k = "back";
    else if (e.key === "%") k = "%";
    if (!k) return;
    e.preventDefault();
    press(k);
    flash(k === "back" ? null : k);
  });

  const text = pretty(s.cur);
  const len = text.length;
  const fs = len <= 7 ? 54 : len <= 9 ? 44 : len <= 11 ? 36 : 30;

  return (
    <div className="main st st-calc">
      <div className="st-calc-disp" aria-live="polite">
        <div className="st-calc-expr">{s.op && s.prev != null ? `${pretty(fmtNum(s.prev))} ${s.op}` : "\u00a0"}</div>
        <div className="st-calc-val" style={{ fontSize: fs }} title={s.cur}>{text}</div>
      </div>
      <div className="st-calc-keys">
        {KEYS.map(([k, cls = ""]) => {
          const label = k === "clear" ? (canClear ? "C" : "AC") : k;
          const sel = OPS[k] && s.op === k && s.fresh && !err;
          return (
            <button key={k} className={["st-ck", ...cls.split(" ").filter(Boolean).map((c) => "st-ck-" + c), sel && "st-ck-sel", pressed === k && "st-ck-down"].filter(Boolean).join(" ")}
              onClick={() => press(k)} aria-label={k === "clear" ? (canClear ? "Clear" : "All clear") : k === "±" ? "Change sign" : k}>
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
