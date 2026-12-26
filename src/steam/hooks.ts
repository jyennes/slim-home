import { useEffect, useState } from "react";
import type { Settings } from "../settings";
import { clearArtwork } from "./artwork";
import { attempt, steam } from "./globals";
import { Library, librarySignature, readLibrary } from "./library";

const GIVE_UP_AFTER = 10_000;

/** The library, kept current while visible. Undefined until Steam has loaded it. */
export function useLibrary({ source, sort }: Pick<Settings, "source" | "sort">, visible: boolean): Library | undefined {
  const [library, setLibrary] = useState<Library>();
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (!visible) return;
    clearArtwork();
    const started = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      const next = readLibrary({ source, sort });
      if (next) setLibrary((old) => (old && librarySignature(old) === librarySignature(next) ? old : next));
      else if (Date.now() - started > GIVE_UP_AFTER) return setUnavailable(true);
      // Right after login Steam reports an empty library for a few seconds.
      timer = setTimeout(refresh, next?.games.length ? 30_000 : next ? 4000 : 500);
    };
    refresh();
    return () => clearTimeout(timer);
  }, [source, sort, visible]);

  // Caught by the boundary around the home, which shows Steam's own home instead.
  if (unavailable) throw new Error("Steam's library could not be read. A Steam update may have changed it.");
  return library;
}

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
