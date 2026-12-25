import { useSyncExternalStore } from "react";

export interface Settings {
  enabled: boolean;
  look: "ps5" | "xbox";
  source: "installed" | "all" | "favorites";
  sort: "recent" | "name" | "playtime";
  /** Choosing a game starts it. Off opens its page first. */
  instantLaunch: boolean;
  sounds: boolean;
  clock24: boolean;
  cards: boolean;
  /** The Media tab. Games always stays. */
  media: boolean;
  /** Library and Store beside the tabs. */
  shortcuts: boolean;
  /** Play and options under the logo. */
  buttons: boolean;
  /** Steam's footer bar, with its button prompts. */
  footer: boolean;
  /** Full-screen art on Steam's game page. */
  gamePage: boolean;
  /** Colour of the PS5 look. The name is from before there were others. */
  palette: string;
  xboxPalette: string;
  autoUpdate: boolean;
}

export const DEFAULTS: Settings = {
  enabled: true,
  look: "ps5",
  source: "installed",
  sort: "recent",
  instantLaunch: true,
  sounds: true,
  clock24: false,
  cards: true,
  media: true,
  shortcuts: true,
  buttons: true,
  footer: true,
  gamePage: true,
  palette: "midnight",
  xboxPalette: "green",
  autoUpdate: true,
};

const KEY = "slim-home:settings";
const listeners = new Set<() => void>();
let current: Settings = read();

function read(): Settings {
  try {
    const { hints, ...saved } = JSON.parse(localStorage.getItem(KEY) ?? "{}");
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
