import { useEffect, useState } from "react";
import { installMode, promptInstall, usePWA } from "../lib/pwa";
import { store } from "../lib/util";
import { useOS } from "./OS";

const SNOOZE_DAYS = 7;
const SHARE = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 12.5V3M6.5 6.2L10 2.8l3.5 3.4"/><path d="M6.5 8.5H5a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 5 17.5h10a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 15 8.5h-1.5"/></svg>';

/** Ask visitors to install the site as an app, once they are on the desktop. */
export default function InstallPrompt() {
  const os = useOS();
  const pwa = usePWA();
  const mode = installMode(pwa);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);

  // Show it a moment after the visitor reaches the desktop, unless they said "Not now" recently.
  useEffect(() => {
    if (os.phase !== "desk" || !mode || os.installAsk === false) return;
    const snoozed = store.get("installSnooze", 0);
    if (Date.now() - snoozed < SNOOZE_DAYS * 864e5 && !os.installAsk) return;
    const t = setTimeout(() => setOpen(true), os.installAsk ? 0 : 2600);
    return () => clearTimeout(t);
  }, [os.phase, mode, os.installAsk]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open || !mode) return null;
  const hide = (snooze) => {
    if (snooze) store.set("installSnooze", Date.now());
    setClosing(true);
    setTimeout(() => { setOpen(false); setClosing(false); os.setInstallAsk(null); }, 220);
  };
  const install = async () => {
    const r = await promptInstall();
    hide(r !== "accepted");
    if (r === "accepted") os.toast("Installed", "Find Portfolio OS with your other apps.", undefined, true);
  };

  return (
    <div className={"install" + (closing ? " out" : "")} role="dialog" aria-label="Install this site as an app">
      <img className="install-ic" src="./icons/icon-192.png" alt="" width="52" height="52" />
      <div className="install-txt">
        <b>Install Portfolio OS</b>
        {mode === "prompt" && <small>Add it to your computer or phone. It opens in its own window, starts faster and works offline.</small>}
        {mode === "ios" && <small>Tap <span className="install-share" dangerouslySetInnerHTML={{ __html: SHARE }} /> <b>Share</b>, then <b>Add to Home Screen</b>.</small>}
        {mode === "mac-safari" && <small>In Safari choose <b>File › Add to Dock…</b> to keep it with your apps.</small>}
      </div>
      <div className="install-btns">
        {mode === "prompt" ? (
          <>
            <button className="btn" onClick={install}>Install</button>
            <button className="btn ghost" onClick={() => hide(true)}>Not now</button>
          </>
        ) : <button className="btn" onClick={() => hide(true)}>Got it</button>}
      </div>
    </div>
  );
}
