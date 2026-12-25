import { GamepadButton } from "@decky/ui";
import { useEffect } from "react";
import { getSettings } from "../settings";
import { playSound, showGameInstead } from "../steam/actions";
import { neighbour, readLibrary } from "../steam/library";
import { gamePageId } from "../steam/shell";
import type { SteamClasses } from "./css";

/**
 * L1 and R1 on the art view go to the previous and next game, in the order shown on Home. In the
 * details they are left to Steam, which uses them for its own tabs there.
 */
export function useBumpers(doc: Document | null, active: boolean, { page, basic }: SteamClasses) {
  useEffect(() => {
    if (!doc || !active) return;
    const onButton = (event: Event) => {
      const { button, is_repeat } = (event as CustomEvent).detail ?? {};
      const by = button === GamepadButton.BUMPER_LEFT ? -1 : button === GamepadButton.BUMPER_RIGHT ? 1 : 0;
      const target = event.target as Element | null;
      if (!by || is_repeat || !target?.closest?.(`.${page.InnerContainer}`)) return;
      if (target.closest(`.${basic.AppDetailsRoot} > :not(.${basic.PlaySection})`)) return;
      const next = neighbour(readLibrary(getSettings())?.games ?? [], gamePageId(), by);
      if (!next) return;
      event.stopPropagation();
      playSound("tab");
      showGameInstead(next);
    };
    // Steam's name for a controller button press. Its outermost element stops these, so catch them on the way in.
    doc.addEventListener("vgp_onbuttondown", onButton, true);
    return () => doc.removeEventListener("vgp_onbuttondown", onButton, true);
  }, [doc, active, page, basic]);
}
