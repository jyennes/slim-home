import { appActionButtonClasses, appDetailsClasses, appDetailsHeaderClasses, basicAppDetailsSectionStylerClasses, playSectionClasses } from "@decky/ui";
import { useMemo, useState } from "react";
import { paletteKey, paletteOf } from "../home/palettes";
import { floating, useSettings } from "../settings";
import { word } from "../steam/globals";
import { useOnGamePage, useSideMenuOpen } from "../steam/shell";
import { useBumpers } from "./bumpers";
import { footerCSS, gamePageCSS, SteamClasses } from "./css";

const classes = { page: appDetailsClasses, header: appDetailsHeaderClasses, play: playSectionClasses, basic: basicAppDetailsSectionStylerClasses, action: appActionButtonClasses } as unknown as SteamClasses;

/** Styles and two buttons over Steam's own page. Decky keeps this in Steam's window. */
export function GamePageStyle() {
  const settings = useSettings();
  const { enabled, gamePage, gamePageStyle, look } = settings;
  const palette = settings[paletteKey(settings)];
  const low = (look === "cinema" && ["shelf", "banner"].includes(settings.cinemaStyle)) || undefined;
  const css = useMemo(() => {
    const words = gamePageStyle === "menu" ? { controller: word("#AppDetails_SectionTitle_Controller", "Controller"), manage: word("#GameAction_Manage", "Manage") } : undefined;
    return gamePageCSS(classes, paletteOf(palette), look, words, low);
  }, [palette, look, gamePageStyle, low]);
  // Steam may keep a game page around under others, and its side menus need the footer.
  const onGamePage = useOnGamePage();
  const menuOpen = useSideMenuOpen() && !floating(settings).floatSides;
  const [style, setStyle] = useState<HTMLStyleElement | null>(null);
  useBumpers(style?.ownerDocument ?? null, onGamePage, classes);
  if (!enabled || !gamePage || !css) return null;
  return <style data-slim-home-game-page="" ref={setStyle}>{onGamePage && !menuOpen ? css + footerCSS(classes) : css}</style>;
}
