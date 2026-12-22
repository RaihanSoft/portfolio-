import { useState } from "react";
import { store } from "../../lib/util";
import { Ico } from "./ui";

// Each unit: [id, label, factor to the category's base unit]. Temperature uses formulas.
const CATS = {
  length: { name: "Length", d: "M3 8h18v8H3zM7 8v3M11 8v4M15 8v3M19 8v4", units: [
    ["mm", "Millimetres", 0.001], ["cm", "Centimetres", 0.01], ["m", "Metres", 1], ["km", "Kilometres", 1000],
    ["in", "Inches", 0.0254], ["ft", "Feet", 0.3048], ["yd", "Yards", 0.9144], ["mi", "Miles", 1609.344], ["nmi", "Nautical miles", 1852]] },
  weight: { name: "Weight", d: "M6 9h12l2 11H4zM9.5 9a2.5 2.5 0 1 1 5 0", units: [
    ["mg", "Milligrams", 1e-6], ["g", "Grams", 0.001], ["kg", "Kilograms", 1], ["t", "Tonnes", 1000],
    ["oz", "Ounces", 0.028349523125], ["lb", "Pounds", 0.45359237], ["st", "Stones", 6.35029318]] },
  temp: { name: "Temperature", d: "M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0z", units: [["c", "Celsius"], ["f", "Fahrenheit"], ["k", "Kelvin"]] },
  area: { name: "Area", d: "M4 4h16v16H4zM4 12h16M12 4v16", units: [
    ["cm2", "Square centimetres", 1e-4], ["m2", "Square metres", 1], ["ha", "Hectares", 1e4], ["km2", "Square kilometres", 1e6],
    ["in2", "Square inches", 0.00064516], ["ft2", "Square feet", 0.09290304], ["yd2", "Square yards", 0.83612736],
    ["ac", "Acres", 4046.8564224], ["mi2", "Square miles", 2589988.110336]] },
  volume: { name: "Volume", d: "M7 3h10M8 3v4l-3 4v9h14v-9l-3-4V3M5 13h14", units: [
    ["ml", "Millilitres", 0.001], ["l", "Litres", 1], ["m3", "Cubic metres", 1000], ["tsp", "Teaspoons (US)", 0.00492892159375],
    ["tbsp", "Tablespoons (US)", 0.01478676478125], ["floz", "Fluid ounces (US)", 0.0295735295625], ["cup", "Cups (US)", 0.2365882365],
    ["pt", "Pints (US)", 0.473176473], ["qt", "Quarts (US)", 0.946352946], ["gal", "Gallons (US)", 3.785411784], ["galuk", "Gallons (UK)", 4.54609]] },
  speed: { name: "Speed", d: "M4 16a8 8 0 1 1 16 0M12 16l4-5", units: [
    ["ms", "Metres per second", 1], ["kmh", "Kilometres per hour", 1 / 3.6], ["mph", "Miles per hour", 0.44704],
    ["kn", "Knots", 1852 / 3600], ["fts", "Feet per second", 0.3048]] },
  time: { name: "Time", d: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2", units: [
    ["ms", "Milliseconds", 0.001], ["s", "Seconds", 1], ["min", "Minutes", 60], ["h", "Hours", 3600], ["d", "Days", 86400],
    ["wk", "Weeks", 604800], ["mo", "Months", 2629746], ["yr", "Years", 31556952]] },
  data: { name: "Data", d: "M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3v12c0 1.7-3.1 3-7 3s-7-1.3-7-3zM5 6c0 1.7 3.1 3 7 3s7-1.3 7-3M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3", units: [
    ["bit", "Bits", 0.125], ["B", "Bytes", 1], ["KB", "Kilobytes", 1e3], ["MB", "Megabytes", 1e6], ["GB", "Gigabytes", 1e9],
    ["TB", "Terabytes", 1e12], ["KiB", "Kibibytes", 1024], ["MiB", "Mebibytes", 1048576], ["GiB", "Gibibytes", 1073741824], ["TiB", "Tebibytes", 2 ** 40]] },
};
const DEFAULTS = { length: ["km", "mi"], weight: ["kg", "lb"], temp: ["c", "f"], area: ["m2", "ft2"], volume: ["l", "gal"], speed: ["kmh", "mph"], time: ["h", "min"], data: ["GB", "MB"] };
const TEMP = { c: [(v) => v, (v) => v], f: [(v) => ((v - 32) * 5) / 9, (v) => (v * 9) / 5 + 32], k: [(v) => v - 273.15, (v) => v + 273.15] };

function convert(cat, v, from, to) {
  if (cat === "temp") return TEMP[to][1](TEMP[from][0](v));
  const u = CATS[cat].units;
  return (v * u.find((x) => x[0] === from)[2]) / u.find((x) => x[0] === to)[2];
}
function fmt(n) {
  if (!Number.isFinite(n)) return "";
  if (n === 0) return "0";
  const a = Math.abs(n);
  if (a >= 1e15 || a < 1e-9) return n.toExponential(6).replace(/\.?0+e/, "e");
  return String(+n.toPrecision(10));
}
const pretty = (s) => { const n = parseFloat(s); return Number.isFinite(n) && !/e/.test(s) ? n.toLocaleString(undefined, { maximumFractionDigits: 10 }) : s; };
const sym = (cat, id) => (cat === "temp" ? (id === "k" ? "K" : "°" + id.toUpperCase()) : id.replace(/2$/, "²").replace(/3$/, "³"));

export default function Converter() {
  const saved = store.get("app.converter.state", {});
  const [cat, setCat] = useState(CATS[saved.cat] ? saved.cat : "length");
  const [pairs, setPairs] = useState(() => ({ ...DEFAULTS, ...(saved.pairs || {}) }));
  const [val, setVal] = useState({ side: "a", text: "1" }); // which field the user typed in
  const [a, b] = pairs[cat];

  const persist = (c, p) => store.set("app.converter.state", { cat: c, pairs: p });
  const pickCat = (c) => { setCat(c); persist(c, pairs); };
  const setUnit = (side, u) => {
    const p = { ...pairs, [cat]: side === "a" ? [u, b] : [a, u] };
    setPairs(p); persist(cat, p);
  };
  const swap = () => {
    const p = { ...pairs, [cat]: [b, a] };
    setPairs(p); persist(cat, p);
    setVal((v) => ({ side: v.side === "a" ? "b" : "a", text: v.text }));
  };

  const n = parseFloat(val.text);
  const ok = Number.isFinite(n);
  const aVal = val.side === "a" ? val.text : ok ? fmt(convert(cat, n, b, a)) : "";
  const bVal = val.side === "b" ? val.text : ok ? fmt(convert(cat, n, a, b)) : "";
  const aNum = parseFloat(aVal);
  const units = CATS[cat].units;
  const one = fmt(convert(cat, 1, a, b));

  const field = (side, unit, text) => (
    <div className={"st-conv-field" + (val.side === side ? " st-on" : "")}>
      <input className="st-conv-num selectable" inputMode="decimal" value={text} onChange={(e) => setVal({ side, text: e.target.value.replace(/[^0-9eE.+-]/g, "") })}
        onFocus={(e) => e.target.select()} aria-label={`Value in ${units.find((u) => u[0] === unit)[1]}`} placeholder="0" />
      <select className="st-input" value={unit} onChange={(e) => setUnit(side, e.target.value)} aria-label={side === "a" ? "From unit" : "To unit"}>
        {units.map(([id, name]) => <option key={id} value={id}>{name} ({sym(cat, id)})</option>)}
      </select>
    </div>
  );

  return (
    <div className="main st st-conv">
      <aside className="st-side st-conv-side">
        {Object.entries(CATS).map(([id, c]) => (
          <button key={id} className={"st-side-item" + (cat === id ? " st-on" : "")} onClick={() => pickCat(id)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={c.d} /></svg>
            <span>{c.name}</span>
          </button>
        ))}
      </aside>
      <section className="st-conv-main st-scroll">
        <h2>{CATS[cat].name}</h2>
        <div className="st-conv-pair">
          {field("a", a, aVal)}
          <button className="st-conv-swap" onClick={swap} aria-label="Swap units" title="Swap units"><Ico n="swap" size={18} /></button>
          {field("b", b, bVal)}
        </div>
        <p className="st-conv-rate">1 {sym(cat, a)} = {pretty(one)} {sym(cat, b)}</p>
        <h4 className="st-h4">{ok ? `${pretty(aVal)} ${sym(cat, a)} in every unit` : "Every unit"}</h4>
        <div className="st-conv-table">
          {units.filter(([id]) => id !== a).map(([id, name]) => (
            <button key={id} className={"st-conv-row" + (id === b ? " st-on" : "")} onClick={() => setUnit("b", id)}>
              <span>{name}</span>
              <b className="selectable">{Number.isFinite(aNum) ? pretty(fmt(convert(cat, aNum, a, id))) : "—"} <em>{sym(cat, id)}</em></b>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
