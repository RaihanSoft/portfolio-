# portfolio-

An interactive portfolio that looks and works like a tiny Mac in the browser, built with React and Vite.

- Start-up screen, lock screen, sleep and restart
- Menu bar with working menus, Control Centre, Notification Centre and Spotlight search (⌘/Ctrl + K)
- Dock with magnification, desktop icons, draggable and resizable windows
- Apps: Notes (about), Finder (experience), Photos (projects), Messages (contact), Preview (resume),
  Safari (links), Terminal, Snake, System Settings, Trash
- iPhone-style home screen on phones

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production files in dist/
```

## Make it yours

Edit **`src/content.js`**: your name, title, email, links, notes, experience, projects and the
quick answers in Messages. Put your photo and resume PDF in `public/` and point `photo` and `resume`
at them (for example `photo: "images/me.jpg"` for `public/images/me.jpg`).

## Project layout

```
src/
  content.js        all text on the site
  App.jsx           puts the desktop together
  os/               the "operating system": windows, menus, dock, lock screen
  apps/             one component per app, plus meta.js (names, sizes, dock order)
  lib/              icons, wallpapers and small helpers
  styles.css        all styling
```
