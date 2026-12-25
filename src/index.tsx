import { definePlugin, routerHook } from "@decky/api";
import { takeOver } from "./handover";
import { Icon } from "./home/icons";
import { HomeSwitch } from "./HomeSwitch";
import { Panel } from "./Panel";
import { startUpdates } from "./update/updater";

const HOME_ROUTE = "/library/home";

export default definePlugin(() => {
  const giveBack = takeOver(routerHook, HOME_ROUTE, HomeSwitch);
  const stopUpdates = startUpdates();
  return {
    name: "Slim Home",
    titleView: <div>Slim Home</div>,
    content: <Panel />,
    icon: <span style={{ display: "inline-block", width: "1em", height: "1em" }}><Icon name="library" /></span>,
    onDismount() {
      stopUpdates();
      giveBack();
    },
  };
});
