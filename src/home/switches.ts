// The buttons on Home that change the look's own style and background. Each press goes to the next choice, and round again.
// They change the same options as the settings panel, so the choices come from the same lists.
import { BACKGROUNDS, CINEMA_STYLES, CURTAIN_STYLES, FRAME_BORDERS, GALLERY_BACKGROUNDS, GALLERY_LAYOUTS, MOSAIC_STYLES, THEMES } from "../choices.ts";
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
  cinema: [{ key: "cinemaStyle", icon: "style", name: "Style", choices: CINEMA_STYLES }],
  dock: [
    { key: "dockTheme", icon: "theme", name: "Theme", choices: THEMES },
    { key: "dockBackground", icon: "background", name: "Background", choices: BACKGROUNDS },
  ],
  mosaic: [
    { key: "mosaicTheme", icon: "theme", name: "Theme", choices: THEMES },
    { key: "mosaicStyle", icon: "style", name: "Style", choices: MOSAIC_STYLES },
    // Edge has no room around its tiles to see one. Last, so that the style button stays put when this one goes.
    { key: "mosaicBackground", icon: "background", name: "Background", choices: BACKGROUNDS, when: (settings) => settings.mosaicStyle !== "edge" },
  ],
  gallery: [
    { key: "galleryLayout", icon: "style", name: "Layout", choices: GALLERY_LAYOUTS },
    { key: "galleryBackground", icon: "background", name: "Background", choices: GALLERY_BACKGROUNDS, when: (settings) => settings.galleryLayout === "shelf" },
  ],
  curtain: [{ key: "curtainStyle", icon: "style", name: "Style", choices: CURTAIN_STYLES }],
  frame: [{ key: "frameBorder", icon: "style", name: "Border", choices: FRAME_BORDERS }],
};

export function switchesOf(settings: Settings): TopItem[] {
  if (!settings.lookButtons) return [];
  return (SWITCHES[settings.look] ?? []).filter(({ when }) => !when || when(settings)).map(({ key, icon, name, choices }) => {
    const at = (from: Settings) => choices.findIndex(({ data }) => data === from[key]);
    return {
      icon,
      label: `${name}: ${(choices[at(settings)] ?? choices[0]).label}`,
      // From the newest settings, as two presses can arrive before Home is drawn again.
      open: () => updateSettings({ [key]: choices[(at(getSettings()) + 1) % choices.length].data }),
    };
  });
}
