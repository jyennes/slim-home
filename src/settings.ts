import { useSyncExternalStore } from "react";

export interface Settings {
  enabled: boolean;
  look: "ps5" | "xbox" | "cinema";
  source: "installed" | "all" | "favorites";
  sort: "recent" | "name" | "playtime";
  /** Choosing a game starts it. Off opens its page first. */
  instantLaunch: boolean;
  clock24: boolean;
  cards: boolean;
  /** The Media tab. Games always stays. */
  media: boolean;
  /** Library and Store beside the tabs. */
  shortcuts: boolean;
  /** Play and options under the logo. */
  buttons: boolean;
  /** Cards about the selected game, under the row in the Xbox look. */
  xboxCards: boolean;
  /** Hours and achievements under each game in the Xbox look. The cards take their place. */
  tileStats: boolean;
  /** The Cinema look can use either of the other looks' top bars, or none. */
  cinemaBar: "xbox" | "ps5" | "none";
  /** Arrows, a bar and the game's number under the cards in the Cinema look. */
  cinemaProgress: boolean;
  /** Steam's footer bar, with its button prompts. */
  footer: boolean;
  /** Full-screen art on Steam's game page. */
  gamePage: boolean;
  /** Colour of the PS5 look. The name is from before there were others. */
  palette: string;
  xboxPalette: string;
  cinemaPalette: string;
  autoUpdate: boolean;
  /** Offer test versions too. Unset until chosen, or until a test version is installed. */
  testVersions?: boolean;
}

export const DEFAULTS: Settings = {
  enabled: true,
  look: "ps5",
  source: "installed",
  sort: "recent",
  instantLaunch: true,
  clock24: false,
  cards: true,
  media: true,
  shortcuts: true,
  buttons: true,
  xboxCards: true,
  tileStats: false,
  cinemaBar: "xbox",
  cinemaProgress: true,
  footer: true,
  gamePage: true,
  palette: "midnight",
  xboxPalette: "green",
  cinemaPalette: "amber",
  autoUpdate: true,
};

const KEY = "slim-home:settings";
const listeners = new Set<() => void>();
let current: Settings = read();

function read(): Settings {
  try {
    const { hints, ...saved } = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    // The first test versions of 0.8.0 called the Cinema look "showcase".
    if (saved.look === "showcase") saved.look = "cinema";
    if (saved.showcasePalette) saved.cinemaPalette ??= saved.showcasePalette;
    // 0.4.0 called the footer setting "hints".
    return { ...DEFAULTS, ...(typeof hints === "boolean" && { footer: hints }), ...saved };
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

export function useSettings(): Settings {
  return useSyncExternalStore(
    (notify) => (listeners.add(notify), () => void listeners.delete(notify)),
    getSettings,
  );
}
