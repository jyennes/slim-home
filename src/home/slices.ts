// Where everything goes in the Panorama look, in each of its styles, and moving through it. First, the slices of Curtain. No React and no page, so tests/slices.test.ts can check it. Sizes are in u() units.

/** A closed slice, and the least the open one takes. */
export const SLICE = 92;
const OPEN = 660;
/** Closed slices kept at the left of the open one, where there are games before it. */
const BEFORE = 2;
const SCREEN = 1280;

/** With few games the open slice is wider, so that the screen is always full. */
export const openWidth = (count: number) => Math.max(OPEN, SCREEN - SLICE * (count - 1));

/** The left edge of the open slice. Near the end of the list it moves to the right, so that the last slice ends at the screen's edge. */
export const openAt = (selected: number, count: number) =>
  Math.max(Math.min(selected, BEFORE) * SLICE, SCREEN - openWidth(count) - SLICE * (count - 1 - selected));

/** The left edge of any slice. */
export const sliceAt = (index: number, selected: number, count: number) =>
  openAt(selected, count) + (index <= selected ? (index - selected) * SLICE : openWidth(count) + (index - selected - 1) * SLICE);

/** How far the row has moved. From there, only the slice that opens or closes has to move itself. */
export const sliceShift = (selected: number, count: number) => openAt(selected, count) - selected * SLICE;

/** The slices to draw: those on screen, and one ready to slide in at each side. */
export function sliceRange(selected: number, count: number): [number, number] {
  const before = Math.ceil(openAt(selected, count) / SLICE);
  const after = Math.ceil((SCREEN - openAt(selected, count) - openWidth(count)) / SLICE);
  return [Math.max(0, selected - before - 1), Math.min(count - 1, selected + after + 1)];
}

// ───── Stack: the selected game in front, and the next ones behind it, to the right ─────

/** Cards behind the front one. */
const BEHIND = 4;
/** The right edges of the cards, from the front, and one that waits past the screen. */
const EDGES = [916, 1052, 1154, 1230, 1286];

/** The places to draw, counted without wrapping: the front card, those behind it, and the one that has just left. No game twice. */
export function stackPlaces(at: number, count: number): number[] {
  const after = Math.min(BEHIND, count - 1), before = count > after + 1 ? 1 : 0;
  return Array.from({ length: before + after + 1 }, (_, i) => at - before + i);
}
/** `edge` is the card's right edge. Cards before the front one have left the screen. */
export const stackSpot = (behind: number) => (behind < 0 ? { edge: -40, scale: 1 } : { edge: EDGES[Math.min(behind, BEHIND)], scale: 0.86 ** behind });

// ───── Tilt: a wall of covers, two high, that leans ─────

export const WALL = { width: 312, height: 468, gap: 20, lean: -11 };
const ROWS = 2;
const COLUMN = WALL.width + WALL.gap;
const turn = (WALL.lean * Math.PI) / 180;
const wallColumn = (index: number) => Math.floor(index / ROWS);

/** The middle of the selected cover. It keeps its place while the wall moves, but goes towards the edges at both ends of the list. */
export function wallAt(selected: number, count: number) {
  const column = wallColumn(selected), last = wallColumn(count - 1);
  return { x: Math.max(Math.min(230 + column * COLUMN, 620), 1060 - (last - column) * COLUMN), y: selected % ROWS ? 390 : 330 };
}
/** The middle of any cover on the wall itself, before it leans. It never changes, so that only the wall has to move. Every other column is a little higher. */
export const wallPlace = (index: number) => ({ x: wallColumn(index) * COLUMN, y: (index % ROWS) * (WALL.height + WALL.gap) - (wallColumn(index) % 2 ? 70 : 0) });
/** Where the wall's corner goes, for the selected cover to be in its place. The wall leans around this corner. */
export function wallShift(selected: number, count: number) {
  const at = wallAt(selected, count), { x, y } = wallPlace(selected);
  return { x: at.x - x * Math.cos(turn) + y * Math.sin(turn), y: at.y - x * Math.sin(turn) - y * Math.cos(turn) };
}
/** Too far to slide: the covers on the way are not drawn. */
export const wallLeap = (from: number, to: number) => Math.abs(wallColumn(from) - wallColumn(to)) > 2;
/** The covers to draw: whole columns, those on screen and one more at each side. */
export function wallRange(selected: number, count: number): [number, number] {
  const { x } = wallAt(selected, count), column = wallColumn(selected);
  const from = column - Math.ceil((x + 100) / COLUMN), to = column + Math.ceil((SCREEN - x + 100) / COLUMN);
  return [Math.max(0, from * ROWS), Math.min(count - 1, to * ROWS + ROWS - 1)];
}

type Way = "up" | "down" | "left" | "right";
/** The cover alongside, or undefined at an edge. */
export function wallMove(index: number, way: Way, count: number): number | undefined {
  if (way === "up") return index % ROWS ? index - 1 : undefined;
  if (way === "down") return index % ROWS < ROWS - 1 && index + 1 < count ? index + 1 : undefined;
  if (way === "left") return index >= ROWS ? index - ROWS : undefined;
  if (index + ROWS < count) return index + ROWS;
  return wallColumn(index) < wallColumn(count - 1) ? count - 1 : undefined; // the last column can be short
}

// ───── Reel: one game to a page, up and down ─────

export const reelMove = (index: number, way: Way, count: number): number | undefined => {
  const next = way === "down" ? index + 1 : way === "up" ? index - 1 : -1;
  return next >= 0 && next < count ? next : undefined;
};

/** L1 and R1, for long lists: this many games on, or to the end. */
export function jump(index: number, by: number, count: number): number | undefined {
  const next = Math.max(0, Math.min(index + by, count - 1));
  return next === index ? undefined : next;
}
