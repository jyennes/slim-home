// Controller navigation as a pure function: no React, no Steam. Tested in tests/nav.test.ts.

export type Button = "up" | "down" | "left" | "right" | "a" | "b" | "x" | "y" | "menu" | "l1" | "r1" | "l2" | "r2" | "backLeft" | "backRight";
export type Tab = "games" | "media";
export type Zone = "top" | "row" | "actions" | "cards";

export interface NavState {
  zone: Zone;
  tab: Tab;
  /** Focused tile per tab, by key, so focus follows a game when the list is re-sorted. */
  focus: Record<Tab, string>;
  top: number;
  action: number;
  card: number;
}

export interface NavContext {
  keys: Record<Tab, string[]>;
  /** Tabs on screen. Media can be hidden. */
  tabs: Tab[];
  /** Tabs come first in the top bar, then its shortcuts and icons. Any of these can be 0. */
  topCount: number;
  /** The top bar is under the row instead, as a dock. */
  dock?: boolean;
  /** The row has no ends: the last tile comes before the first. */
  loop?: boolean;
  /** Tiles are in a grid with pages, and not in a row. Both give the next tile, or undefined at an edge. */
  grid?: {
    move: (index: number, way: "up" | "down" | "left" | "right") => number | undefined;
    page: (index: number, by: 1 | -1) => number | undefined;
  };
  /** The games are a column at the left, with the buttons at its right and not under it. Without buttons, right goes to the top bar. Needs `grid`. */
  side?: boolean;
  actionCount: number;
  cardCount: number;
}

export type NavEvent = "tile" | "action" | "card" | "top" | "options";
export type NavSound = "move" | "tab";

export interface NavResult {
  state: NavState;
  event?: NavEvent;
  sound?: NavSound;
  /** False lets Steam handle the button itself. */
  handled: boolean;
}

export const TABS: Tab[] = ["games", "media"];
const clamp = (n: number, max: number) => Math.max(0, Math.min(n, max));

export function focusedIndex(state: NavState, keys: Record<Tab, string[]>): number {
  const list = keys[state.tab];
  return Math.max(0, list.indexOf(state.focus[state.tab])); // the first tile when it is gone
}

/** For a row that stands still: the first tile to show, moved only as far as it takes to fit the selected one. */
export function scrollRow(first: number, selected: number, count: number, shown: number): number {
  return clamp(Math.min(Math.max(first, selected - shown + 1), selected), count - shown);
}

/** Fewer tiles than this cannot go round: there would be none for one of the sides. */
export const LOOP_LEAST = 3;
export const wrap = (n: number, count: number) => ((n % count) + count) % count;

/** For a row with no ends. Places are counted without wrapping, so that a tile keeps its place while the row turns past the last one.
 * Gives the selected tile's new place: the nearest one to `at` that shows it. */
export function turnTo(at: number, selected: number, count: number): number {
  const ahead = wrap(selected - at, count);
  return at + (ahead > count / 2 ? ahead - count : ahead);
}

/** The places to draw around `at`: up to `reach` at each side, and no tile twice. */
export function placesAround(at: number, count: number, reach: number): number[] {
  const before = Math.min(reach, Math.floor((count - 1) / 2)), after = Math.min(reach, Math.floor(count / 2));
  return Array.from({ length: before + after + 1 }, (_, i) => at - before + i);
}

export function step(state: NavState, button: Button, ctx: NavContext): NavResult {
  const to = (patch: Partial<NavState>, sound: NavSound = "move"): NavResult => ({
    state: { ...state, ...patch },
    sound,
    handled: true,
  });
  const stay: NavResult = { state, handled: true };
  const fire = (event: NavEvent): NavResult => ({ state, event, handled: true });
  const showTab = (tab: Tab) => (tab === state.tab || !ctx.tabs.includes(tab) ? stay : to({ tab, zone: "row", action: 0, card: 0 }, "tab"));
  const slide = (field: "top" | "action" | "card", by: number, count: number) => {
    const next = clamp(state[field] + by, count - 1);
    return next === state[field] ? stay : to({ [field]: next });
  };

  const toTile = (index: number, sound?: NavSound) => to({ zone: "row", focus: { ...state.focus, [state.tab]: ctx.keys[state.tab][index] }, action: 0, card: 0 }, sound);

  if (ctx.grid && (button === "l1" || button === "r1")) {
    const next = ctx.grid.page(focusedIndex(state, ctx.keys), button === "l1" ? -1 : 1);
    return next === undefined ? stay : toTile(next, "tab");
  }
  if (button === "l1") return showTab("games");
  if (button === "r1") return showTab("media");
  if (button === "y" || button === "menu") return fire("options");

  const by = button === "left" ? -1 : button === "right" ? 1 : 0;

  switch (state.zone) {
    case "top":
      if (!ctx.topCount) return to({ zone: "row" });
      if (ctx.side && !ctx.actionCount && button === "left" && !state.top) return to({ zone: "row" }); // back the way it came
      if (by) return slide("top", by, ctx.topCount);
      if (button === (ctx.dock ? "up" : "down") || button === "b") return to({ zone: "row" });
      if (button === "a") return state.top < ctx.tabs.length ? showTab(ctx.tabs[state.top]) : fire("top");
      return stay;

    case "row": {
      if (ctx.grid && (by || button === "up" || button === "down")) {
        const next = ctx.grid.move(focusedIndex(state, ctx.keys), button as "up" | "down" | "left" | "right");
        if (next !== undefined) return toTile(next);
        if (ctx.side && button === "right" && ctx.actionCount) return to({ zone: "actions", action: 0 });
        // A list that goes round has no first game to go up from.
        if (ctx.side && button === "right" && ctx.topCount) return to({ zone: "top", top: 0 });
        if (by) return stay; // up and down can leave the grid
      }
      if (by) {
        const list = ctx.keys[state.tab];
        const index = focusedIndex(state, ctx.keys);
        const next = ctx.loop ? wrap(index + by, list.length) : clamp(index + by, list.length - 1);
        return next === index ? stay : toTile(next);
      }
      if (button === (ctx.dock ? "down" : "up")) return !ctx.topCount ? stay : to({ zone: "top", top: Math.max(0, ctx.tabs.indexOf(state.tab)) });
      if (button === "up") return stay; // only with a dock
      if (button === "down") return ctx.actionCount ? to({ zone: "actions", action: 0 }) : ctx.cardCount ? to({ zone: "cards", card: 0 }) : stay;
      if (button === "a") return fire("tile");
      return { state, handled: false };
    }

    case "actions":
      if (!ctx.actionCount) return to({ zone: "row" });
      if (ctx.side && button === "left" && !state.action) return to({ zone: "row" });
      if (ctx.side && button === "up") return ctx.topCount ? to({ zone: "top", top: 0 }) : stay;
      if (by) return slide("action", by, ctx.actionCount);
      if (button === "up" || button === "b") return to({ zone: "row" });
      if (button === "down") return ctx.cardCount ? to({ zone: "cards", card: 0 }) : stay;
      return fire("action");

    case "cards":
      if (!ctx.cardCount) return to({ zone: ctx.actionCount ? "actions" : "row" });
      if (by) return slide("card", by, ctx.cardCount);
      if (button === "up" || button === "b") return to({ zone: ctx.actionCount ? "actions" : "row" });
      if (button === "a") return fire("card");
      return stay;
  }
}
