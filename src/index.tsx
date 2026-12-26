import { definePlugin, routerHook } from "@decky/api";
import { GamePageStyle } from "./gamepage/GamePage";
import { PanelSlot, takeOver } from "./handover";
import { closeCover } from "./home/cover";
import { Icon } from "./home/icons";
import { HomeSwitch } from "./HomeSwitch";
import { Panel } from "./Panel";
import { startUpdates } from "./update/updater";

const HOME_ROUTE = "/library/home";
const GAME_PAGE = "SlimHomeGamePage";

export default definePlugin(() => {
  const giveBack = takeOver(routerHook, HOME_ROUTE, HomeSwitch, Panel);
  routerHook.addGlobalComponent(GAME_PAGE, GamePageStyle);
  const stopUpdates = startUpdates();
  return {
    name: "Slim Home",
    titleView: <div>Slim Home</div>,
    content: <PanelSlot />,
    icon: <span style={{ display: "inline-block", width: "1em", height: "1em" }}><Icon name="library" /></span>,
    onDismount() {
      stopUpdates();
      closeCover();
      routerHook.removeGlobalComponent(GAME_PAGE);
      giveBack();
    },
  };
});
