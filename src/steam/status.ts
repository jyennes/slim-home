// What Steam is doing with a game, in a word or two for its tile.
import { attempt, steam } from "./globals.ts";
import type { Game } from "./library.ts";

/** Steam's numbers for a game's state. The rest need no badge. */
const RUNNING = 4, UPDATE_REQUIRED = 20;
/** Installing, validating, updating and downloading. */
const BUSY = [3, 5, 6, 7];
const PAUSED = [18, 22];
const QUEUED = [19, 23];

/** Steam counts the active download in a store of its own, and is slow to copy it to the game. */
function percent(appid: number, copied: unknown): number {
  const active = attempt(() => steam.downloads.LocalDownloadOverview);
  const done = active?.update_appid === appid
    ? active.overall_percent_complete
    : attempt(() => steam.downloads.GetDownloadItem(appid, "0").overall_percent_complete);
  return Math.max(0, Math.min(100, Math.floor(Number(done ?? copied) || 0)));
}

/** Undefined when there is nothing to say, or when Steam cannot be asked. */
export function statusOf(game: Game): string | undefined {
  // The library is read only now and then, so ask for the game as it is now.
  const now = attempt(() => steam.apps.GetAppOverviewByAppID(game.appid)) ?? game.overview;
  const here = attempt(() => now.local_per_client_data);
  const status = here?.display_status;
  if (status === RUNNING) return "Running";
  if (status === UPDATE_REQUIRED) return "Update";
  if (PAUSED.includes(status)) return "Paused";
  if (QUEUED.includes(status)) return "Queued";
  return BUSY.includes(status) ? `${percent(game.appid, here.status_percentage)}%` : undefined;
}
