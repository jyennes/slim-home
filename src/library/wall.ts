// Where the Library's covers go, and which one is next. No React and no page, so tests/wall.test.ts can check it.
// Sizes are in u() units: 1/1280 of the screen width.
import { PAGE_COLUMNS, PAGE_ROWS } from "../home/grid.ts";
import { scrollRow } from "../home/nav.ts";

export type Way = "up" | "down" | "left" | "right";

export interface Grid {
  columns: number;
  /** Width of one, in units. */
  w: number;
  /** Whole rows on every screen, if not ROWS_SHOWN. */
  rows?: number;
  /** Rows to have ready under those, if not 2. */
  spare?: number;
}
export const COLUMNS = 7;
/** Whole rows that fit above Steam's footer, on every screen. The next one shows in part. */
export const ROWS_SHOWN = 2;
export const COVER = { w: 157, h: 236, gap: 14 };
/** The selected cover opens to this width, for wide art. */
export const OPEN = 420;
export const COVERS: Grid = { columns: COLUMNS, w: COVER.w };
/** Collections, in the same rows. */
export const GROUPS: Grid = { columns: 4, w: 285 };
export const ROW_PITCH = COVER.h + 16;
const LEFT = 48, TOP = 90;
/** The List style: names, one under the other. A taller screen, or one without Steam's footer, shows some of the spare rows. */
export const LIST = { columns: 1, w: 404, rows: 9, spare: 5, pitch: 52, left: LEFT, top: TOP };
/** The Tiles style: pages side by side, as many places on each as in the Mosaic look, but all one size. */
export const TILES = { columns: PAGE_COLUMNS, w: 144, rows: PAGE_ROWS, page: PAGE_COLUMNS * PAGE_ROWS };
export const tilePage = (index: number) => Math.floor(index / TILES.page);
/** This page and the ones beside it. */
export const tileRange = (selected: number, count: number): [number, number] => [Math.max(0, (tilePage(selected) - 1) * TILES.page), Math.min(count, (tilePage(selected) + 2) * TILES.page)];

/** The same place on the page before or after, or the last game, or undefined at either end. */
export function turnTiles(index: number, by: 1 | -1, count: number): number | undefined {
  const page = tilePage(index) + by;
  return page < 0 || page > tilePage(count - 1) ? undefined : Math.min(index + by * TILES.page, count - 1);
}

/** Every way goes on to the next page at an edge: sideways to the same row, and up and down, which are the quick way through a long list, to the same column. */
export function moveTile(index: number, way: Way, count: number): number | undefined {
  const column = index % TILES.columns;
  if (way === "left" && !column) return index < TILES.page ? undefined : index - TILES.page + TILES.columns - 1;
  if (way === "right" && column === TILES.columns - 1) {
    const next = turnTiles(index, 1, count);
    return next === undefined ? undefined : Math.min(index + TILES.page - TILES.columns + 1, count - 1);
  }
  return moveOn(index, way, count, TILES);
}

export const rowOf = (index: number, { columns } = COVERS) => Math.floor(index / columns);

/** The next game that way, or undefined at an edge. Down from the last full row goes to the last game, if none is below. */
export function moveOn(index: number, way: Way, count: number, grid = COVERS): number | undefined {
  const next = index + { up: -grid.columns, down: grid.columns, left: -1, right: 1 }[way];
  if (next >= 0 && next < count) return next;
  return way === "down" && rowOf(index, grid) < rowOf(count - 1, grid) ? count - 1 : undefined;
}

const initial = (name: string) => (/^\p{L}/u.test(name) ? name[0].normalize("NFD")[0].toUpperCase() : "#");

/** L2 and R2: past a whole screen of games, or to the first or last one. */
export function skip(index: number, by: 1 | -1, count: number, { columns, rows = ROWS_SHOWN } = COVERS): number | undefined {
  const next = Math.max(0, Math.min(index + by * columns * rows, count - 1));
  return next === index ? undefined : next;
}

/** Left and right in the List style: to the next letter, or back to the start of this one and then the one before. Without names, by a screen.
 * Undefined at an end. */
export function leap(index: number, by: 1 | -1, count: number, names?: string[]): number | undefined {
  if (!names) return skip(index, by, count, LIST);
  const starts = (i: number) => i === 0 || initial(names[i]) !== initial(names[i - 1]);
  let next = index + by;
  while (next > 0 && next < count && !starts(next)) next += by;
  return next < 0 || next >= count ? undefined : next; // already in the last letter
}

/** The first row to show, moved only as far as it takes to fit the selected one. */
export const firstRow = (first: number, selected: number, count: number, grid = COVERS) =>
  Math.max(0, scrollRow(first, rowOf(selected, grid), rowOf(Math.max(0, count - 1), grid) + 1, grid.rows ?? ROWS_SHOWN));

/** When the selected cover is open, the rest of its row makes room, to the left and right in proportion, so that the open cover is always whole. */
export function coverSpot(index: number, selected: number, first: number, opened: boolean, grid = COVERS): { x: number; y: number } {
  const { columns, w } = grid, column = index % columns, open = selected % columns, extra = opened ? OPEN - w : 0;
  const aside = rowOf(index, grid) !== rowOf(selected, grid) ? 0 : (column > open ? extra : 0) - (extra * open) / (columns - 1);
  return { x: LEFT + column * (w + COVER.gap) + aside, y: TOP + (rowOf(index, grid) - first) * ROW_PITCH };
}

/** The games to draw: the rows on screen, and one ready to slide in at each side. */
export const coverRange = (first: number, count: number, { columns, rows = ROWS_SHOWN, spare = 2 }: Grid = COVERS): [number, number] =>
  [Math.max(0, (first - 1) * columns), Math.min(count, (first + rows + spare) * columns)];
