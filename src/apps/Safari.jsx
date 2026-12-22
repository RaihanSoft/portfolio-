import SITE from "../content";
import { links, projects } from "./meta";
import { SVG, Svg, coverBg, iconHTML, linkColor } from "../lib/icons";
import { BRANDS } from "../lib/brands";
import { useOS } from "../os/OS";
import { Offline } from "./Web";

const ALIAS = { twitter: "x", "x (twitter)": "x", mail: "gmail", email: "gmail" };
/** The real logo for a favourite: by its name, or by the site it links to (github.com → GitHub). */
function brandOf(l) {
  const n = String(l.name).toLowerCase().trim();
  if (BRANDS[ALIAS[n] || n]) return BRANDS[ALIAS[n] || n];
  let host = "";
  try { host = new URL(l.url).hostname.replace(/^www\./, ""); } catch { /* not a URL */ }
  const key = Object.keys(BRANDS).find((k) => host === k + ".com" || host.endsWith("." + k + ".com")) || (host === "x.com" || host === "twitter.com" ? "x" : null);
  return key ? BRANDS[key] : null;
}

export default function Safari() {
  const os = useOS();
  const tiles = [
    ...links.map((l) => ({ name: l.name, url: l.url, bg: linkColor(l.name), brand: brandOf(l) })),
    { name: "Email", url: "mailto:" + SITE.email, app: "mail" },
  ];
  const reading = projects.filter((p) => p.link);
  const Tile = ({ name, url, bg, brand, app }) => (
    <a className="fav-tile" href={url} target="_blank" rel="noopener noreferrer">
      {app ? <span className="ft ft-app" dangerouslySetInnerHTML={{ __html: iconHTML(app) }} />
        : brand ? <span className="ft ft-logo" style={{ background: brand.bg }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={brand.d} fill="#fff" /></svg></span>
        : <span className="ft" style={{ background: bg }}>{name[0]}</span>}
      {name}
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
