import { OSProvider, useOS } from "./os/OS";
import MenuBar, { Menu } from "./os/MenuBar";
import Window from "./os/Window";
import { DesktopWidgets } from "./os/Widgets";
import InstallPrompt from "./os/InstallPrompt";
import { DesktopIcons, Dock, Launchpad, NotificationCentre, Overlays, PhoneHome, Spotlight, Toast, Wallpaper } from "./os/Desktop";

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
      <Menu />
      <NotificationCentre />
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
