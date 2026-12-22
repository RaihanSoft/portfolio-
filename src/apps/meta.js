import SITE from "../content";
import { FOLDER, docIcon } from "../lib/icons";
import { STORE_APPS, STORE_ORDER } from "./store/meta";

export const short = SITE.short || SITE.name || "Me";
export const user = "guest";
export const host = short.toLowerCase().replace(/[^a-z0-9]+/g, "") || "mac";
export const notes = SITE.notes || [];
export const projects = SITE.projects || [];
export const experience = SITE.experience || [];
export const links = SITE.links || [];

export const linkFor = (name, fallback) =>
  links.find((l) => l.name.toLowerCase() === name.toLowerCase())?.url || fallback;
const openTab = (url) => window.open(url, "_blank", "noopener");

/**
 * Every app on the computer.
 * w/h = default window size, clear = title bar sits over the content,
 * action = runs instead of opening a window (links, Launchpad).
 */
export const APPS = {
  finder: { name: "Finder", w: 800, h: 500, clear: true },
  launchpad: { name: "Launchpad", action: "launchpad" },
  appstore: { name: "App Store", w: 1000, h: 660, clear: true },
  safari: { name: "Safari", w: 920, h: 620, clear: true },
  search: { name: "Search", w: 900, h: 620 },
  messages: { name: "Messages", w: 780, h: 560, clear: true },
  mail: { name: "Mail", action: () => { location.href = "mailto:" + SITE.email; } },
  notes: { name: "Notes", w: 880, h: 580, clear: true },
  photos: { name: "Photos", w: 920, h: 620 },
  videos: { name: "Videos", w: 980, h: 640 },
  spotify: { name: "Spotify", w: 920, h: 640 },
  code: { name: "Code", title: "portfolio — Code", w: 1040, h: 660, cls: "code-win" },
  preview: { name: "Preview", title: "Resume", w: 840, h: 660 },
  terminal: { name: "Terminal", title: `${user} — -zsh — 80×24`, w: 700, h: 440, cls: "term-win" },
  snake: { name: "Snake", w: 460, h: 600 },
  memory: { name: "Memory", w: 520, h: 600 },
  tictactoe: { name: "Tic-Tac-Toe", w: 480, h: 600 },
  bricks: { name: "Bricks", w: 520, h: 640 },
  settings: { name: "System Settings", w: 860, h: 580, clear: true },
  linkedin: { name: "LinkedIn", action: () => openTab(linkFor("linkedin", "https://www.linkedin.com/")) },
  facebook: { name: "Facebook", action: () => openTab(linkFor("facebook", "https://www.facebook.com/")) },
  trash: { name: "Trash", w: 580, h: 380 },
  about: { name: "About This Site", title: "", w: 360, h: 470, fixed: true },
  // Apps you can get from the App Store (store: true = not installed until you get them).
  ...Object.fromEntries(STORE_ORDER.map((id) => [id, { ...STORE_APPS[id], store: true }])),
};

export const DOCK = [
  "finder", "launchpad", "appstore", "safari", "search", "messages", "mail", "notes", "photos",
  "videos", "spotify", "code", "preview", "terminal", "settings", "|", "linkedin", "facebook", "|", "trash",
];

/** The games, shown together in Finder › Games and in the Games folder on the desktop. */
export const GAMES = ["snake", "memory", "tictactoe", "bricks"];

export const DESK = [
  { label: "Resume.pdf", icon: docIcon("PDF", "#ff3b30"), open: ["preview"] },
  { label: "About Me.txt", icon: docIcon("TXT", "#8e8e93"), open: ["notes", 0] },
  { label: "Projects", icon: FOLDER, open: ["photos"] },
  { label: "Experience", icon: FOLDER, open: ["finder", "experience"] },
  { label: "Games", icon: FOLDER, open: ["finder", "games"] },
];
