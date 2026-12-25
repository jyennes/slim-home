import { appActionButtonClasses, appDetailsClasses, appDetailsHeaderClasses, basicAppDetailsSectionStylerClasses, playSectionClasses } from "@decky/ui";
import { useMemo } from "react";
import { paletteKey, paletteOf } from "../home/palettes";
import { useSettings } from "../settings";
import { gamePageCSS, SteamClasses } from "./css";

/** Only styles, so there is nothing here that can break Steam's page. Decky keeps it in Steam's window. */
export function GamePageStyle() {
  const settings = useSettings();
  const { enabled, gamePage } = settings;
  const palette = settings[paletteKey(settings.look)];
  const css = useMemo(
    () =>
      gamePageCSS(
        { page: appDetailsClasses, header: appDetailsHeaderClasses, play: playSectionClasses, basic: basicAppDetailsSectionStylerClasses, action: appActionButtonClasses } as unknown as SteamClasses,
        paletteOf(palette),
      ),
    [palette],
  );
  return enabled && gamePage && css ? <style data-slim-home-game-page="">{css}</style> : null;
}
