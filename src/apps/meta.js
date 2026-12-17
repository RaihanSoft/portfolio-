import SITE from "../content";
import { FOLDER, docIcon, iconHTML } from "../lib/icons";

export const short = SITE.short || SITE.name || "Me";
export const user = "guest";
export const host = short.toLowerCase().replace(/[^a-z0-9]+/g, "") || "mac";
export const notes = SITE.notes || [];
export const projects = SITE.projects || [];
export const experience = SITE.experience || [];
export const links = SITE.links || [];

/** Every app on the computer. w/h = default window size, clear = title bar sits over the content. */
export const APPS = {
  finder: { name: "Finder", w: 800, h: 500, clear: true },
  notes: { name: "Notes", w: 880, h: 580, clear: true },
  photos: { name: "Photos", w: 920, h: 620 },
  messages: { name: "Messages", w: 780, h: 560, clear: true },
  mail: { name: "Mail", action: () => { location.href = "mailto:" + SITE.email; } },
  preview: { name: "Preview", title: "Resume", w: 840, h: 660 },
  safari: { name: "Safari", w: 920, h: 620, clear: true },
  terminal: { name: "Terminal", title: `${user} — -zsh — 80×24`, w: 700, h: 440, cls: "term-win" },
  snake: { name: "Snake", w: 460, h: 600 },
  settings: { name: "System Settings", w: 780, h: 540, clear: true },
  trash: { name: "Trash", w: 580, h: 380 },
  about: { name: "About This Site", title: "", w: 360, h: 470, fixed: true },
};

export const DOCK = ["finder", "notes", "photos", "messages", "mail", "preview", "safari", "terminal", "snake", "settings", "|", "trash"];

export const DESK = [
  { label: "Resume.pdf", icon: docIcon("PDF", "#ff3b30"), open: ["preview"] },
  { label: "About Me.txt", icon: docIcon("TXT", "#8e8e93"), open: ["notes", 0] },
  { label: "Projects", icon: FOLDER, open: ["photos"] },
  { label: "Experience", icon: FOLDER, open: ["finder", "experience"] },
  { label: "Snake", icon: iconHTML("snake"), open: ["snake"] },
];
