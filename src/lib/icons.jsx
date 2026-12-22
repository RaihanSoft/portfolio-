import SITE from "../content";
import { esc } from "./util";
import { GAME_ICONS } from "../apps/games/icons";
import { STORE_ICONS } from "../apps/store/icons";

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
  bt: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6.5l8 7-4 3.5V3l4 3.5-8 7"/></svg>',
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
  safari: { bg: "linear-gradient(180deg,#ffffff,#e6e6eb)", svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#1f8bff"/><path d="M1 12a11 11 0 0 1 22 0z" fill="#3fc1ff" opacity=".55"/><g stroke="#fff" stroke-width=".6" opacity=".7">' + Array.from({ length: 24 }, (_, i) => `<path d="M12 1.8v1.6" transform="rotate(${i * 15} 12 12)"/>`).join("") + '</g><path d="M17.5 6.5L13.4 13.4 10.6 10.6z" fill="#ff3b30"/><path d="M6.5 17.5l4.1-6.9 2.8 2.8z" fill="#fff"/></svg>' },
  terminal: { bg: "linear-gradient(180deg,#3d3d40,#1a1a1c)", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7.5l4.5 4.5L5 16.5M12 17h7"/></svg>' },
  snake: { bg: "linear-gradient(180deg,#239447,#0c3d1c)", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="#86ffa5" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18.5h8a3.2 3.2 0 0 0 0-6.4H9a3.2 3.2 0 0 1 0-6.4h8.5"/><circle cx="19.6" cy="5.7" r="1.4" fill="#ff453a" stroke="none"/></svg>' },
  settings: { bg: "linear-gradient(180deg,#a7a7ad,#5e5e63)", svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="#ececf0" stroke-width="3.6" stroke-dasharray="2.75 2.5"/><circle cx="12" cy="12" r="6" fill="#d4d4d9"/><circle cx="12" cy="12" r="2.6" fill="#5e5e63"/></svg>' },
  trash: { bg: "transparent", svg: '<svg class="full" viewBox="0 0 24 24"><path d="M5.5 6.5h13l-1.2 14a1.6 1.6 0 0 1-1.6 1.5H8.3a1.6 1.6 0 0 1-1.6-1.5z" fill="rgba(255,255,255,.78)" stroke="#8e8e93" stroke-width=".5"/><path d="M9 9.5l.5 10M12 9.5v10M15 9.5l-.5 10" stroke="#a1a1a6" stroke-width=".7"/><rect x="4.5" y="4.4" width="15" height="2.3" rx="1" fill="#efeff4" stroke="#8e8e93" stroke-width=".5"/></svg>' },
  launchpad: { bg: "linear-gradient(160deg,#4b4b55,#1c1c22)", svg: `<svg viewBox="0 0 24 24">${["#ff5f57", "#febc2e", "#28c840", "#0a84ff", "#bf5af2", "#ff375f", "#64d2ff", "#ffd60a", "#30d158"].map((c, i) => `<rect x="${3 + (i % 3) * 6.6}" y="${3 + Math.floor(i / 3) * 6.6}" width="4.6" height="4.6" rx="1.3" fill="${c}"/>`).join("")}</svg>` },
  code: { bg: "linear-gradient(165deg,#2b3a55 0%,#121a2b 70%,#0b111d 100%)", svg: '<svg viewBox="5 5 54 54"><path d="M18 15h7L14 32H7z" fill="#62c1ff"/><path d="M7 32h7l11 17h-7z" fill="#1b6fd6"/><path d="M39 15h7l11 17h-7z" fill="#1b6fd6"/><path d="M50 32h7L46 49h-7z" fill="#62c1ff"/><path d="M32 13h5.2L32 51h-5.2z" fill="#a8e6ff"/></svg>' },
  search: { bg: "linear-gradient(150deg,#8a6bff,#2f8cff 55%,#00c2a8)", svg: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.2" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M15.2 15.2l4.6 4.6" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/></svg>' },
  videos: { bg: "linear-gradient(160deg,#ff6a5c,#c0174f)", svg: '<svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="3.5" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M10.2 9.2v5.6l4.8-2.8z" fill="#fff"/></svg>' },
  spotify: { bg: "linear-gradient(160deg,#2be36f,#0e8c3e)", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-linecap="round"><path d="M5.5 9.2c4.4-1.5 9-1.2 13 .9" stroke-width="2.2"/><path d="M6.4 12.6c3.7-1.1 7.4-.8 10.6.8" stroke-width="1.9"/><path d="M7.3 15.8c2.9-.8 5.7-.6 8.2.6" stroke-width="1.6"/></svg>' },
  linkedin: { bg: "linear-gradient(160deg,#1a7ad8,#0a58a8)", svg: '<svg viewBox="0 0 24 24"><text x="12" y="17" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="13.5" fill="#fff">in</text></svg>' },
  facebook: { bg: "linear-gradient(160deg,#2f8cff,#1360d9)", svg: '<svg viewBox="0 0 24 24"><text x="13" y="20" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="19" fill="#fff">f</text></svg>' },
  about: { bg: "linear-gradient(135deg,#0a84ff,#5e5ce6)", letter: true },
  appstore: { bg: "linear-gradient(180deg,#1ec8ff,#0a6cff)", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round"><path d="M13.4 4.6L6.6 16.4M10.6 4.6l3.2 5.6M15.4 13l2.1 3.6M4.8 13.4h8.4M15.6 13.4h3.6M6.6 16.4l-1.1 1.9"/></svg>' },
  ...GAME_ICONS,
  ...STORE_ICONS,
};

const short = SITE.short || SITE.name || "Me";
export const initial = (SITE.initial || short[0] || "M").toUpperCase();

export function iconHTML(key) {
  const ic = ICONS[key];
  if (!ic) return "";
  if (ic.letter) return `<div class="app-icon" style="background:${ic.bg}"><span class="ai-letter">${esc(initial)}</span></div>`;
  return `<div class="app-icon${key === "trash" ? " bare" : ""}" style="background:${ic.bg}">${ic.svg}</div>`;
}
export const AppIcon = ({ id }) => <Svg html={iconHTML(id)} />;

export const FOLDER = '<svg viewBox="0 0 60 50"><path d="M3 8a4 4 0 0 1 4-4h14l5 5h27a4 4 0 0 1 4 4v3H3z" fill="#4ea6ec"/><rect x="3" y="13" width="54" height="34" rx="4" fill="#74bdf6"/><rect x="3" y="13" width="54" height="2.5" fill="#a9d7fb" opacity=".7"/></svg>';
/** Colours a desktop item can be given (like macOS tags): [tab, body, highlight] for folders, dot for files. */
export const ITEM_COLORS = {
  red: { name: "Red", dot: "#ff5f57", folder: ["#e5484d", "#f2727a", "#f8a5aa"] },
  orange: { name: "Orange", dot: "#ff9f0a", folder: ["#ec7f2c", "#f6a05a", "#fbc59a"] },
  yellow: { name: "Yellow", dot: "#ffd60a", folder: ["#e2ad0e", "#f5cb3f", "#fae28c"] },
  green: { name: "Green", dot: "#30d158", folder: ["#2aa653", "#4fc576", "#93dfa9"] },
  blue: { name: "Blue", dot: "#0a84ff", folder: ["#4ea6ec", "#74bdf6", "#a9d7fb"] },
  purple: { name: "Purple", dot: "#bf5af2", folder: ["#8b5cf6", "#a78bfa", "#c9b6fc"] },
  pink: { name: "Pink", dot: "#ff375f", folder: ["#dc4f95", "#ee7cb4", "#f6b0d2"] },
  gray: { name: "Gray", dot: "#98989d", folder: ["#7c7c84", "#9d9da5", "#c8c8ce"] },
};
/** A folder icon in one of ITEM_COLORS (blue is the standard folder). */
export const folderIcon = (color) => {
  const [tab, body, hi] = (ITEM_COLORS[color] || ITEM_COLORS.blue).folder;
  return `<svg viewBox="0 0 60 50"><path d="M3 8a4 4 0 0 1 4-4h14l5 5h27a4 4 0 0 1 4 4v3H3z" fill="${tab}"/><rect x="3" y="13" width="54" height="34" rx="4" fill="${body}"/><rect x="3" y="13" width="54" height="2.5" fill="${hi}" opacity=".7"/></svg>`;
};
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
  { name: "Lagoon", bg: "radial-gradient(at 20% 15%,#a7ffeb 0,transparent 45%),radial-gradient(at 85% 70%,#00bfa5 0,transparent 50%),radial-gradient(at 40% 100%,#1de9b6 0,transparent 45%),linear-gradient(160deg,#004d40,#00332c 60%,#001a17)" },
  { name: "Ember", bg: "radial-gradient(at 75% 20%,#ffcc80 0,transparent 45%),radial-gradient(at 20% 75%,#ff3d00 0,transparent 50%),linear-gradient(150deg,#3e0a00,#8c1d04 50%,#1a0500)" },
  { name: "Lavender", bg: "radial-gradient(at 20% 20%,#f3e5f5 0,transparent 45%),radial-gradient(at 80% 30%,#ce93d8 0,transparent 50%),radial-gradient(at 50% 100%,#7e57c2 0,transparent 55%),linear-gradient(170deg,#b39ddb,#7e57c2 60%,#4527a0)" },
  { name: "Peach", bg: "radial-gradient(at 15% 20%,#fff0e6 0,transparent 45%),radial-gradient(at 85% 80%,#ff8a65 0,transparent 50%),radial-gradient(at 70% 10%,#ffd1dc 0,transparent 45%),linear-gradient(160deg,#ffccbc,#ff9e80 55%,#f06292)" },
  { name: "Forest", bg: "radial-gradient(at 30% 25%,#9ccc65 0,transparent 42%),radial-gradient(at 80% 75%,#2e7d32 0,transparent 50%),linear-gradient(165deg,#1b3a1d,#0f2a12 60%,#061208)" },
  { name: "Nebula", bg: "radial-gradient(at 25% 30%,#e040fb 0,transparent 38%),radial-gradient(at 75% 60%,#536dfe 0,transparent 42%),radial-gradient(at 55% 15%,#ff4081 0,transparent 35%),radial-gradient(at 15% 90%,#18ffff 0,transparent 35%),linear-gradient(160deg,#0d0221,#1a0b3d 60%,#000)" },
  { name: "Arctic", bg: "radial-gradient(at 20% 20%,#ffffff 0,transparent 45%),radial-gradient(at 80% 60%,#b3e5fc 0,transparent 50%),radial-gradient(at 40% 100%,#81d4fa 0,transparent 50%),linear-gradient(170deg,#e1f5fe,#b3e5fc 55%,#4fc3f7)" },
  { name: "Dune", bg: "radial-gradient(at 60% 30%,#ffe0b2 0,transparent 45%),radial-gradient(at 20% 85%,#bf360c 0,transparent 50%),linear-gradient(175deg,#ffb74d,#e65100 55%,#4e1a00)" },
  { name: "Rose Gold", bg: "radial-gradient(at 25% 25%,#ffe4ec 0,transparent 45%),radial-gradient(at 80% 70%,#c48b9f 0,transparent 50%),linear-gradient(150deg,#f8bbd0,#d4a5a5 55%,#8d5b6a)" },
  { name: "Deep Sea", bg: "radial-gradient(at 50% 0%,#00e5ff 0,transparent 40%),radial-gradient(at 15% 70%,#1565c0 0,transparent 45%),linear-gradient(180deg,#01579b,#002f6c 50%,#000c1f)" },
  { name: "Citrus", bg: "radial-gradient(at 20% 25%,#fff59d 0,transparent 45%),radial-gradient(at 80% 75%,#76ff03 0,transparent 45%),linear-gradient(150deg,#ffeb3b,#cddc39 50%,#33691e)" },
  { name: "Mono", bg: "radial-gradient(at 50% 30%,#ffffff 0,transparent 55%),linear-gradient(180deg,#e0e0e0,#9e9e9e 60%,#616161)" },
  ...(SITE.wallpapers || []).map((w, i) => ({ name: w.name || "Custom " + (i + 1), bg: `url('${w.url || w}') center/cover` })),
];
