// Where the slices of the Curtain look go. No React and no page, so tests/slices.test.ts can check it. Sizes are in u() units.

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

/** The slices to draw: those on screen, and one ready to slide in at each side. */
export function sliceRange(selected: number, count: number): [number, number] {
  const before = Math.ceil(openAt(selected, count) / SLICE);
  const after = Math.ceil((SCREEN - openAt(selected, count) - openWidth(count)) / SLICE);
  return [Math.max(0, selected - before - 1), Math.min(count - 1, selected + after + 1)];
}
