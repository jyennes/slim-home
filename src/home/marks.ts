// The size of a game's logo, in the Logos style of the Cinema look (in u() units) and on the small tiles of the Tiile U look.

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

/** The same for a square tile, as shares of its side. */
export function squareMark(width: number, height: number): { width: number; height: number } {
  const shape = width / height;
  const tall = Math.min(Math.sqrt(0.34 / shape), 0.7, 0.86 / shape);
  return { width: tall * shape, height: tall };
}

/** Around the middle, with a soft edge of the opposite brightness, so that black logos can be seen on dark art. */
export function drawMark(brush: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number, edge: number) {
  const draw = () => brush.drawImage(image, x - width / 2, y - height / 2, width, height);
  brush.filter = `grayscale(1) invert(1) contrast(1.6) blur(${edge}px)`;
  draw();
  brush.filter = "none";
  draw();
}
