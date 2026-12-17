import SITE from "../content";
import { links, projects } from "./meta";
import { SVG, Svg, coverBg, linkColor } from "../lib/icons";
import { useOS } from "../os/OS";
import { Offline } from "./Web";

export default function Safari() {
  const os = useOS();
  const tiles = [
    ...links.map((l) => ({ name: l.name, url: l.url, bg: linkColor(l.name) })),
    { name: "Email", url: "mailto:" + SITE.email, bg: "linear-gradient(180deg,#56b8ff,#0a6cff)" },
  ];
  const reading = projects.filter((p) => p.link);
  const Tile = ({ name, url, bg }) => (
    <a className="fav-tile" href={url} target="_blank" rel="noopener noreferrer">
      <span className="ft" style={{ background: bg }}>{name[0]}</span>{name}
    </a>
  );
  if (!os.prefs.wifi) return <div className="main"><div className="safari-bar"><div className="url"><span>Not connected</span></div></div><Offline /></div>;
  return (
    <div className="main">
      <div className="safari-bar"><div className="url"><Svg html={SVG.lock} /><span>Favourites</span></div></div>
      <div className="scroll">
        <div className="fav">
          <h2>Favourites</h2>
          <div className="fav-grid">{tiles.map((t) => <Tile key={t.name} {...t} />)}</div>
          {reading.length > 0 && (
            <>
              <h2 style={{ marginTop: 34 }}>Reading List</h2>
              <div className="fav-grid">{reading.map((p) => <Tile key={p.title} name={p.title} url={p.link} bg={coverBg(p)} />)}</div>
            </>
          )}
          <div className="privacy">
            <b style={{ color: "var(--text)" }}>Privacy Report</b><br />
            This site has no trackers and no cookies. Your visit stays between you and your browser.
          </div>
        </div>
      </div>
    </div>
  );
}
