import SITE from "../content";
import { APPS, links } from "../apps/meta";
import { avatarStyle, avatarText, iconHTML, letterIconHTML } from "../lib/icons";
import { useOS } from "./OS";
import { PhoneWidgets } from "./Widgets";

export function PhoneHome() {
  const os = useOS();
  const grid = ["finder", "search", "videos", "spotify", "code", "preview", "terminal", "snake", "memory", "tictactoe", "bricks", "settings", "mail", "linkedin", "facebook"];
  const dockApps = ["notes", "photos", "messages", "safari"].filter(os.isInstalled);
  const App = ({ id }) => (
    <button className="home-app" onClick={() => os.open(id)}>
      <span className="ha" dangerouslySetInnerHTML={{ __html: iconHTML(id) }} />
      <span>{id === "settings" ? "Settings" : APPS[id].name}</span>
    </button>
  );
  return (
    <div id="home">
      <div className="home-widget">
        <div className="avatar" style={avatarStyle()}>{avatarText()}</div>
        <div><b>{SITE.name}</b><small>{SITE.title}<br />{SITE.status || SITE.location}</small></div>
      </div>
      <PhoneWidgets />
      <div className="home-grid">
        {grid.filter(os.isInstalled).map((id) => <App key={id} id={id} />)}
        {links.filter((l) => !["linkedin", "facebook"].includes(l.name.toLowerCase())).slice(0, 4).map((l) => (
          <a key={l.name} className="home-app" href={l.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>
            <span className="ha" dangerouslySetInnerHTML={{ __html: letterIconHTML(l.name) }} />
            <span>{l.name}</span>
          </a>
        ))}
      </div>
      <div className="home-dock">{dockApps.map((id) => <App key={id} id={id} />)}</div>
    </div>
  );
}
