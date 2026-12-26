import { findClassModule, footerClasses, gamepadContextMenuClasses, gamepadDialogClasses, mainMenuAppRunningClasses, quickAccessMenuClasses } from "@decky/ui";
import { useEffect, useMemo, useState } from "react";
import { paletteKey, paletteOf } from "../home/palettes";
import { useSettings } from "../settings";
import { attempt } from "../steam/globals";
import { watchSideMenus } from "../steam/shell";
import { sideMenuWindows } from "../steam/windows";
import { type MenuClasses, optionsCSS, promptsCSS, sidesCSS } from "./css";

const classes = {
  footer: footerClasses,
  context: gamepadContextMenuClasses,
  steam: attempt(() => findClassModule((m: any) => m.ItemOuter && m.RunnningAppSeparator && m.CurrentUserAvatar)), // Steam's spelling
  running: mainMenuAppRunningClasses,
  quick: quickAccessMenuClasses,
  dialog: gamepadDialogClasses,
} as unknown as MenuClasses;

/** Styles over Steam's own menus. Decky keeps this in Steam's main window. */
export function MenuStyles() {
  const settings = useSettings();
  const { enabled, look, floatPrompts, floatSides, floatOptions } = settings;
  const palette = paletteOf(settings[paletteKey(look)]);
  const [style, setStyle] = useState<HTMLStyleElement | null>(null);
  const main = style?.ownerDocument;
  const css = useMemo(() => (enabled ? (floatPrompts ? promptsCSS(classes, palette) : "") + (floatOptions ? optionsCSS(classes, palette) : "") : ""), [enabled, floatPrompts, floatOptions, palette]);

  useEffect(() => {
    if (!main || !enabled || !floatSides) return;
    const added = new Map<Document, HTMLStyleElement>();
    const run = () => attempt(() => {
      for (const doc of sideMenuWindows()) {
        if (added.get(doc)?.isConnected) continue;
        const el = doc.createElement("style");
        el.dataset.slimHomeMenus = "";
        el.textContent = sidesCSS(classes, palette, doc !== main);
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
      added.forEach((el) => el.remove());
    };
  }, [main, enabled, floatSides, palette]);

  return <style data-slim-home-menus="" ref={setStyle}>{css}</style>;
}
