// Colour sets for the home. Text over game art stays white in all of them, because game logos are
// usually white and need a dark backdrop. Values are "r, g, b" so the stylesheet can set opacity.

import type { Settings } from "../settings.ts";
import { gradientVars } from "./gradient.ts";

export interface Palette {
  id: string;
  name: string;
  /** Darkens the game art behind text. */
  shade: string;
  /** Shown when there is no game art. */
  glow: string;
  panel: string;
  panelText: string;
  panelDim: string;
  /** Focus rings and the main button. */
  accent: string;
  onAccent: string;
  /** Only in sets that are a gradient (gradient.ts): its colours, each light enough for `onAccent` on it. */
  stops?: string[];
}

const dark = { panelText: "255, 255, 255", panelDim: "205, 212, 224" };

export const PALETTES: Palette[] = [
  { id: "midnight", name: "Midnight", shade: "5, 7, 12", glow: "39, 50, 74", panel: "28, 32, 41", accent: "255, 255, 255", onAccent: "11, 13, 18", ...dark },
  { id: "white", name: "White", shade: "9, 12, 18", glow: "84, 98, 122", panel: "242, 245, 250", panelText: "16, 20, 28", panelDim: "70, 80, 97", accent: "106, 178, 255", onAccent: "4, 16, 32" },
  { id: "crimson", name: "Crimson", shade: "20, 4, 8", glow: "116, 20, 36", panel: "72, 14, 26", accent: "255, 112, 126", onAccent: "32, 3, 8", ...dark },
  { id: "rose", name: "Rose", shade: "22, 5, 16", glow: "132, 34, 92", panel: "84, 22, 60", accent: "255, 160, 206", onAccent: "38, 4, 26", ...dark },
  { id: "ice", name: "Ice", shade: "4, 13, 23", glow: "26, 88, 130", panel: "16, 50, 78", accent: "146, 212, 255", onAccent: "4, 20, 34", ...dark },
  { id: "violet", name: "Violet", shade: "12, 6, 25", glow: "78, 48, 146", panel: "48, 29, 88", accent: "200, 174, 255", onAccent: "20, 7, 46", ...dark },
  { id: "green", name: "Green", shade: "4, 11, 6", glow: "22, 84, 34", panel: "14, 50, 22", accent: "84, 198, 84", onAccent: "3, 18, 5", ...dark },
  { id: "amber", name: "Amber", shade: "12, 9, 4", glow: "104, 72, 20", panel: "58, 41, 14", accent: "240, 178, 50", onAccent: "28, 18, 2", ...dark },
  { id: "rainbow", name: "Rainbow", shade: "9, 8, 16", glow: "64, 48, 112", panel: "36, 30, 58", accent: "196, 176, 255", onAccent: "14, 10, 26", ...dark,
    stops: ["255, 122, 122", "255, 176, 84", "242, 224, 92", "104, 220, 132", "96, 196, 255", "178, 156, 255", "255, 140, 208"] },
  { id: "sunset", name: "Sunset", shade: "20, 7, 12", glow: "128, 44, 56", panel: "76, 26, 38", accent: "255, 158, 122", onAccent: "36, 8, 8", ...dark,
    stops: ["255, 206, 96", "255, 146, 96", "255, 128, 160", "214, 146, 255"] },
  { id: "ocean", name: "Ocean", shade: "4, 11, 20", glow: "20, 80, 122", panel: "13, 46, 70", accent: "104, 206, 244", onAccent: "3, 18, 30", ...dark,
    stops: ["112, 236, 204", "88, 208, 246", "128, 172, 255"] },
  { id: "aurora", name: "Aurora", shade: "6, 10, 18", glow: "34, 84, 84", panel: "22, 46, 54", accent: "122, 230, 180", onAccent: "6, 20, 22", ...dark,
    stops: ["136, 240, 144", "96, 220, 222", "176, 160, 255"] },
];

/** The plain backgrounds of the Dock and Mosaic looks, the same in every set. On light, a set's glow takes the place of its accent. */
export const PLAIN_COLOURS = {
  dark: { back: "42, 43, 47", text: "255, 255, 255", dim: "200, 203, 210" },
  oled: { back: "0, 0, 0", text: "255, 255, 255", dim: "200, 203, 210" },
  light: { back: "235, 236, 239", text: "38, 40, 46", dim: "84, 88, 98" },
};

/** The Dock look's plain light and dark: a soft fade between two greys, with the colour set in two corners at this strength.
 * Light takes the set's accent, dark its glow. */
export const DOCK_PLAIN = {
  light: { top: "250, 251, 253", bottom: "231, 234, 240", wash: 0.26 },
  dark: { top: "35, 37, 44", bottom: "18, 19, 23", wash: 0.5 },
};

/** A colour for each place in the dock, for light and then dark backgrounds. */
export const DOCK_ICONS = [["#1779ba", "#7cc8ff"], ["#c2410c", "#ffab7a"], ["#0f7f6e", "#6fe0cd"], ["#7c3fc4", "#cba6ff"], ["#2f7d32", "#8fdc92"], ["#a66300", "#ffd166"], ["#5b6478", "#c3cbdc"], ["#c62850", "#ff9db4"], ["#4a55c8", "#b3bbff"], ["#a3348a", "#f7a6e4"], ["#0b7285", "#7fdbe8"]];

export const paletteOf = (id: string): Palette => PALETTES.find((p) => p.id === id) ?? PALETTES[0];

/** Each look remembers its own colour. */
export const paletteKey = (look: Settings["look"]) => (({ ps5: "palette", xbox: "xboxPalette", cinema: "cinemaPalette", dock: "dockPalette", mosaic: "mosaicPalette", gallery: "galleryPalette", curtain: "curtainPalette", frame: "framePalette" }) as const)[look] ?? "palette";

export const paletteVars = (p: Palette) =>
  ({
    "--sh-shade": p.shade,
    "--sh-glow": p.glow,
    "--sh-panel": p.panel,
    "--sh-panel-text": p.panelText,
    "--sh-panel-dim": p.panelDim,
    "--sh-accent": p.accent,
    "--sh-on-accent": p.onAccent,
    ...gradientVars(p),
  }) as Record<string, string>;
