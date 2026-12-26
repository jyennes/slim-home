// Where the Mosaic look's tiles go, and which one is next in each direction. No React and no page, so tests/grid.test.ts can check it.

/** In cells. `x` counts on across pages. */
export interface Slot {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Direction = "up" | "down" | "left" | "right";

export const PAGE_COLUMNS = 7;
export const PAGE_ROWS = 3;

// Each fills a page exactly, in the order games are given: [x, y, w, h].
/** The latest game is large, with the next ones around it. */
const FIRST = [[0, 0, 3, 2], [3, 0, 2, 1], [5, 0, 1, 1], [6, 0, 1, 1], [3, 1, 1, 2], [4, 1, 1, 1], [5, 1, 2, 2], [0, 2, 1, 1], [1, 2, 2, 1], [4, 2, 1, 1]];
const REST = [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 2, 2], [4, 0, 1, 1], [5, 0, 2, 1], [0, 1, 2, 1], [4, 1, 1, 2], [5, 1, 1, 1], [6, 1, 1, 1], [0, 2, 1, 1], [1, 2, 1, 1], [2, 2, 2, 1], [5, 2, 2, 1]];

export const pageOf = (index: number) => (index < FIRST.length ? 0 : 1 + Math.floor((index - FIRST.length) / REST.length));
export const pageCount = (count: number) => pageOf(Math.max(0, count - 1)) + 1;
/** The first tile on a page. The one after its last is the next page's. */
export const pageStart = (page: number) => (page <= 0 ? 0 : FIRST.length + (page - 1) * REST.length);

export function slotOf(index: number): Slot {
  const page = pageOf(index);
  const [x, y, w, h] = (page ? REST : FIRST)[index - pageStart(page)];
  return { x: page * PAGE_COLUMNS + x, y, w, h };
}

/** The first tile of the page before or after, or undefined at either end. */
export function turnPage(index: number, by: 1 | -1, count: number): number | undefined {
  const page = pageOf(index) + by;
  return page < 0 || page >= pageCount(count) ? undefined : pageStart(page);
}

/** The nearest tile that way, or undefined at an edge. Only looks at nearby pages, however many games there are. */
export function neighbourOf(index: number, direction: Direction, count: number): number | undefined {
  const from = slotOf(index);
  const page = pageOf(index);
  const sideways = direction === "left" || direction === "right";
  let best: number | undefined;
  let least = Infinity;
  for (let i = pageStart(page - 1); i < Math.min(count, pageStart(page + 2)); i++) {
    if (!sideways && pageOf(i) !== page) continue;
    const to = slotOf(i);
    const gap = { left: from.x - to.x - to.w, right: to.x - from.x - from.w, up: from.y - to.y - to.h, down: to.y - from.y - from.h }[direction];
    if (gap < 0) continue;
    const [a, aSize, b, bSize] = sideways ? [from.y, from.h, to.y, to.h] : [from.x, from.w, to.x, to.w];
    const beside = a < b + bSize && b < a + aSize;
    // A page that is not full has holes. Sideways can step around them; up and down must be in line, so down still reaches the dock.
    if (!beside && !sideways) continue;
    const distance = (beside ? 0 : 1000) + gap * 10 + Math.abs(a - b);
    if (distance < least) (least = distance), (best = i);
  }
  return best;
}
