import { definePlugin, routerHook } from "@decky/api";
import { GamePageStyle } from "./gamepage/GamePage";
import { PanelSlot, takeLibrary, takeOver } from "./handover";
import { closeCover } from "./home/cover";
import { Icon } from "./home/icons";
import { SteamLaunch } from "./home/SteamLaunch";
import { guarded, HomeSwitch } from "./HomeSwitch";
import { LibrarySwitch } from "./LibrarySwitch";
import { Panel } from "./Panel";
import { MenuStyles } from "./menus/Menus";
import { getSettings, watchSettings } from "./settings";
import { startUpdates } from "./update/updater";

const HOME_ROUTE = "/library/home";
const LIBRARY_ROUTE = "/library";
const GAME_PAGE = "SlimHomeGamePage";
const STEAM_LAUNCH = "SlimHomeSteamLaunch";
const MENUS = "SlimHomeMenus";

export default definePlugin(() => {
  const giveBack = takeOver(routerHook, HOME_ROUTE, HomeSwitch, Panel);
  const library = takeLibrary(routerHook, LIBRARY_ROUTE, LibrarySwitch);
  let libraryOn: boolean | undefined;
  const syncLibrary = () => {
    const { enabled, library: wanted } = getSettings();
    if (libraryOn !== (enabled && wanted)) library.show((libraryOn = enabled && wanted));
  };
  syncLibrary();
  const stopSettings = watchSettings(syncLibrary);
  routerHook.addGlobalComponent(GAME_PAGE, guarded("gamePage", GamePageStyle));
  routerHook.addGlobalComponent(STEAM_LAUNCH, guarded("launch", SteamLaunch));
  routerHook.addGlobalComponent(MENUS, guarded("menus", MenuStyles));
  const stopUpdates = startUpdates();
  return {
    name: "Slim Home",
    titleView: <div>Slim Home</div>,
    content: <PanelSlot />,
    icon: <span style={{ display: "inline-block", width: "1em", height: "1em" }}><Icon name="library" /></span>,
    onDismount() {
      stopUpdates();
      stopSettings();
      closeCover();
      routerHook.removeGlobalComponent(GAME_PAGE);
      routerHook.removeGlobalComponent(STEAM_LAUNCH);
      routerHook.removeGlobalComponent(MENUS);
      giveBack();
      library.giveBack();
    },
  };
});
