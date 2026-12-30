// The buttons on Home that change the look's own style and background. Each press goes to the next choice, and round again.
// They change the same options as the settings panel, so the choices come from the same lists.
import { BACKGROUNDS, CINEMA_BACKGROUNDS, CINEMA_STYLES, CURTAIN_STYLES, DOCK_BACKGROUNDS, DOCK_STYLES, FRAME_BORDERS, hasBackground, LIST_STYLES, MOSAIC_STYLES, THEMES } from "../choices.ts";
import { getSettings, type Settings, updateSettings } from "../settings.ts";
import type { TopItem } from "./parts";

interface Switch {
  key: keyof Settings;
  icon: "theme" | "style" | "background";
  name: string;
  choices: { data: string; label: string }[];
  /** Unset when it always does something. */
  when?: (settings: Settings) => boolean;
}

/** One button for the style and one for what is behind it. The PS5 and Xbox looks have neither. */
const SWITCHES: Partial<Record<Settings["look"], Switch[]>> = {
  cinema: [
    { key: "cinemaStyle", icon: "style", name: "Style", choices: CINEMA_STYLES },
    { key: "cinemaBackground", icon: "background", name: "Background", choices: CINEMA_BACKGROUNDS, when: (settings) => hasBackground(settings.cinemaStyle) },
  ],
  dock: [
    { key: "dockTheme", icon: "theme", name: "Theme", choices: THEMES },
    { key: "dockStyle", icon: "style", name: "Style", choices: DOCK_STYLES },
    { key: "dockBackground", icon: "background", name: "Background", choices: DOCK_BACKGROUNDS },
  ],
  mosaic: [
    { key: "mosaicTheme", icon: "theme", name: "Theme", choices: THEMES },
    { key: "mosaicStyle", icon: "style", name: "Style", choices: MOSAIC_STYLES },
    { key: "mosaicBackground", icon: "background", name: "Background", choices: BACKGROUNDS },
  ],
  curtain: [{ key: "curtainStyle", icon: "style", name: "Style", choices: CURTAIN_STYLES }],
  list: [
    { key: "listStyle", icon: "style", name: "Style", choices: LIST_STYLES },
    { key: "listBackground", icon: "background", name: "Background", choices: CINEMA_BACKGROUNDS, when: (settings) => hasBackground(settings.listStyle) },
    { key: "frameBorder", icon: "background", name: "Border", choices: FRAME_BORDERS, when: (settings) => settings.listStyle === "frame" },
  ],
};

export function switchesOf(settings: Settings): TopItem[] {
  if (!settings.lookButtons) return [];
  return (SWITCHES[settings.look] ?? []).filter(({ when }) => !when || when(settings)).map(({ key, icon, name, choices }) => {
    const at = (from: Settings) => choices.findIndex(({ data }) => data === from[key]);
    const value = (choices[at(settings)] ?? choices[0]).label;
    return {
      icon,
      name,
      value,
      label: `${name}: ${value}`,
      // From the newest settings, as two presses can arrive before Home is drawn again.
      open: () => updateSettings({ [key]: choices[(at(getSettings()) + 1) % choices.length].data }),
    };
  });
}
