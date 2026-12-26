// Which art is behind the Showcase look, and how it changes. Pure, so tests/layers.test.ts can check it.

export interface Layer {
  /** Counts up, because the same game can be on its way in twice. */
  key: number;
  id?: number;
  /** Missing when the game has no art. */
  url?: string;
  /** Grow out of a card, or just fade in. */
  move: "none" | "fade" | "grow";
  /** The card it grows from. 0 is the first. */
  slot: number;
}

/** Cards that fit across the screen, counting the one cut off by its edge. */
export const SLOTS = 4;
/** Milliseconds for art to fill the screen. */
export const GROW = 450;

/** New art always goes on top, and art under it stays until something above has filled the screen. So pressing again before
 * a move has finished never uncovers the background or makes art jump. */
export function changeArt(layers: Layer[], art: { id?: number; url?: string }, slot: number): Layer[] {
  const top = layers.at(-1);
  if (top && top.id === art.id) return layers;
  const move = top && slot >= 0 && slot < SLOTS ? "grow" : "fade";
  // If Steam is too busy to finish any, the one that already fills the screen is the one to keep.
  const under = layers.length > 4 ? [layers[0], ...layers.slice(-3)] : layers;
  return [...under, { ...art, key: (top?.key ?? 0) + 1, move, slot: Math.max(0, slot) }];
}

/** This art now fills the screen, so nothing under it can be seen. */
export function finishArt(layers: Layer[], key: number | undefined): Layer[] {
  const at = layers.findIndex((layer) => layer.key === key);
  return at < 0 ? layers : [{ ...layers[at], move: "none" }, ...layers.slice(at + 1)];
}

/** The largest title, in u() units, that fits the space: long names and long words get smaller. */
export function titleSize(name: string, width: number): number {
  const word = Math.max(1, ...name.split(/\s+/).map((part) => part.length));
  const size = name.length <= 14 ? 76 : name.length <= 30 ? 60 : 44;
  return Math.max(30, Math.min(size, Math.floor(width / (word * 0.74))));
}
