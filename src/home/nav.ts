// Controller navigation as a pure function: no React, no Steam. Tested in tests/nav.test.ts.

export type Button = "up" | "down" | "left" | "right" | "a" | "b" | "x" | "y" | "menu" | "l1" | "r1";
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
  /** Tabs come first in the top bar, then its icons. */
  topCount: number;
  actionCount: number;
  cardCount: number;
}

export type NavEvent = "tile" | "play" | "action" | "card" | "top" | "options";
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
  const found = list.indexOf(state.focus[state.tab]);
  if (found >= 0) return found;
  // Games start on the first game, just after the Store tile.
  return state.tab === "games" ? clamp(1, list.length - 1) : 0;
}

export function step(state: NavState, button: Button, ctx: NavContext): NavResult {
  const to = (patch: Partial<NavState>, sound: NavSound = "move"): NavResult => ({
    state: { ...state, ...patch },
    sound,
    handled: true,
  });
  const stay: NavResult = { state, handled: true };
  const fire = (event: NavEvent): NavResult => ({ state, event, handled: true });
  const showTab = (tab: Tab) => (tab === state.tab ? stay : to({ tab, zone: "row", action: 0, card: 0 }, "tab"));
  const slide = (field: "top" | "action" | "card", by: number, count: number) => {
    const next = clamp(state[field] + by, count - 1);
    return next === state[field] ? stay : to({ [field]: next });
  };

  if (button === "l1") return showTab("games");
  if (button === "r1") return showTab("media");
  if (button === "y" || button === "menu") return fire("options");
  if (button === "x") return state.zone === "top" ? stay : fire("play");

  const by = button === "left" ? -1 : button === "right" ? 1 : 0;

  switch (state.zone) {
    case "top":
      if (by) return slide("top", by, ctx.topCount);
      if (button === "down" || button === "b") return to({ zone: "row" });
      if (button === "a") return state.top < TABS.length ? showTab(TABS[state.top]) : fire("top");
      return stay;

    case "row": {
      if (by) {
        const list = ctx.keys[state.tab];
        const index = focusedIndex(state, ctx.keys);
        const next = clamp(index + by, list.length - 1);
        return next === index ? stay : to({ focus: { ...state.focus, [state.tab]: list[next] }, action: 0, card: 0 });
      }
      if (button === "up") return to({ zone: "top", top: TABS.indexOf(state.tab) });
      if (button === "down") return to({ zone: "actions", action: 0 });
      if (button === "a") return fire("tile");
      return { state, handled: false };
    }

    case "actions":
      if (by) return slide("action", by, ctx.actionCount);
      if (button === "up" || button === "b") return to({ zone: "row" });
      if (button === "down") return ctx.cardCount ? to({ zone: "cards", card: 0 }) : stay;
      return fire("action");

    case "cards":
      if (!ctx.cardCount) return to({ zone: "actions" });
      if (by) return slide("card", by, ctx.cardCount);
      if (button === "up" || button === "b") return to({ zone: "actions" });
      if (button === "a") return fire("card");
      return stay;
  }
}
