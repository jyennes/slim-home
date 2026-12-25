// Which art is behind the Showcase look, and how it changes. Pure, so tests/layers.test.ts can check it.

export interface Layer {
  id: number;
  url: string;
  /** Grow out of a card, shrink back into one, or just fade in. */
  move: "none" | "fade" | "grow" | "shrink";
  /** The card it grows from or shrinks to. 0 is the first. */
  slot: number;
}

/** Cards that fit across the screen, counting the one cut off by its edge. */
export const SLOTS = 4;

/** The art being shown, or on its way in. */
const current = (layers: Layer[]) => layers.filter((layer) => layer.move !== "shrink").at(-1);

/** `by` is how far the selection moved: ahead, new art grows out of its card; back, the old art returns to its own. */
export function changeArt(layers: Layer[], art: { id: number; url: string }, by: number): Layer[] {
  const old = current(layers);
  if (old?.id === art.id) return layers;
  const slot = Math.abs(by) - 1;
  if (!old || slot < 0 || slot >= SLOTS) return [...(old ? [old] : []), { ...art, move: "fade", slot: 0 }];
  return by > 0 ? [old, { ...art, move: "grow", slot }] : [{ ...art, move: "none", slot: 0 }, { ...old, move: "shrink", slot }];
}

/** Once a change has finished, only the art being shown is kept. */
export const settleArt = (layers: Layer[]): Layer[] => layers.length < 2 ? layers : [{ ...current(layers)!, move: "none" }];

/** The largest title, in u() units, that fits the space: long names and long words get smaller. */
export function titleSize(name: string, width: number): number {
  const word = Math.max(1, ...name.split(/\s+/).map((part) => part.length));
  const size = name.length <= 14 ? 76 : name.length <= 30 ? 60 : 44;
  return Math.max(30, Math.min(size, Math.floor(width / (word * 0.74))));
}
