// The size of a game's logo in the Logos layout of the Gallery look. Sizes are in u() units.

/** The selected logo's box. The others are the same box, scaled. */
export const MARK = { width: 300, height: 146, margin: 7 };
/** What every logo covers, if it fits. Generous, as many files have empty space around the logo. */
const AREA = 30000;

/** Logos of any shape should look the same size, so they get the same area and not the same height. Fits in the box, with room for the edge around them. */
export function markSize(width: number, height: number): { width: number; height: number } {
  const shape = width / height;
  const tall = Math.min(Math.sqrt(AREA / shape), MARK.height - 2 * MARK.margin, (MARK.width - 2 * MARK.margin) / shape);
  return { width: tall * shape, height: tall };
}
