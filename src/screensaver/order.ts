// The order of the games in the screensaver.
import type { Game } from "../steam/library.ts";

/** How many games it goes round. */
const MOST = 60;

/** The ones played last, shuffled, so that each time starts with another. */
export function shuffled(games: Game[], random = Math.random): Game[] {
  const list = [...games].sort((a, b) => b.lastPlayed - a.lastPlayed).slice(0, MOST);
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
