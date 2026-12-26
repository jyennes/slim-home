import { attempt, steam } from "./globals.ts";
import type { Game } from "./library.ts";

export interface Artwork {
  cover: string[];
  hero: string[];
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
  const art: Artwork = {
    cover: unique([
      ...fromSteam(game, "GetCustomVerticalCapsuleURLs", "GetVerticalCapsuleURLForApp", "GetCachedVerticalImageURLForApp"),
      ...hosted(game, "library_600x900.jpg"),
      ...wide,
    ]),
    hero,
    wide: unique([...wide, ...hero]),
    logo: unique([...fromSteam(game, "GetCustomLogoImageURLs"), ...hosted(game, "logo.png")]),
  };
  cache.set(game.appid, art);
  return art;
}

/** Forget looked-up art, so artwork the user just changed is picked up. */
export const clearArtwork = () => cache.clear();

/** Load and decode the first working image, so showing it never flashes half-drawn. */
export async function firstLoadable(urls: string[]): Promise<string | undefined> {
  for (const url of urls) {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
      return url;
    } catch {
      /* try the next one */
    }
  }
  return undefined;
}
