import { attempt, type Loose, steam } from "./globals.ts";
import type { Settings } from "../settings.ts";

export interface Game {
  appid: number;
  /** What Steam's launcher expects. Differs from appid for non-Steam games. */
  gameid: string;
  name: string;
  installed: boolean;
  shortcut: boolean;
  kind: "game" | "app";
  /** Minutes. */
  playtime: number;
  /** Minutes in the last two weeks. */
  recentPlaytime: number;
  /** Unix seconds, 0 when never played. */
  lastPlayed: number;
  reviewPercent?: number;
  sizeOnDisk?: number;
  overview: Loose;
}

export interface Library {
  games: Game[];
  apps: Game[];
}

const TYPE = { game: 1, application: 2, demo: 8, shortcut: 1073741824 };

const positive = (...values: unknown[]): number => {
  for (const value of values) {
    const n = Number(value);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return 0;
};

export function toGame(app: Loose): Game | undefined {
  const type = app?.app_type;
  if (app?.appid == null || !Object.values(TYPE).includes(type)) return undefined;
  const shortcut = type === TYPE.shortcut;
  return {
    appid: Number(app.appid),
    gameid: String(app.m_gameid ?? app.gameid ?? app.appid),
    name: app.display_name || String(app.appid),
    installed: shortcut || !!(app.installed ?? app.local_per_client_data?.installed),
    shortcut,
    kind: type === TYPE.application ? "app" : "game",
    playtime: Math.round(positive(app.minutes_playtime_forever)),
    recentPlaytime: Math.round(positive(app.minutes_playtime_last_two_weeks)),
    lastPlayed: positive(app.rt_last_time_played, app.rt_last_time_locally_played),
    reviewPercent: shortcut ? undefined : positive(app.review_percentage_with_bombs, app.review_percentage) || undefined,
    sizeOnDisk: positive(app.size_on_disk) || undefined,
    overview: app,
  };
}

function members(collection: Loose): Loose[] | undefined {
  let list: Loose[] | undefined;
  for (const key of ["allApps", "visibleApps", "apps"]) {
    const raw = attempt(() => collection?.[key]);
    const items = Array.isArray(raw) ? raw : attempt(() => (raw?.values ? (Array.from(raw.values()) as Loose[]) : undefined));
    if (items?.length) return items;
    list ??= items;
  }
  return list;
}

const collection = (id: string) => members(attempt(() => steam.collections?.GetCollection?.(id)));

export function sortGames(games: Game[], sort: Settings["sort"]): Game[] {
  const byName = (a: Game, b: Game) => a.name.localeCompare(b.name);
  const compare = {
    name: byName,
    recent: (a: Game, b: Game) => b.lastPlayed - a.lastPlayed || byName(a, b),
    playtime: (a: Game, b: Game) => b.playtime - a.playtime || byName(a, b),
  }[sort];
  return [...games].sort(compare);
}

const ids = (apps: Loose[] | undefined) => new Set((apps ?? []).map((app) => Number(app?.appid)));

/** Every game and app that is not hidden, in no order. Undefined while Steam's stores are unavailable. */
function readAll(): Game[] | undefined {
  const lists = [
    collection("type-games"),
    members(attempt(() => steam.collections?.allGamesCollection)),
    members(attempt(() => steam.collections?.allAppsCollection)),
  ].filter((list): list is Loose[] => !!list);
  if (!lists.length) return undefined;

  const hidden = ids(collection("hidden"));
  const all = new Map<number, Game>();
  for (const app of lists.flat()) {
    if (all.has(Number(app?.appid))) continue;
    const game = toGame(app);
    if (game && !hidden.has(game.appid) && app.visible_in_game_list !== false) all.set(game.appid, game);
  }
  return [...all.values()];
}

/** Reads the games for Home, or returns undefined while Steam's stores are unavailable. */
export function readLibrary({ source, sort }: Pick<Settings, "source" | "sort">): Library | undefined {
  const everything = readAll();
  if (!everything) return undefined;
  const favorites = ids(collection("favorite"));
  const wanted = (game: Game) =>
    source === "all" || (source === "favorites" ? favorites.has(game.appid) : game.installed);
  return {
    games: sortGames(everything.filter((g) => g.kind === "game" && wanted(g)), sort),
    apps: sortGames(everything.filter((g) => g.kind === "app" && g.installed), "name"),
  };
}

export interface Group {
  id: string;
  name: string;
  games: Game[];
}

/** The lists of our Library page. Installed has non-Steam games too. */
export interface Shelves extends Record<"installed" | "deck" | "favorites" | "shortcuts" | "all", Game[]> {
  collections: Group[];
}

/** These have a tab of their own, or none in Steam's Library either. */
const NOT_COLLECTIONS = ["favorite", "hidden", "uncategorized"];

export function readShelves(sort: Settings["sort"]): Shelves | undefined {
  const everything = readAll();
  if (!everything) return undefined;
  const games = sortGames(everything.filter((g) => g.kind === "game"), sort);
  const apps = sortGames(everything.filter((g) => g.kind === "app" && g.installed), "name");
  const every = [...games, ...apps];
  const within = (apps: Loose[] | undefined) => {
    const wanted = ids(apps);
    return every.filter((game) => wanted.has(game.appid));
  };
  const own = attempt(() => Array.from(steam.collections?.userCollections ?? []) as Loose[]) ?? [];
  return {
    installed: every.filter((g) => g.installed),
    deck: within(collection("deck-games") ?? members(attempt(() => steam.collections?.deckGamesCollection))),
    favorites: within(collection("favorite")),
    shortcuts: games.filter((g) => g.shortcut),
    all: every,
    collections: own
      .map((c) => ({ id: String(attempt(() => c.id) ?? ""), name: String(attempt(() => c.displayName) ?? ""), games: within(members(c)) }))
      .filter(({ id, name, games }) => id && name && games.length && !NOT_COLLECTIONS.includes(id))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

/** The game Steam means by an id, whether or not it is shown on Home. Non-Steam games have two ids. */
export function findGame(id: string): Game | undefined {
  const known = attempt(() => toGame(steam.apps.GetAppOverviewByGameID(id))) ?? attempt(() => toGame(steam.apps.GetAppOverviewByAppID(Number(id))));
  if (known) return known;
  const all = readLibrary({ source: "all", sort: "name" });
  return all && [...all.games, ...all.apps].find((game) => game.gameid === id || String(game.appid) === id);
}

/** The game before or after this one, or none at the ends. A game not in the list leads to its start or end. */
export function neighbour(games: Game[], appid: number | undefined, by: 1 | -1): Game | undefined {
  const index = games.findIndex((game) => game.appid === appid);
  return index < 0 ? games.at(by > 0 ? 0 : -1) : games[index + by];
}

const signature = (games: Game[]) =>
  games.map((g) => [g.appid, g.name, g.installed, g.playtime, g.recentPlaytime, g.lastPlayed, g.reviewPercent, g.sizeOnDisk].join(":")).join("|");
/** Changes only when something visible on the home would change. */
export const librarySignature = (lib: Library) => signature([...lib.games, ...lib.apps]);
/** The same for our Library page. Every game is in `all`, so the other lists only need their members. */
export const shelvesSignature = ({ all, deck, favorites, collections }: Shelves) =>
  JSON.stringify([signature(all), ...[deck, favorites, ...collections.map((c) => c.games)].map((list) => list.map((g) => g.appid)), collections.map((c) => [c.id, c.name])]);

export function achievementsOf(game: Game): { unlocked: number; total: number } | undefined {
  if (game.shortcut) return undefined;
  const cache = steam.achievements;
  const entry =
    attempt(() => cache?.m_achievementProgress?.mapCache?.get?.(game.appid)) ??
    attempt(() => cache?.GetAchievementProgress?.(game.appid));
  const total = positive(entry?.total);
  return total ? { total, unlocked: Math.min(total, positive(entry?.unlocked)) } : undefined;
}
