import { definePlugin, routerHook } from "@decky/api";
import { Slot, takeOver } from "./handover";
import { Icon } from "./home/icons";
import { HomeSwitch } from "./HomeSwitch";
import { Panel } from "./Panel";
import { startUpdates } from "./update/updater";

const HOME_ROUTE = "/library/home";

export default definePlugin(() => {
  const patch = routerHook.addPatch(HOME_ROUTE, (route: any) => {
    if (route.children) route.children = <Slot original={route.children} />;
    return route;
  });
  const giveBack = takeOver(HomeSwitch);
  const stopUpdates = startUpdates();
  return {
    name: "Slim Home",
    titleView: <div>Slim Home</div>,
    content: <Panel />,
    icon: <span style={{ display: "inline-block", width: "1em", height: "1em" }}><Icon name="library" /></span>,
    onDismount() {
      stopUpdates();
      giveBack();
      routerHook.removePatch(HOME_ROUTE, patch);
    },
  };
});
