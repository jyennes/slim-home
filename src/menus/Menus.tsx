import { findClassModule, gamepadContextMenuClasses, gamepadDialogClasses, mainMenuAppRunningClasses, quickAccessMenuClasses } from "@decky/ui";
import { useEffect, useMemo, useState } from "react";
import { paletteKey, paletteOf } from "../home/palettes";
import { floating, useSettings } from "../settings";
import { attempt } from "../steam/globals";
import { sideMenuOpen, watchSideMenus } from "../steam/shell";
import { sideMenuWindows } from "../steam/windows";
import { controlsCSS, type MenuClasses, MOVING, optionsCSS, settingsCSS, sidesCSS, thinBarsCSS, thinSidesCSS } from "./css";

const classes = {
  context: gamepadContextMenuClasses,
  // The running game's panels have copies of all these names, with other classes.
  steam: attempt(() => findClassModule((m: any) => m.Menu && m.CurrentUserAvatar && !m.AppRunningControls)),
  running: mainMenuAppRunningClasses,
  quick: quickAccessMenuClasses,
  dialog: gamepadDialogClasses,
  slider: attempt(() => findClassModule((m: any) => m.SliderTrack && m.SliderNotchTick && !m.OverlayTabSetting)),
  paged: attempt(() => findClassModule((m: any) => m.PagedSettingsDialog_PageListItem)),
} as unknown as MenuClasses;

/** Styles over Steam's own menus. Decky keeps this in Steam's main window. */
export function MenuStyles() {
  const settings = useSettings();
  const { enabled, look, thinBars } = settings;
  const { floatSides, floatOptions } = floating(settings);
  const palette = paletteOf(settings[paletteKey(look)]);
  const [style, setStyle] = useState<HTMLStyleElement | null>(null);
  const main = style?.ownerDocument;
  const css = useMemo(() => (enabled ? (thinBars ? thinBarsCSS(classes) : "") + (floatOptions ? optionsCSS(classes, palette) : "") + (floatSides ? settingsCSS(classes, palette) : "") + controlsCSS(classes, palette, false) : ""), [enabled, thinBars, floatOptions, floatSides, palette]);

  useEffect(() => {
    const controls = controlsCSS(classes, palette, true);
    if (!main || !enabled || !(floatSides || thinBars || controls)) return;
    const added = new Map<Document, HTMLStyleElement>();
    const run = () => attempt(() => {
      for (const doc of sideMenuWindows()) {
        doc.documentElement.toggleAttribute(MOVING, !!palette.stops && sideMenuOpen());
        if (added.get(doc)?.isConnected) continue;
        const el = doc.createElement("style");
        el.dataset.slimHomeMenus = "";
        el.textContent = (floatSides ? sidesCSS(classes, palette, doc !== main) : thinBars ? thinSidesCSS() : "") + controls;
        doc.head.append(el);
        added.set(doc, el);
      }
    });
    run();
    // Steam can make these windows late, or make them again.
    let timers = [1000, 5000].map((ms) => setTimeout(run, ms));
    const stop = watchSideMenus(() => {
      run();
      timers.push(setTimeout(run, 100));
      timers = timers.slice(-4);
    });
    return () => {
      stop();
      timers.forEach(clearTimeout);
      added.forEach((el, doc) => (el.remove(), doc.documentElement.removeAttribute(MOVING)));
    };
  }, [main, enabled, floatSides, thinBars, palette]);

  return <style data-slim-home-menus="" ref={setStyle}>{css}</style>;
}
