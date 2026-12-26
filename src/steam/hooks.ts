import { useEffect, useState } from "react";
import type { Settings } from "../settings";
import { clearArtwork } from "./artwork";
import { attempt, steam } from "./globals";
import { librarySignature, readLibrary, readShelves, shelvesSignature } from "./library";

const GIVE_UP_AFTER = 10_000;

/** A reading of Steam's library, kept current while visible, and read again when `key` changes. Undefined until Steam has loaded it. */
function useKept<T>(key: string, visible: boolean, read: () => T | undefined, signature: (value: T) => string, empty: (value: T) => boolean): T | undefined {
  const [value, setValue] = useState<T>();
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (!visible) return;
    clearArtwork();
    const started = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      const next = read();
      if (next) setValue((old) => (old && signature(old) === signature(next) ? old : next));
      else if (Date.now() - started > GIVE_UP_AFTER) return setUnavailable(true);
      // Right after login Steam reports an empty library for a few seconds.
      timer = setTimeout(refresh, !next ? 500 : empty(next) ? 4000 : 30_000);
    };
    refresh();
    return () => clearTimeout(timer);
  }, [key, visible]);

  // Caught by the boundary around the page, which shows Steam's own instead.
  if (unavailable) throw new Error("Steam's library could not be read. A Steam update may have changed it.");
  return value;
}

/** The games on Home. */
export const useLibrary = ({ source, sort }: Pick<Settings, "source" | "sort">, visible: boolean) =>
  useKept(`${source} ${sort}`, visible, () => readLibrary({ source, sort }), librarySignature, (library) => !library.games.length);

/** The lists of our Library page. Changing `tab` reads them again, so that a new favorite is there at once. */
export const useShelves = (sort: Settings["sort"], tab: string, visible: boolean) =>
  useKept(`${sort} ${tab}`, visible, () => readShelves(sort), shelvesSignature, (shelves) => !shelves.all.length);

export function useClock(visible: boolean): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!visible) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(new Date());
      timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50); // on the minute
    };
    tick();
    return () => clearTimeout(timer);
  }, [visible]);
  return now;
}

export interface Battery {
  percent: number;
  charging: boolean;
}

export function useBattery(): Battery | undefined {
  const [battery, setBattery] = useState<Battery>();
  useEffect(() => {
    const registration = attempt(() =>
      steam.client.System.RegisterForBatteryStateChanges((state: any) => {
        if (state?.bHasBattery === false || typeof state?.flLevel !== "number") return setBattery(undefined);
        setBattery({ percent: Math.round(state.flLevel * 100), charging: state.eACState === 2 || state.eACState === 3 });
      }),
    );
    return () => void attempt(() => registration?.unregister?.());
  }, []);
  return battery;
}
