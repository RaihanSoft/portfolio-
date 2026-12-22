// App icons for the App Store apps — same shape as the entries of ICONS in src/lib/icons.jsx.
// Solid fills/strokes only (no url(#id) gradients), so every copy renders. No imports.
export const STORE_ICONS = {
  calculator: {
    bg: "linear-gradient(160deg,#5a5a60,#1f1f22)",
    svg: '<svg viewBox="0 0 24 24"><rect x="4" y="3.6" width="16" height="4.4" rx="1.3" fill="#fff" opacity=".9"/><g fill="#fff" opacity=".55"><circle cx="5.9" cy="11.4" r="1.75"/><circle cx="10.3" cy="11.4" r="1.75"/><circle cx="14.7" cy="11.4" r="1.75"/><circle cx="5.9" cy="15.6" r="1.75"/><circle cx="10.3" cy="15.6" r="1.75"/><circle cx="14.7" cy="15.6" r="1.75"/><rect x="4.15" y="18.05" width="7.9" height="3.5" rx="1.75"/><circle cx="14.7" cy="19.8" r="1.75"/></g><g fill="#ff9f0a"><circle cx="19.1" cy="11.4" r="1.75"/><circle cx="19.1" cy="15.6" r="1.75"/><circle cx="19.1" cy="19.8" r="1.75"/></g></svg>',
  },
  calendar: {
    bg: "linear-gradient(180deg,#ffffff,#e9e9ee)",
    svg: '<svg viewBox="0 0 24 24"><text x="12" y="7.6" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="4.6" font-weight="700" fill="#ff3b30" letter-spacing=".3">JUL</text><text x="12" y="20" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="12.5" font-weight="300" fill="#1d1d1f">17</text></svg>',
  },
  clock: {
    bg: "linear-gradient(160deg,#3a3a3e,#0b0b0c)",
    svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#fff"/><g stroke="#1d1d1f" stroke-width=".9" stroke-linecap="round"><path d="M12 4.3v1.3M12 18.4v1.3M4.3 12h1.3M18.4 12h1.3"/></g><path d="M12 12V7.2" stroke="#1d1d1f" stroke-width="1.6" stroke-linecap="round"/><path d="M12 12l3.6 2.2" stroke="#1d1d1f" stroke-width="1.4" stroke-linecap="round"/><path d="M12 12l-2.6 5.4" stroke="#ff9f0a" stroke-width=".8" stroke-linecap="round"/><circle cx="12" cy="12" r="1.1" fill="#ff9f0a"/></svg>',
  },
  reminders: {
    bg: "linear-gradient(180deg,#ffffff,#e8e8ee)",
    svg: '<svg viewBox="0 0 24 24"><circle cx="6" cy="6.8" r="2.1" fill="#0a84ff"/><circle cx="6" cy="12" r="2.1" fill="#ff3b30"/><circle cx="6" cy="17.2" r="2.1" fill="#ff9f0a"/><g fill="#c7c7cc"><rect x="10" y="6" width="10" height="1.6" rx=".8"/><rect x="10" y="11.2" width="10" height="1.6" rx=".8"/><rect x="10" y="16.4" width="10" height="1.6" rx=".8"/></g></svg>',
  },
  weather: {
    bg: "linear-gradient(170deg,#5ab8ff,#1a63d8)",
    svg: '<svg viewBox="0 0 24 24"><g stroke="#ffd23f" stroke-width="1.3" stroke-linecap="round"><path d="M9 2.6v1.6M3.1 8.5h1.6M4.8 4.3l1.1 1.1M13.2 4.3l-1.1 1.1"/></g><circle cx="9" cy="8.5" r="3.6" fill="#ffd23f"/><path d="M7.2 19.6h10.2a3.9 3.9 0 0 0 .5-7.8 5.4 5.4 0 0 0-10.3 1.6 3.1 3.1 0 0 0-.4 6.2z" fill="#fff"/></svg>',
  },
  maps: {
    bg: "linear-gradient(160deg,#9ddc87,#4bae5f)",
    svg: '<svg viewBox="0 0 24 24"><path d="M2 16.5l7-3.5 6 3 7-4" stroke="#fff" stroke-width="2.4" fill="none" stroke-linejoin="round"/><path d="M6 2v20" stroke="#fff" stroke-width="1.2" opacity=".55"/><path d="M14.5 2.5c-.5 6 2 9 7 10" stroke="#5fb4ff" stroke-width="2" fill="none"/><path d="M16 4.2a3.6 3.6 0 0 0-3.6 3.6c0 2.7 3.6 6.3 3.6 6.3s3.6-3.6 3.6-6.3A3.6 3.6 0 0 0 16 4.2z" fill="#ff3b30"/><circle cx="16" cy="7.8" r="1.35" fill="#fff"/></svg>',
  },
  sketch: {
    bg: "linear-gradient(160deg,#ffb347,#ff4f6d)",
    svg: '<svg viewBox="0 0 24 24"><path d="M3.5 18.5c2.2-2.6 3.6-.2 5.4-1.7 1.4-1.2.3-3 2-4" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".75"/><path d="M15.6 3.8l4.6 4.6-9.3 9.3-5.3.7.7-5.3z" fill="#fff"/><path d="M15.6 3.8l1.6-1.6a1.3 1.3 0 0 1 1.8 0l2.8 2.8a1.3 1.3 0 0 1 0 1.8l-1.6 1.6z" fill="#ffe1e6"/><path d="M6.3 13.1l4.6 4.6-5.3.7z" fill="#ff8a65"/></svg>',
  },
  dictionary: {
    bg: "linear-gradient(160deg,#b8404c,#6a1520)",
    svg: '<svg viewBox="0 0 24 24"><path d="M5 4.2A1.7 1.7 0 0 1 6.7 2.5H19v16H6.7A1.7 1.7 0 0 0 5 20.2z" fill="#fff"/><path d="M5 20.2a1.7 1.7 0 0 1 1.7-1.7H19v3H6.7A1.7 1.7 0 0 1 5 20.2z" fill="#f2d6d9"/><text x="12.2" y="14" text-anchor="middle" font-family="Georgia,\'Times New Roman\',serif" font-size="8.4" font-weight="700" fill="#8a1c28">Aa</text></svg>',
  },
  news: {
    bg: "linear-gradient(160deg,#ff6268,#e0213a)",
    svg: '<svg viewBox="0 0 24 24"><rect x="3.5" y="4" width="14" height="16" rx="2" fill="#fff"/><path d="M17.5 8h2a1 1 0 0 1 1 1v9.5a1.5 1.5 0 0 1-3 0z" fill="#ffd0d4"/><rect x="5.6" y="6.3" width="9.8" height="2.4" rx=".6" fill="#e0213a"/><rect x="5.6" y="10.4" width="4.4" height="4.2" rx=".6" fill="#ffb0b6"/><g fill="#c7c7cc"><rect x="11" y="10.5" width="4.4" height="1.1" rx=".55"/><rect x="11" y="12.9" width="4.4" height="1.1" rx=".55"/><rect x="5.6" y="16.1" width="9.8" height="1.1" rx=".55"/></g></svg>',
  },
  converter: {
    bg: "linear-gradient(160deg,#3ddbb2,#0a8f86)",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 8.5h14M15 5l3.5 3.5L15 12"/><path d="M19.5 15.5h-14M9 12l-3.5 3.5L9 19" opacity=".8"/></svg>',
  },
  stickies: {
    bg: "linear-gradient(160deg,#ffe36e,#f2b705)",
    svg: '<svg viewBox="0 0 24 24"><rect x="6.5" y="3" width="13" height="13" rx="1.4" fill="#fff" opacity=".55" transform="rotate(8 13 9.5)"/><path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h11A1.5 1.5 0 0 1 18 7.5v8L12.5 21h-7A1.5 1.5 0 0 1 4 19.5z" fill="#fff"/><path d="M18 15.5h-4a1.5 1.5 0 0 0-1.5 1.5v4z" fill="#ffe9a3"/><g fill="#f2b705"><rect x="6.5" y="9.2" width="8.5" height="1.2" rx=".6"/><rect x="6.5" y="12" width="6" height="1.2" rx=".6"/></g></svg>',
  },
  g2048: {
    bg: "linear-gradient(160deg,#f7c75e,#ec7f35)",
    svg: '<svg viewBox="0 0 24 24"><g fill="#fff"><rect x="3" y="3" width="8.4" height="8.4" rx="1.6" opacity=".55"/><rect x="12.6" y="3" width="8.4" height="8.4" rx="1.6"/><rect x="3" y="12.6" width="8.4" height="8.4" rx="1.6"/><rect x="12.6" y="12.6" width="8.4" height="8.4" rx="1.6" opacity=".8"/></g><g font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="800" text-anchor="middle" fill="#ec7f35"><text x="16.8" y="9.2" font-size="5.6">2</text><text x="7.2" y="18.8" font-size="5.6">4</text><text x="16.8" y="18.4" font-size="4">8</text></g></svg>',
  },
};
