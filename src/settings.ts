import { useSyncExternalStore } from "react";

export interface Settings {
  enabled: boolean;
  look: "ps5" | "xbox" | "cinema" | "dock" | "mosaic" | "curtain" | "list";
  source: "installed" | "all" | "favorites";
  sort: "recent" | "name" | "playtime";
  /** Our Library, in place of Steam's. */
  library: boolean;
  /** Read it with `libraryStyleOf`. "auto" goes with the look. Covers side by side, pages of square tiles that go with the Mosaic look, or names with the selected game's art beside them. */
  libraryStyle: "auto" | "wall" | "tiles" | "list";
  /** Its own order. Unset until chosen there: the same as Home. */
  librarySort?: Settings["sort"];
  /** The selected cover opens into wide art, in Wall. */
  libraryWide: boolean;
  /** Choosing a game starts it. Off, as it is until chosen, opens its page first. */
  instantLaunch: boolean;
  clock24: boolean;
  cards: boolean;
  /** The Media tab. Games always stays. */
  media: boolean;
  /** Library and Store beside the tabs. */
  shortcuts: boolean;
  /** Play and options under the logo. */
  buttons: boolean;
  /** The Xbox look's top bar: round buttons ("xbox"), or a few words at the right. */
  xboxBar: "xbox" | "text";
  /** Under the row in the Xbox look: cards, the selected game's name and facts, or hours and achievements under each game. */
  xboxBottom: "cards" | "details" | "stats" | "none";
  /** The Cinema look: a big title beside covers ("classic"), Steam's own layout, with the first game as a wide tile ("deck"), black with the art coming out of it ("noir"), large covers with the selected one in the middle ("shelf"), covers along the bottom ("banner"), centred ("premiere"), slanted wide tiles ("slant"), or logos in place of covers ("logos"). */
  cinemaStyle: "classic" | "deck" | "noir" | "shelf" | "banner" | "premiere" | "slant" | "logos";
  /** The Cinema look can use any of the other looks' top bars, a simple one of its own, or none. */
  cinemaBar: "xbox" | "text" | "ps5" | "simple" | "none";
  /** The art behind every style but Noir, which is black. */
  cinemaBackground: "sharp" | "blurred";
  /** Covers beside the selected one are turned towards it, in the styles with upright covers. */
  cinemaAngled: boolean;
  /** Under the cards in the Cinema look: arrows, a bar and the game's number, or nothing. */
  cinemaBottom: "progress" | "none";
  /** The Dock look's row: the selected game is larger ("switch"), or every game is large, with the dock close under them and a ring around the selected one ("switch2"). */
  dockStyle: "switch" | "switch2";
  /** Colours of everything but the games in the Dock look. OLED is black, so those pixels are off. */
  dockTheme: "light" | "dark" | "oled";
  /** Behind the games in the Dock look, in any theme: a plain colour, or the selected game's art. "edges" is clear in the middle, and goes soft and into the theme's colour towards the edges. */
  dockBackground: "plain" | "blurred" | "edges" | "sharp";
  /** Steam's places in the Dock look: on one bar, or each a button of its own. */
  dockBar: "joined" | "separate";
  /** The Mosaic look's tiles: different sizes, small ones beside a large preview, or five large ones. */
  mosaicStyle: "mosaic" | "showcase" | "five" | "grid";
  /** How large the tiles of the Grid style are. L2 and R2 change it too. */
  mosaicZoom: "large" | "medium" | "small";
  /** What the bars, the dock and the plain background look like: dotted paper, or soft and raised. */
  mosaicFinish: "paper" | "soft";
  /** Colours of everything but the games in the Mosaic look. OLED is black, so those pixels are off. */
  mosaicTheme: "light" | "dark" | "oled";
  /** Behind the tiles in the Mosaic look, in any theme: paper (dotted, but plain black in OLED), or the selected game's art. */
  mosaicBackground: "plain" | "blurred" | "sharp";
  /** The Panorama look: big art, in one of four ways to go through it. In code it has the name of its first style, Curtain. */
  curtainStyle: "curtain" | "stack" | "tilt" | "reel";
  /** The Panorama look's top bar: a few words, round buttons, or none. */
  curtainBar: "text" | "xbox" | "none";
  /** The List look goes up and down: small tiles beside a window with the art ("frame"), or names ("chapter"). */
  listStyle: "frame" | "chapter";
  listBar: Settings["cinemaBar"];
  /** The art behind the names in Chapter. In Frame the art is the window. */
  listBackground: Settings["cinemaBackground"];
  /** Under the names in Chapter. */
  listBottom: Settings["cinemaBottom"];
  /** Around the window in the Frame style: the main colour of the art, or the colour set. */
  frameBorder: "art" | "color";
  /** Buttons in Home's top bar or dock that change the look's style and background, in every look that has them. */
  lookButtons: boolean;
  /** The art behind Home moves slowly while someone is using it. Not in Panorama, where the covers do. */
  movingBackground: boolean;
  /** A thumb going round a trackpad moves through the games, on Home and in our Library. */
  trackpadWheel: boolean;
  /** Steam's menus as floating cards, in any look. Read the parts with `floating`, as this turns all of them off. */
  floatMenus: boolean;
  /** Steam's sidebars, and the options of a game. */
  floatSides: boolean;
  floatOptions: boolean;
  /** Steam's footer bar, with its button prompts. */
  footer: boolean;
  /** Steam's top bar and footer, on every page, are thinner. */
  thinBars: boolean;
  /** Full-screen art on Steam's game page. */
  gamePage: boolean;
  /** On that art: a bar along the bottom, or a list at the right like a game's own menu. */
  gamePageStyle: "bar" | "menu";
  /** Home turns into that page, and back, in the looks where it can (`hasMotion`). Read it with `pageMotionOf`. Unset until chosen: it goes with the look. */
  pageMotion?: boolean;
  /** Our games in place of the game slideshow, if that is the screensaver chosen in Steam. */
  screensaver: boolean;
  /** Colour of the PS5 look. The name is from before there were others. */
  palette: string;
  xboxPalette: string;
  cinemaPalette: string;
  dockPalette: string;
  /** The Switch 2 style of the Dock look has a colour of its own. */
  dockTwoPalette: string;
  mosaicPalette: string;
  curtainPalette: string;
  listPalette: string;
  autoUpdate: boolean;
  /** Offer test versions too. Unset until chosen, or until a test version is installed. */
  testVersions?: boolean;
}

export const SORTS: { data: Settings["sort"]; label: string }[] = [
  { data: "recent", label: "Recently played" },
  { data: "name", label: "Name" },
  { data: "playtime", label: "Most played" },
];

export const DEFAULTS: Settings = {
  enabled: true,
  look: "ps5",
  source: "installed",
  sort: "recent",
  library: false,
  libraryStyle: "auto",
  libraryWide: false,
  instantLaunch: false,
  clock24: false,
  cards: true,
  media: false,
  shortcuts: true,
  buttons: true,
  xboxBar: "xbox",
  xboxBottom: "cards",
  cinemaStyle: "classic",
  cinemaBar: "xbox",
  cinemaBackground: "sharp",
  cinemaAngled: true,
  cinemaBottom: "none",
  dockStyle: "switch",
  dockTheme: "dark",
  dockBackground: "sharp",
  dockBar: "joined",
  mosaicStyle: "mosaic",
  mosaicZoom: "medium",
  mosaicFinish: "paper",
  mosaicTheme: "light",
  mosaicBackground: "plain",
  curtainStyle: "curtain",
  curtainBar: "text",
  listStyle: "frame",
  listBar: "ps5",
  listBackground: "sharp",
  listBottom: "none",
  frameBorder: "art",
  lookButtons: true,
  movingBackground: false,
  trackpadWheel: false,
  floatMenus: false,
  floatSides: true,
  floatOptions: true,
  footer: true,
  thinBars: false,
  gamePage: true,
  gamePageStyle: "bar",
  screensaver: true,
  palette: "midnight",
  xboxPalette: "green",
  cinemaPalette: "amber",
  dockPalette: "midnight",
  dockTwoPalette: "halo",
  mosaicPalette: "violet",
  curtainPalette: "midnight",
  listPalette: "midnight",
  autoUpdate: true,
};

/** What belongs to one look only: its colour and its options. */
export const LOOK_SETTINGS: Record<Settings["look"], (keyof Settings)[]> = {
  ps5: ["palette", "media", "shortcuts", "buttons", "cards"],
  xbox: ["xboxPalette", "xboxBar", "xboxBottom"],
  cinema: ["cinemaPalette", "cinemaStyle", "cinemaBar", "cinemaBackground", "cinemaAngled", "cinemaBottom"],
  dock: ["dockPalette", "dockTwoPalette", "dockStyle", "dockTheme", "dockBackground", "dockBar"],
  mosaic: ["mosaicPalette", "mosaicStyle", "mosaicZoom", "mosaicFinish", "mosaicTheme", "mosaicBackground"],
  curtain: ["curtainPalette", "curtainStyle", "curtainBar"],
  list: ["listPalette", "listStyle", "listBar", "listBackground", "listBottom", "frameBorder"],
};

export const lookDefaults = (look: Settings["look"]): Partial<Settings> => Object.fromEntries(LOOK_SETTINGS[look].map((key) => [key, DEFAULTS[key]]));
/** Everything, for every look. Test versions stay as chosen: they are about which version is installed. */
export const allDefaults = (): Partial<Settings> => ({ ...DEFAULTS, librarySort: undefined, pageMotion: undefined });

/** The style our Library is in: unless one is chosen, Tiles with the Mosaic look, which it is made for, and Wall with the others. */
export const libraryStyleOf = ({ libraryStyle, look }: Settings) => (libraryStyle !== "auto" ? libraryStyle : look === "mosaic" ? "tiles" : "wall");

/** Whether Home turns into the game page: unless chosen, where Home shows the game's logo, which then glides to its place there. The others have its name as text. */
export const pageMotionOf = ({ pageMotion, look, cinemaStyle }: Settings) =>
  pageMotion ?? !(look === "xbox" || (look === "cinema" && ["classic", "shelf", "banner"].includes(cinemaStyle)));

const FLOATS = ["floatSides", "floatOptions"] as const;
/** Which menus float now. */
export const floating = (settings: Settings) =>
  Object.fromEntries(FLOATS.map((part) => [part, settings.floatMenus && settings[part]])) as Record<(typeof FLOATS)[number], boolean>;

const KEY = "slim-home:settings";
const listeners = new Set<() => void>();
let current: Settings = read();

/** Fills in what is missing, and keeps choices made in older versions. */
export function upgrade({ hints, xboxCards, tileStats, cinemaProgress, galleryLayout, galleryBackground, galleryAngled, galleryPalette, framePalette, gamePageMotion, cinemaMotion, ...saved }: Record<string, any>): Settings {
  // 1.0.4-beta.12 had it for the Deck style only, and off unless chosen. What came before that was another one, which nobody chose this for.
  if (cinemaMotion === true) saved.pageMotion ??= true;
  // The first test versions of 0.8.0 called the Cinema look "showcase".
  if (saved.look === "showcase") saved.look = "cinema";
  if (saved.showcasePalette) saved.cinemaPalette ??= saved.showcasePalette;
  // What is at the bottom was on / off settings until the last test versions of 0.8.0.
  if (xboxCards === false) saved.xboxBottom ??= tileStats ? "stats" : "none";
  if (typeof cinemaProgress === "boolean") saved.cinemaBottom ??= cinemaProgress ? "progress" : "none";
  // Cinema could show game details at the bottom until 0.8.0-beta.21.
  if (saved.cinemaBottom === "details") delete saved.cinemaBottom;
  // Mosaic's theme and background were one setting in its first test versions. Art was always dark.
  if (["light", "dark", "art"].includes(saved.mosaicBackground)) {
    saved.mosaicTheme ??= saved.mosaicBackground === "light" ? "light" : "dark";
    saved.mosaicBackground = saved.mosaicBackground === "art" ? "sharp" : "plain";
  }
  // So were the Dock look's, until 0.8.0-beta.22.
  if (["art", "light", "dark", "oled"].includes(saved.dockBackground)) {
    saved.dockTheme ??= saved.dockBackground === "art" ? "dark" : saved.dockBackground;
    saved.dockBackground = saved.dockBackground === "art" ? "sharp" : "plain";
  }
  // Logos went from Gallery to Cinema after 1.0.2-beta.5. Whoever has it on Home keeps it.
  if (galleryLayout === "logos" && saved.look === "gallery") Object.assign(saved, { look: "cinema", cinemaStyle: "logos" });
  // Edge, first in Mosaic and then in Panorama, is gone since 1.0.3-beta.5. Panorama's first style takes its place.
  if (saved.mosaicStyle === "edge") {
    if (saved.look === "mosaic") Object.assign(saved, { look: "curtain", curtainStyle: "curtain" });
    delete saved.mosaicStyle;
  }
  if (saved.curtainStyle === "edge") delete saved.curtainStyle;
  // After 1.0.3-beta.5 the Gallery look (Spotlight) became two styles of Cinema, and Frame became List, with Cinema's Chapter.
  // Whoever has one on Home keeps all of it, with the colour and bar it had. What was chosen for a look that is not on gives way.
  if (saved.look === "gallery") {
    const banner = galleryLayout === "banner";
    Object.assign(saved, { look: "cinema", cinemaStyle: banner ? "banner" : "shelf", cinemaBar: "simple", cinemaBottom: "none", cinemaBackground: banner ? "sharp" : galleryBackground ?? "blurred", cinemaAngled: galleryAngled ?? true, cinemaPalette: galleryPalette ?? "midnight" });
  }
  if (saved.look === "frame") Object.assign(saved, { look: "list", listStyle: "frame" });
  if (framePalette) saved.listPalette ??= framePalette;
  if (saved.cinemaStyle === "chapter") {
    const { cinemaPalette = DEFAULTS.cinemaPalette, cinemaBar = DEFAULTS.cinemaBar, cinemaBottom = DEFAULTS.cinemaBottom } = saved;
    if (saved.look === "cinema") Object.assign(saved, { look: "list", listStyle: "chapter", listPalette: cinemaPalette, listBar: cinemaBar, listBottom: cinemaBottom });
    delete saved.cinemaStyle;
  }
  // 0.8.0-beta.15 had a switch for each menu, all off, and none for the whole.
  if (saved.floatMenus === undefined && "floatSides" in saved) {
    saved.floatMenus = FLOATS.some((part) => saved[part]);
    if (!saved.floatMenus) for (const part of FLOATS) delete saved[part];
  }
  // Button prompts could float until 0.8.0-beta.17.
  delete saved.floatPrompts;
  // Home's own buttons could float until 0.8.0-beta.20. It took every look's own bar away.
  delete saved.floatBar;
  // A switch in 1.0.3-beta.1 only. Gradients always move now.
  delete saved.movingColor;
  // 0.4.0 called the footer setting "hints".
  return { ...DEFAULTS, ...(typeof hints === "boolean" && { footer: hints }), ...saved };
}

function read(): Settings {
  try {
    return upgrade(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
  } catch {
    return { ...DEFAULTS };
  }
}

export const getSettings = () => current;

export function updateSettings(patch: Partial<Settings>) {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* still applies until Steam restarts */
  }
  listeners.forEach((notify) => notify());
}

export const watchSettings = (notify: () => void) => (listeners.add(notify), () => void listeners.delete(notify));
export const useSettings = (): Settings => useSyncExternalStore(watchSettings, getSettings);
