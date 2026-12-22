import { OSProvider, useOS } from "./os/OS";
import MenuBar, { Menu } from "./os/MenuBar";
import Window from "./os/Window";
import { DesktopWidgets } from "./os/Widgets";
import InstallPrompt from "./os/InstallPrompt";
import { Alert, DesktopIcons, Dock, NotificationCentre, Overlays, SidePeek, Spotlight, Toast, Wallpaper } from "./os/Desktop";
import { Launchpad } from "./os/Launchpad";
import { PhoneHome } from "./os/PhoneHome";

function Computer() {
  const os = useOS();
  return (
    <>
      <Wallpaper />
      <MenuBar />
      <DesktopIcons />
      <PhoneHome />
      <DesktopWidgets />
      <div id="windows">
        {os.wins.map((w) => <Window key={w.key} win={w} />)}
      </div>
      <Dock />
      <Launchpad />
      <InstallPrompt />
      <Alert />
      <Menu />
      <NotificationCentre />
      <SidePeek />
      <Spotlight />
      <Toast />
      <Overlays />
    </>
  );
}

export default function App() {
  return (
    <OSProvider>
      <Computer />
    </OSProvider>
  );
}
