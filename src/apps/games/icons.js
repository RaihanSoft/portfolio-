// App icons for the games — same shape as the entries of ICONS in src/lib/icons.jsx.
// Solid fills/strokes only (no url(#id) gradients), so every copy renders.
export const GAME_ICONS = {
  memory: {
    bg: "linear-gradient(160deg,#b06bff,#5b3df5)",
    svg: '<svg viewBox="0 0 24 24"><rect x="3.4" y="4.8" width="9.4" height="12.8" rx="2" fill="#fff" opacity=".5" transform="rotate(-11 8.1 11.2)"/><rect x="10.6" y="6.2" width="9.4" height="12.8" rx="2" fill="#fff" transform="rotate(8 15.3 12.6)"/><path d="M15.3 9.4l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="#7a4cff" transform="rotate(8 15.3 12.6)"/></svg>',
  },
  tictactoe: {
    bg: "linear-gradient(160deg,#2fd6c3,#0a7fd0)",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round"><path d="M9 3.5v17M15 3.5v17M3.5 9h17M3.5 15h17" stroke="#fff" stroke-opacity=".5" stroke-width="1.4"/><path d="M4.7 4.7l2.6 2.6M7.3 4.7L4.7 7.3" stroke="#fff" stroke-width="1.9"/><circle cx="12" cy="12" r="1.8" stroke="#ffe066" stroke-width="1.8"/><path d="M16.7 16.7l2.6 2.6M19.3 16.7l-2.6 2.6" stroke="#fff" stroke-width="1.9"/></svg>',
  },
  bricks: {
    bg: "linear-gradient(160deg,#ff9a3d,#e2264d)",
    svg: '<svg viewBox="0 0 24 24"><g fill="#fff"><rect x="3" y="4" width="5.4" height="2.6" rx=".8"/><rect x="9.3" y="4" width="5.4" height="2.6" rx=".8"/><rect x="15.6" y="4" width="5.4" height="2.6" rx=".8"/></g><g fill="#fff" opacity=".7"><rect x="3" y="7.6" width="5.4" height="2.6" rx=".8"/><rect x="15.6" y="7.6" width="5.4" height="2.6" rx=".8"/></g><circle cx="13.4" cy="14" r="1.6" fill="#fff"/><rect x="7" y="18.2" width="10" height="2.3" rx="1.15" fill="#fff"/></svg>',
  },
};
