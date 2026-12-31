// What each option of a look can be, and its name. For the settings panel, and the buttons on Home that change the same options.
import type { Settings } from "./settings";

export const XBOX_BARS: { data: Settings["xboxBar"]; label: string }[] = [
  { data: "xbox", label: "Icons" },
  { data: "text", label: "Text" },
];
export const CINEMA_STYLES: { data: Settings["cinemaStyle"]; label: string }[] = [
  { data: "classic", label: "Classic" },
  { data: "deck", label: "Deck" },
  { data: "noir", label: "Noir" },
  { data: "shelf", label: "Shelf" },
  { data: "banner", label: "Banner" },
  { data: "premiere", label: "Premiere" },
  { data: "slant", label: "Slant" },
  { data: "logos", label: "Logos" },
];
export const LIST_STYLES: { data: Settings["listStyle"]; label: string }[] = [
  { data: "frame", label: "Frame" },
  { data: "chapter", label: "Chapter" },
];
export const MOSAIC_STYLES: { data: Settings["mosaicStyle"]; label: string }[] = [
  { data: "mosaic", label: "iiSU" },
  { data: "showcase", label: "Showcase" },
  { data: "five", label: "Five" },
  { data: "grid", label: "Grid" },
];
/** From the largest, as zooming goes. */
export const MOSAIC_ZOOMS: { data: Settings["mosaicZoom"]; label: string }[] = [
  { data: "large", label: "Large" },
  { data: "medium", label: "Medium" },
  { data: "small", label: "Small" },
];
export const MOSAIC_FINISHES: { data: Settings["mosaicFinish"]; label: string }[] = [
  { data: "paper", label: "Paper" },
  { data: "soft", label: "Soft" },
];
/** Also for the List look, as are the two below. */
export const CINEMA_BARS: { data: Settings["cinemaBar"]; label: string }[] = [
  ...XBOX_BARS,
  { data: "ps5", label: "PS5" },
  { data: "simple", label: "Simple" },
  { data: "none", label: "None" },
];
export const CURTAIN_STYLES: { data: Settings["curtainStyle"]; label: string }[] = [
  { data: "curtain", label: "Curtain" },
  { data: "stack", label: "Stack" },
  { data: "tilt", label: "Tilt" },
  { data: "reel", label: "Reel" },
];
export const CURTAIN_BARS: { data: Settings["curtainBar"]; label: string }[] = [
  ...XBOX_BARS,
  { data: "none", label: "None" },
];
export const XBOX_BOTTOMS: { data: Settings["xboxBottom"]; label: string }[] = [
  { data: "cards", label: "Info cards" },
  { data: "details", label: "Name and details" },
  { data: "stats", label: "Stats under games" },
  { data: "none", label: "None" },
];
export const CINEMA_BACKGROUNDS: { data: Settings["cinemaBackground"]; label: string }[] = [
  { data: "sharp", label: "Sharp art" },
  { data: "blurred", label: "Blurred art" },
];
/** What only some styles have, for the settings and Home alike. */
export const hasBackground = (style: string) => style !== "noir" && style !== "frame";
export const hasAngle = (style: string) => ["classic", "deck", "noir", "shelf", "banner"].includes(style);
/** The selected cover is so tall in Shelf that nothing fits under its name. */
export const hasBottom = (style: string) => style !== "shelf" && style !== "frame";

export const CINEMA_BOTTOMS: { data: Settings["cinemaBottom"]; label: string }[] = [
  { data: "progress", label: "Progress bar" },
  { data: "none", label: "None" },
];

export const FRAME_BORDERS: { data: Settings["frameBorder"]; label: string }[] = [
  { data: "art", label: "From art" },
  { data: "color", label: "Look color" },
];

/** Home can turn into the game page. Not in Switch Dock and Tiile U, where plain colors would have to become art. */
export const hasMotion = (look: Settings["look"]) => look !== "dock" && look !== "mosaic";

/** On Steam's game page, whatever the look. */
export const GAME_PAGE_STYLES: { data: Settings["gamePageStyle"]; label: string }[] = [
  { data: "bar", label: "Play bar" },
  { data: "menu", label: "Game menu" },
];

/** For the Switch Dock and Tiile U looks. */
export const THEMES: { data: Settings["dockTheme"]; label: string }[] = [
  { data: "light", label: "Light" },
  { data: "dark", label: "Dark" },
  { data: "oled", label: "OLED black" },
];
export const BACKGROUNDS: { data: Settings["mosaicBackground"]; label: string }[] = [
  { data: "plain", label: "Plain" },
  { data: "blurred", label: "Blurred art" },
  { data: "sharp", label: "Sharp art" },
];

/** Only for Switch Dock, as are the two below. */
export const DOCK_STYLES: { data: Settings["dockStyle"]; label: string }[] = [
  { data: "switch", label: "Switch" },
  { data: "switch2", label: "Switch 2" },
];
export const DOCK_BACKGROUNDS: { data: Settings["dockBackground"]; label: string }[] = [
  { data: "plain", label: "Plain" },
  { data: "blurred", label: "Blurred art" },
  { data: "edges", label: "Soft edges" },
  { data: "sharp", label: "Sharp art" },
];
export const DOCK_BARS: { data: Settings["dockBar"]; label: string }[] = [
  { data: "joined", label: "One bar" },
  { data: "separate", label: "Separate buttons" },
];

export const LIBRARY_STYLES: { data: Settings["libraryStyle"]; label: string }[] = [
  { data: "auto", label: "Match look" },
  { data: "wall", label: "Wall" },
  { data: "tiles", label: "Tiles" },
  { data: "list", label: "List" },
];
