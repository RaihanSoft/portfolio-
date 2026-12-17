import SITE from "../content";
import { esc } from "./util";

/** Renders an SVG/HTML string without adding a layout box. */
export const Svg = ({ html }) => <span className="svgw" dangerouslySetInnerHTML={{ __html: html }} />;

export const SVG = {
  x: '<svg viewBox="0 0 8 8"><path d="M1.5 1.5l5 5M6.5 1.5l-5 5" stroke="currentColor" stroke-width="1.2"/></svg>',
  min: '<svg viewBox="0 0 8 8"><path d="M1 4h6" stroke="currentColor" stroke-width="1.3"/></svg>',
  max: '<svg viewBox="0 0 8 8"><path d="M1.5 1.5h3.5l-3.5 3.5zM6.5 6.5H3l3.5-3.5z" fill="currentColor"/></svg>',
  chev: '<svg viewBox="0 0 12 20"><path d="M10 2L2 10l8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chevR: '<svg viewBox="0 0 20 20"><path d="M7 3l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chevL: '<svg viewBox="0 0 20 20"><path d="M13 3l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  brief: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2.5" y="6" width="15" height="10.5" rx="2"/><path d="M7 6V4.5A1.5 1.5 0 0 1 8.5 3h3A1.5 1.5 0 0 1 13 4.5V6M2.5 10.5h15"/></svg>',
  photo: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2.5" y="3.5" width="15" height="13" rx="2"/><circle cx="7" cy="8" r="1.5"/><path d="M3 15l4.5-4.5 3 3 2-2L17 15"/></svg>',
  doc: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 2.5h6.5L15.5 6.5V17.5H5z"/><path d="M11.5 2.5v4h4M7.5 10.5h5M7.5 13.5h5"/></svg>',
  desk: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2.5" y="3.5" width="15" height="10" rx="1.5"/><path d="M7 17h6M10 13.5V17"/></svg>',
  sun: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="10" cy="10" r="3.5"/><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 20 20"><path d="M15.5 12.5A6.5 6.5 0 0 1 7.5 4.5a6.5 6.5 0 1 0 8 8z" fill="currentColor"/></svg>',
  wifi: '<svg viewBox="0 0 20 16"><path d="M10 14.2l2.2-2.6a3.2 3.2 0 0 0-4.4 0zM5.4 9.1a6.8 6.8 0 0 1 9.2 0l1.5-1.7a9.1 9.1 0 0 0-12.2 0zM2.2 5.4a11.6 11.6 0 0 1 15.6 0l1.5-1.7a13.9 13.9 0 0 0-18.6 0z" fill="currentColor"/></svg>',
  battery: '<svg viewBox="0 0 28 14"><rect x="1" y="1.5" width="22" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".55"/><rect x="3" y="3.5" width="15" height="7" rx="1.5" fill="currentColor"/><path d="M25 5v4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".55"/></svg>',
  cc: '<svg viewBox="0 0 20 20"><rect x="2" y="3" width="16" height="5.5" rx="2.75" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="5" cy="5.75" r="1.6" fill="currentColor"/><rect x="2" y="11.5" width="16" height="5.5" rx="2.75" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="15" cy="14.25" r="1.6" fill="currentColor"/></svg>',
  focus: '<svg viewBox="0 0 20 20"><path d="M14 12.5A6 6 0 0 1 7.5 6 6 6 0 1 0 14 12.5z" fill="currentColor"/></svg>',
  search: '<svg viewBox="0 0 20 20"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12.6 12.6l4.4 4.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  send: '<svg viewBox="0 0 16 16"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lock: '<svg width="11" height="12" viewBox="0 0 12 14"><rect x="1" y="6" width="10" height="7.5" rx="1.5" fill="currentColor"/><path d="M3.5 6V4a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  download: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3v10M5.5 8.5L10 13l4.5-4.5M3.5 16.5h13"/></svg>',
  print: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5.5 7.5V3h9v4.5"/><rect x="2.5" y="7.5" width="15" height="7" rx="1.5"/><path d="M5.5 12h9v5h-9z"/></svg>',
  ext: '<svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M11 3h6v6M17 3l-8 8M14.5 11.5v5h-11v-11h5"/></svg>',
};

const PETALS = ["#ff9500", "#ffcc00", "#34c759", "#30b0c7", "#007aff", "#5856d6", "#af52de", "#ff2d55"];
const ICONS = {
  finder: { bg: "linear-gradient(90deg,#7fd3ff 0 50%,#1e8bff 50%)", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="#0b2a55" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12.2 2.5c-1.3 3-1.8 6.2-1.6 9.6h1.6c-.3 2.4-.2 4.7.4 7"/><path d="M7.5 7.5v2.2M16.5 7.5v2.2"/><path d="M6 15.2c3.8 2.4 8.2 2.4 12 0"/></svg>' },
  notes: { bg: "linear-gradient(180deg,#ffd84a 0 27%,#fffef8 27%)", svg: '<svg class="full" viewBox="0 0 60 60"><g stroke="#ddd8c6" stroke-width="1.6"><path d="M9 29h42M9 39h42M9 49h42"/></g></svg>' },
  photos: { bg: "#fff", svg: `<svg class="full" viewBox="0 0 60 60"><g transform="translate(30 30)">${PETALS.map((c, i) => `<ellipse rx="6.5" ry="11" cy="-10.5" fill="${c}" opacity=".82" transform="rotate(${i * 45})"/>`).join("")}</g></svg>` },
  messages: { bg: "linear-gradient(180deg,#67f57e,#0dbd2c)", svg: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M12 3.5c-5.2 0-9 3.3-9 7.4 0 2.3 1.3 4.3 3.3 5.6-.2 1.4-.9 2.6-1.9 3.4 2.2 0 3.9-.8 5-1.9.8.2 1.7.3 2.6.3 5.2 0 9-3.3 9-7.4S17.2 3.5 12 3.5z"/></svg>' },
  mail: { bg: "linear-gradient(180deg,#56b8ff,#0a6cff)", svg: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="2" fill="#fff"/><path d="M3.3 6.6l8.7 6.6 8.7-6.6" fill="none" stroke="#0a6cff" stroke-width="1.4"/></svg>' },
  preview: { bg: "linear-gradient(180deg,#f7f7f9,#d8d8de)", svg: '<svg viewBox="0 0 24 24"><path d="M5.5 2h9L19 6.5V22H5.5z" fill="#fff" stroke="#9a9aa0" stroke-width=".8"/><path d="M14.5 2v4.5H19" fill="#e5e5ea" stroke="#9a9aa0" stroke-width=".8"/><path d="M8.5 11h8M8.5 14h8M8.5 17h5" stroke="#0a84ff" stroke-width="1.4" stroke-linecap="round"/></svg>' },
  safari: { bg: "linear-gradient(180deg,#ffffff,#e6e6eb)", svg: '<svg viewBox="0 0 24 24"><defs><linearGradient id="sfg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fc1ff"/><stop offset="1" stop-color="#1060ff"/></linearGradient></defs><circle cx="12" cy="12" r="11" fill="url(#sfg)"/><g stroke="#fff" stroke-width=".6" opacity=".7">' + Array.from({ length: 24 }, (_, i) => `<path d="M12 1.8v1.6" transform="rotate(${i * 15} 12 12)"/>`).join("") + '</g><path d="M17.5 6.5L13.4 13.4 10.6 10.6z" fill="#ff3b30"/><path d="M6.5 17.5l4.1-6.9 2.8 2.8z" fill="#fff"/></svg>' },
  terminal: { bg: "linear-gradient(180deg,#3d3d40,#1a1a1c)", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7.5l4.5 4.5L5 16.5M12 17h7"/></svg>' },
  snake: { bg: "linear-gradient(180deg,#239447,#0c3d1c)", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="#86ffa5" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18.5h8a3.2 3.2 0 0 0 0-6.4H9a3.2 3.2 0 0 1 0-6.4h8.5"/><circle cx="19.6" cy="5.7" r="1.4" fill="#ff453a" stroke="none"/></svg>' },
  settings: { bg: "linear-gradient(180deg,#a7a7ad,#5e5e63)", svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="#ececf0" stroke-width="3.6" stroke-dasharray="2.75 2.5"/><circle cx="12" cy="12" r="6" fill="#d4d4d9"/><circle cx="12" cy="12" r="2.6" fill="#5e5e63"/></svg>' },
  trash: { bg: "transparent", svg: '<svg class="full" viewBox="0 0 24 24"><path d="M5.5 6.5h13l-1.2 14a1.6 1.6 0 0 1-1.6 1.5H8.3a1.6 1.6 0 0 1-1.6-1.5z" fill="rgba(255,255,255,.78)" stroke="#8e8e93" stroke-width=".5"/><path d="M9 9.5l.5 10M12 9.5v10M15 9.5l-.5 10" stroke="#a1a1a6" stroke-width=".7"/><rect x="4.5" y="4.4" width="15" height="2.3" rx="1" fill="#efeff4" stroke="#8e8e93" stroke-width=".5"/></svg>' },
  about: { bg: "linear-gradient(135deg,#0a84ff,#5e5ce6)", letter: true },
};

const short = SITE.short || SITE.name || "Me";
export const initial = (SITE.initial || short[0] || "M").toUpperCase();

export function iconHTML(key) {
  const ic = ICONS[key];
  if (!ic) return "";
  if (ic.letter) return `<div class="app-icon" style="background:${ic.bg}"><span class="ai-letter">${esc(initial)}</span></div>`;
  return `<div class="app-icon" style="background:${ic.bg}${key === "trash" ? ";box-shadow:none" : ""}">${ic.svg}</div>`;
}
export const AppIcon = ({ id }) => <Svg html={iconHTML(id)} />;

export const FOLDER = '<svg viewBox="0 0 60 50"><path d="M3 8a4 4 0 0 1 4-4h14l5 5h27a4 4 0 0 1 4 4v3H3z" fill="#4ea6ec"/><rect x="3" y="13" width="54" height="34" rx="4" fill="#74bdf6"/><rect x="3" y="13" width="54" height="2.5" fill="#a9d7fb" opacity=".7"/></svg>';
export const docIcon = (label, color) =>
  `<svg viewBox="0 0 48 60"><path d="M4 2h28l12 12v42a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#fff" stroke="#c7c7cc"/><path d="M32 2v12h12" fill="#ececf0" stroke="#c7c7cc"/><path d="M9 20h22M9 25h26M9 30h18" stroke="#d1d1d6" stroke-width="2"/><rect x="8" y="38" width="24" height="11" rx="2" fill="${color}"/><text x="20" y="46.3" font-size="7.5" font-weight="700" fill="#fff" text-anchor="middle" font-family="Inter,Arial,sans-serif">${esc(label)}</text></svg>`;

const LETTER_BG = ["#0a66c2", "#24292f", "#e1306c", "#ea4c89", "#111111", "#ff6a00", "#1db954", "#5e5ce6"];
export function linkColor(name) {
  const known = { linkedin: "#0a66c2", github: "#24292f", instagram: "linear-gradient(45deg,#f9ce34,#ee2a7b,#6228d7)", dribbble: "#ea4c89", x: "#111", twitter: "#1d9bf0", behance: "#1769ff", youtube: "#ff0000", facebook: "#1877f2", medium: "#000", tiktok: "#010101" };
  const k = String(name).toLowerCase();
  if (known[k]) return known[k];
  let n = 0;
  for (const c of k) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return LETTER_BG[n % LETTER_BG.length];
}
export const letterIconHTML = (name, bg) =>
  `<div class="app-icon" style="background:${bg || linkColor(name)}"><span class="ai-letter">${esc(String(name)[0] || "?")}</span></div>`;
export const LetterIcon = ({ name, bg }) => <Svg html={letterIconHTML(name, bg)} />;

export const avatarStyle = () => (SITE.photo ? { backgroundImage: `url('${SITE.photo}')` } : undefined);
export const avatarText = () => (SITE.photo ? "" : initial);

const COVERS = [
  "radial-gradient(at 20% 20%,#ffb199 0,transparent 55%),linear-gradient(135deg,#ff5f6d,#ffc371)",
  "radial-gradient(at 80% 10%,#a1ffce 0,transparent 50%),linear-gradient(135deg,#11998e,#38ef7d)",
  "radial-gradient(at 30% 80%,#f6d365 0,transparent 55%),linear-gradient(135deg,#8e2de2,#4a00e0)",
  "radial-gradient(at 70% 30%,#89f7fe 0,transparent 55%),linear-gradient(135deg,#2193b0,#1e3c72)",
  "radial-gradient(at 20% 30%,#fbc2eb 0,transparent 55%),linear-gradient(135deg,#f857a6,#ff5858)",
  "radial-gradient(at 80% 80%,#ffe259 0,transparent 55%),linear-gradient(135deg,#f7971e,#d4145a)",
  "radial-gradient(at 20% 80%,#c2e9fb 0,transparent 55%),linear-gradient(135deg,#232526,#414345)",
  "radial-gradient(at 60% 20%,#d4fc79 0,transparent 55%),linear-gradient(135deg,#0f9b0f,#000428)",
];
export const coverBg = (p) => (p.image ? `url('${p.image}') center/cover` : COVERS[(p.cover || 0) % COVERS.length]);

export const WALLS = [
  { name: "Midnight", bg: "radial-gradient(at 18% 22%,#ff8a80 0,transparent 42%),radial-gradient(at 82% 28%,#7c4dff 0,transparent 48%),radial-gradient(at 55% 95%,#00b0ff 0,transparent 50%),linear-gradient(140deg,#1a1446,#3b1d5e 55%,#0b1530)" },
  { name: "Ocean", bg: "radial-gradient(at 15% 85%,#00e5ff 0,transparent 45%),radial-gradient(at 85% 15%,#2979ff 0,transparent 50%),linear-gradient(160deg,#0d47a1,#002b5c 60%,#001428)" },
  { name: "Sunrise", bg: "radial-gradient(at 50% 110%,#ffd180 0,transparent 55%),radial-gradient(at 10% 10%,#ff80ab 0,transparent 45%),linear-gradient(180deg,#5e35b1,#d81b60 60%,#ff8f00)" },
  { name: "Aurora", bg: "radial-gradient(at 25% 30%,#69f0ae 0,transparent 40%),radial-gradient(at 75% 40%,#18ffff 0,transparent 40%),radial-gradient(at 50% 0%,#b388ff 0,transparent 45%),linear-gradient(180deg,#00201a,#001b2e 70%,#000)" },
  { name: "Sand", bg: "radial-gradient(at 80% 20%,#fff3e0 0,transparent 50%),radial-gradient(at 15% 80%,#ffab91 0,transparent 50%),linear-gradient(150deg,#ffcc80,#e0a96d 55%,#a1887f)" },
  { name: "Graphite", bg: "radial-gradient(at 30% 20%,#616161 0,transparent 50%),radial-gradient(at 80% 90%,#424242 0,transparent 50%),linear-gradient(160deg,#2b2b2b,#121212)" },
  ...(SITE.wallpapers || []).map((w, i) => ({ name: w.name || "Custom " + (i + 1), bg: `url('${w.url || w}') center/cover` })),
];
