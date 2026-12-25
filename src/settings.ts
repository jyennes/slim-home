import { useSyncExternalStore } from "react";

export interface Settings {
  enabled: boolean;
  source: "installed" | "all" | "favorites";
  sort: "recent" | "name" | "playtime";
  sounds: boolean;
  clock24: boolean;
  cards: boolean;
  /** The Media tab. Without it there is nothing to switch between, so Games goes too. */
  media: boolean;
  /** Library and Store beside the tabs. */
  shortcuts: boolean;
  /** Play and options under the logo. */
  buttons: boolean;
  /** Steam's bar of button hints along the bottom. */
  hints: boolean;
  palette: string;
  autoUpdate: boolean;
}

export const DEFAULTS: Settings = {
  enabled: true,
  source: "installed",
  sort: "recent",
  sounds: true,
  clock24: false,
  cards: true,
  media: true,
  shortcuts: true,
  buttons: true,
  hints: true,
  palette: "midnight",
  autoUpdate: true,
};

const KEY = "slim-home:settings";
const listeners = new Set<() => void>();
let current: Settings = read();

function read(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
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
