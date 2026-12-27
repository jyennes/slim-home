// Where the tiles go in the looks with pages of them (Mosaic, and the Edge style of Panorama), and which one is next in each direction. No React and no page, so tests/grid.test.ts can check it.

import type { Settings } from "../settings";

/** In cells. `x` counts on across pages. */
export interface Slot {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Direction = "up" | "down" | "left" | "right";

/** The Mosaic style's, and the Library's Tiles too. */
export const PAGE_COLUMNS = 7;
export const PAGE_ROWS = 3;

/** The Grid style has a page for each size of its tiles. */
export type PageStyle = Exclude<Settings["mosaicStyle"], "grid"> | Settings["mosaicZoom"];
type Style = PageStyle | "edge";
export const pageStyle = ({ mosaicStyle, mosaicZoom }: Pick<Settings, "mosaicStyle" | "mosaicZoom">): PageStyle => (mosaicStyle === "grid" ? mosaicZoom : mosaicStyle);

const ZOOMS: Settings["mosaicZoom"][] = ["large", "medium", "small"];
/** One size larger or smaller, or undefined at either end. */
export const zoomBy = (zoom: Settings["mosaicZoom"], by: 1 | -1): Settings["mosaicZoom"] | undefined => ZOOMS[ZOOMS.indexOf(zoom) - by];

/** [x, y, w, h] */
type Cells = number[][];

/** Every cell of a page, one tile in each. */
const even = (columns: number, rows: number): Cells => Array.from({ length: columns * rows }, (_, i) => [i % columns, Math.floor(i / columns), 1, 1]);

/** Each list fills a page exactly, in the order games are given. The first page puts the latest game in its largest tile. */
export const PAGES: Record<Style, { columns: number; rows: number; first: Cells; rest: Cells }> = {
  mosaic: {
    columns: PAGE_COLUMNS, rows: PAGE_ROWS,
    first: [[0, 0, 3, 2], [3, 0, 2, 1], [5, 0, 1, 1], [6, 0, 1, 1], [3, 1, 1, 2], [4, 1, 1, 1], [5, 1, 2, 2], [0, 2, 1, 1], [1, 2, 2, 1], [4, 2, 1, 1]],
    rest: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 2, 2], [4, 0, 1, 1], [5, 0, 2, 1], [0, 1, 2, 1], [4, 1, 1, 2], [5, 1, 1, 1], [6, 1, 1, 1], [0, 2, 1, 1], [1, 2, 1, 1], [2, 2, 2, 1], [5, 2, 2, 1]],
  },
  large: { columns: 5, rows: 2, first: even(5, 2), rest: even(5, 2) },
  medium: { columns: PAGE_COLUMNS, rows: PAGE_ROWS, first: even(PAGE_COLUMNS, PAGE_ROWS), rest: even(PAGE_COLUMNS, PAGE_ROWS) },
  small: { columns: 9, rows: 4, first: even(9, 4), rest: even(9, 4) },
  showcase: { columns: 5, rows: 3, first: even(5, 3), rest: even(5, 3) },
  /** Only as wide as they are high, in cells: a cell has nearly the shape of a cover. */
  edge: {
    columns: 7, rows: 3,
    first: [[0, 0, 3, 3], [3, 0, 2, 2], [5, 0, 1, 1], [6, 0, 1, 1], [5, 1, 1, 1], [6, 1, 1, 1], [3, 2, 1, 1], [4, 2, 1, 1], [5, 2, 1, 1], [6, 2, 1, 1]],
    rest: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 2, 2], [4, 0, 1, 1], [5, 0, 1, 1], [6, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1], [4, 1, 1, 1], [5, 1, 2, 2], [0, 2, 1, 1], [1, 2, 1, 1], [2, 2, 1, 1], [3, 2, 1, 1], [4, 2, 1, 1]],
  },
  /** Narrow, tall cells. The large tile changes sides after the first page. */
  five: {
    columns: 14, rows: 2,
    first: [[0, 0, 8, 2], [8, 0, 3, 1], [11, 0, 3, 1], [8, 1, 3, 1], [11, 1, 3, 1]],
    rest: [[0, 0, 3, 1], [3, 0, 3, 1], [6, 0, 8, 2], [0, 1, 3, 1], [3, 1, 3, 1]],
  },
};

export const pageOf = (index: number, style: Style) => {
  const { first, rest } = PAGES[style];
  return index < first.length ? 0 : 1 + Math.floor((index - first.length) / rest.length);
};
export const pageCount = (count: number, style: Style) => pageOf(Math.max(0, count - 1), style) + 1;
/** The first tile on a page. The one after its last is the next page's. */
export const pageStart = (page: number, style: Style) => (page <= 0 ? 0 : PAGES[style].first.length + (page - 1) * PAGES[style].rest.length);

/** The tiles to draw: this page and the ones beside it. */
export const pageRange = (style: Style, selected: number): [number, number] => [pageStart(pageOf(selected, style) - 1, style), pageStart(pageOf(selected, style) + 2, style) - 1];

export function slotOf(index: number, style: Style): Slot {
  const page = pageOf(index, style);
  const { columns, first, rest } = PAGES[style];
  const [x, y, w, h] = (page ? rest : first)[index - pageStart(page, style)];
  return { x: page * columns + x, y, w, h };
}

/** The first tile of the page before or after, or undefined at either end. */
export function turnPage(index: number, by: 1 | -1, count: number, style: Style): number | undefined {
  const page = pageOf(index, style) + by;
  return page < 0 || page >= pageCount(count, style) ? undefined : pageStart(page, style);
}

/** The nearest tile that way, or undefined at an edge. Only looks at nearby pages, however many games there are. */
export function neighbourOf(index: number, direction: Direction, count: number, style: Style): number | undefined {
  const from = slotOf(index, style);
  const page = pageOf(index, style);
  const sideways = direction === "left" || direction === "right";
  let best: number | undefined;
  let least = Infinity;
  for (let i = pageStart(page - 1, style); i < Math.min(count, pageStart(page + 2, style)); i++) {
    if (!sideways && pageOf(i, style) !== page) continue;
    const to = slotOf(i, style);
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
