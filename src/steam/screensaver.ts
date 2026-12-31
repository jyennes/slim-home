// Steam's screensaver: when it is on, and the window that its game slideshow is drawn in. Its other screensavers are web
// pages in a view of their own, and stay as they are.
import * as DFL from "@decky/ui";
import { attempt, type Loose } from "./globals.ts";
import { portalFrom } from "./portal.ts";

/** Steam's name for the slideshow, as the controller knows it. */
const SLIDESHOW = "ScreensaverPopup";

let service: Loose;
/** Looked for once, as it goes through all of Steam's code. */
function find(): Loose {
  if (service !== undefined) return service;
  const test = (v: Loose) => typeof v?.ForceScreensaver === "function" && typeof v.RegisterForNotifyActiveStateChanged === "function" && typeof v.GetActiveState === "function";
  // Newer Steam is not made of modules, and needs the second.
  return (service = attempt(() => (DFL as Loose).findModuleExport?.(test)) ?? attempt(() => (DFL as Loose).findVar?.(test)) ?? null);
}

/** Calls back when Steam's screensaver starts and ends. Undefined if this Steam does not say. */
export function watchScreensaver(on: (active: boolean) => void): (() => void) | undefined {
  const steam = find();
  let ended = false;
  const tell = (message: Loose) => {
    const active = attempt(() => message.Body().active());
    if (!ended && typeof active === "boolean") on(active);
  };
  const registered = steam && attempt(() => steam.RegisterForNotifyActiveStateChanged((message: Loose) => (tell(message), 1)));
  if (!registered) return undefined;
  void attempt(() => steam.GetActiveState({}).then(tell, () => {}));
  return () => {
    ended = true;
    attempt(() => registered.unregister());
  };
}

/** Starts the screensaver that is chosen in Steam's settings. Any button ends it. */
export const showScreensaver = () => void attempt(() => find()?.ForceScreensaver({ enabled: true })?.catch?.(() => {}));

/** What Steam draws its game slideshow in, while it is on screen. */
export function slideshow(): HTMLElement | undefined {
  return attempt(() => {
    const trees = Array.from(DFL.getGamepadNavigationTrees() ?? []) as Loose[];
    const el = trees.find((tree) => tree?.m_ID === SLIDESHOW)?.Root?.Element;
    const to = el?.isConnected && portalFrom(el);
    return to && to.isConnected ? to : undefined;
  });
}
