import { attempt, steam } from "./globals.ts";
import type { Game } from "./library.ts";

export interface Artwork {
  cover: string[];
  /** Those of the covers that the user set. */
  chosen: string[];
  hero: string[];
  /** Those of the hero art that are only banners, with the name on them. */
  banners: string[];
  /** About twice as wide as it is tall, with the name on it. */
  wide: string[];
  logo: string[];
}

// Each list is tried in order until an image loads: the user's custom art first, then Steam's
// local copy, then the store's servers.
const cache = new Map<number, Artwork>();

function fromSteam(game: Game, ...methods: string[]): string[] {
  return methods.flatMap((name) => {
    const result = attempt(() => steam.apps?.[name]?.(game.overview));
    return (Array.isArray(result) ? result : [result]).filter((url): url is string => typeof url === "string" && !!url);
  });
}

function hosted(game: Game, file: string): string[] {
  if (game.shortcut) return [];
  return [
    `https://steamloopback.host/assets/${game.appid}/${file}`,
    `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.appid}/${file}`,
  ];
}

/** Looked up only for games being drawn, so library size does not matter. */
export function artworkOf(game: Game): Artwork {
  const known = cache.get(game.appid);
  if (known) return known;
  const unique = (urls: string[]) => [...new Set(urls)];
  const wide = [
    ...fromSteam(game, "GetCustomLandcapeImageURLs", "GetCustomLandscapeImageURLs", "GetLandscapeImageURLForApp"),
    ...hosted(game, "header.jpg"),
  ];
  const hero = unique([...fromSteam(game, "GetCustomHeroImageURLs"), ...hosted(game, "library_hero.jpg"), ...wide]);
  const chosen = fromSteam(game, "GetCustomVerticalCapsuleURLs");
  const art: Artwork = {
    chosen,
    cover: unique([
      ...chosen,
      ...fromSteam(game, "GetVerticalCapsuleURLForApp", "GetCachedVerticalImageURLForApp"),
      ...hosted(game, "library_600x900.jpg"),
      ...wide,
    ]),
    hero,
    banners: wide,
    wide: unique([...wide, ...hero]),
    logo: unique([...fromSteam(game, "GetCustomLogoImageURLs"), ...hosted(game, "logo.png")]),
  };
  cache.set(game.appid, art);
  return art;
}

/** Links that gave no image, so that they are not tried again each time a game is selected. */
const broken = new Set<string>();
/** The last images that were loaded, latest last. Holding on to them keeps them decoded, so they can be shown at once. */
const loaded = new Map<string, HTMLImageElement>();
/** The selected game and its neighbours, art and logo each, and some more. */
const KEPT = 16;

/** Forget looked-up art, so artwork the user just changed is picked up: Steam gives that a new link. So images are kept, or Home would
 * have to load again what was on screen a moment ago. */
export const clearArtwork = () => (cache.clear(), broken.clear());

export const markBroken = (url: string) => void broken.add(url);
/** The place of the first link that may work. Past the end when none does. */
export const firstUsable = (urls: string[]) => {
  const at = urls.findIndex((url) => !broken.has(url));
  return at < 0 ? urls.length : at;
};

/** What `firstLoadable` would find, when that is known already: null for nothing, and undefined when it has yet to load. */
export function readyImage(urls: string[]): string | null | undefined {
  const url = urls[firstUsable(urls)];
  return url === undefined ? null : loaded.has(url) ? url : undefined;
}

/** The same, as the image itself. */
export const readyPicture = (urls: string[]) => loaded.get(readyImage(urls) ?? "");

/** Load and decode the first working image, so showing it never flashes half-drawn. */
export async function firstLoadable(urls: string[]): Promise<string | undefined> {
  for (const url of urls) {
    if (broken.has(url)) continue;
    const image = loaded.get(url) ?? new Image();
    if (!image.src) image.src = url;
    try {
      await image.decode();
      loaded.delete(url);
      loaded.set(url, image);
      if (loaded.size > KEPT) loaded.delete(loaded.keys().next().value!);
      return url;
    } catch {
      markBroken(url);
    }
  }
  return undefined;
}
