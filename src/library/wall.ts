// Where the Library's covers go, and which one is next. No React and no page, so tests/wall.test.ts can check it.
// Sizes are in u() units: 1/1280 of the screen width.
import { scrollRow } from "../home/nav.ts";

export type Way = "up" | "down" | "left" | "right";

export interface Grid {
  columns: number;
  /** Width of one, in units. */
  w: number;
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

export const rowOf = (index: number, { columns } = COVERS) => Math.floor(index / columns);

/** The next game that way, or undefined at an edge. Down from the last full row goes to the last game, if none is below. */
export function moveOn(index: number, way: Way, count: number, grid = COVERS): number | undefined {
  const next = index + { up: -grid.columns, down: grid.columns, left: -1, right: 1 }[way];
  if (next >= 0 && next < count) return next;
  return way === "down" && rowOf(index, grid) < rowOf(count - 1, grid) ? count - 1 : undefined;
}

/** The first row to show, moved only as far as it takes to fit the selected one. */
export const firstRow = (first: number, selected: number, count: number, grid = COVERS) =>
  Math.max(0, scrollRow(first, rowOf(selected, grid), rowOf(Math.max(0, count - 1), grid) + 1, ROWS_SHOWN));

/** When the selected cover is open, the rest of its row makes room, to the left and right in proportion, so that the open cover is always whole. */
export function coverSpot(index: number, selected: number, first: number, opened: boolean, grid = COVERS): { x: number; y: number } {
  const { columns, w } = grid, column = index % columns, open = selected % columns, extra = opened ? OPEN - w : 0;
  const aside = rowOf(index, grid) !== rowOf(selected, grid) ? 0 : (column > open ? extra : 0) - (extra * open) / (columns - 1);
  return { x: LEFT + column * (w + COVER.gap) + aside, y: TOP + (rowOf(index, grid) - first) * ROW_PITCH };
}

/** The games to draw: the rows on screen, and one ready to slide in at each side. */
export const coverRange = (first: number, count: number, { columns } = COVERS): [number, number] =>
  [Math.max(0, (first - 1) * columns), Math.min(count, (first + ROWS_SHOWN + 2) * columns)];
