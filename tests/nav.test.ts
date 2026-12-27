import assert from "node:assert/strict";
import test from "node:test";
import { type Button, focusedIndex, type NavContext, type NavState, placesAround, scrollRow, step, turnTo, wrap } from "../src/home/nav.ts";

const ctx: NavContext = {
  keys: { games: ["1", "2", "3", "library"], media: ["screenshots", "downloads"] },
  tabs: ["games", "media"], topCount: 5, actionCount: 2, cardCount: 3,
};
const start: NavState = { zone: "row", tab: "games", focus: { games: "", media: "" }, top: 0, action: 0, card: 0 };
const run = (buttons: Button[], from = start, c = ctx) => buttons.reduce((s, b) => step(s, b, c).state, from);

test("starts on the first game", () => {
  assert.equal(focusedIndex(start, ctx.keys), 0);
});
test("the row stops at both ends", () => {
  assert.equal(run(["right", "left", "left"]).focus.games, "1");
  const end = run(Array(9).fill("right"));
  assert.equal(end.focus.games, "library");
  assert.equal(step(end, "right", ctx).sound, undefined);
});
test("focus follows a game when the list is re-sorted", () => {
  const state = run(["right", "right"]);
  assert.equal(state.focus.games, "3");
  assert.equal(focusedIndex(state, { ...ctx.keys, games: ["2", "3", "1"] }), 1);
});
test("a removed game falls back to the first game", () => {
  assert.equal(focusedIndex(run(["right", "right"]), { ...ctx.keys, games: ["1", "library"] }), 0);
});
test("down and up walk through every zone", () => {
  assert.equal(run(["down"]).zone, "actions");
  assert.equal(run(["down", "down"]).zone, "cards");
  assert.equal(run(["down", "down", "up", "up", "up"]).zone, "top");
  assert.equal(run(["down"], start, { ...ctx, cardCount: 0 }).zone, "actions");
  assert.equal(run(["down", "down"], start, { ...ctx, cardCount: 0 }).zone, "actions");
});
test("a dock is under the row, not over it", () => {
  const dock = { ...ctx, tabs: [], actionCount: 0, cardCount: 0, dock: true };
  assert.equal(run(["up"], start, dock).zone, "row");
  assert.equal(run(["down"], start, dock).zone, "top");
  assert.equal(run(["down", "right", "down"], start, dock).top, 1);
  assert.equal(run(["down", "up"], start, dock).zone, "row");
  assert.equal(run(["down", "b"], start, dock).zone, "row");
  assert.equal(step(run(["down"], start, dock), "a", dock).event, "top");
});
test("hidden buttons are skipped in both directions", () => {
  const bare = { ...ctx, actionCount: 0 };
  assert.equal(run(["down"], start, bare).zone, "cards");
  assert.equal(run(["down", "up"], start, bare).zone, "row");
  assert.equal(run(["down"], start, { ...bare, cardCount: 0 }).zone, "row");
  assert.equal(step(run(["down"]), "a", bare).state.zone, "row");
});
test("cards that vanish do not trap focus", () => {
  assert.equal(step(run(["down", "down"]), "a", { ...ctx, cardCount: 0 }).state.zone, "actions");
});
test("bumpers switch tabs and each tab keeps its place", () => {
  const state = run(["right", "r1", "right", "l1"]);
  assert.equal(state.tab, "games");
  assert.deepEqual(state.focus, { games: "2", media: "downloads" });
});
test("with Media hidden, Games stays and there is nothing to switch to", () => {
  const single = { ...ctx, tabs: ["games"], topCount: 4 } satisfies NavContext;
  assert.equal(run(["r1"], start, single).tab, "games");
  const top = run(["up"], start, single);
  assert.deepEqual([top.zone, top.top], ["top", 0]);
  assert.equal(step(top, "a", single).event, undefined);
  assert.equal(step(run(["right"], top, single), "a", single).event, "top");
});
test("buttons report what to do", () => {
  assert.equal(step(start, "a", ctx).event, "tile");
  assert.equal(step(run(["down"]), "a", ctx).event, "action");
  assert.equal(step(run(["down", "down"]), "a", ctx).event, "card");
  assert.equal(step(run(["up", "right", "right"]), "a", ctx).event, "top");
  assert.equal(step(run(["up", "right"]), "a", ctx).state.tab, "media");
  assert.equal(step(start, "y", ctx).event, "options");
});
test("only B on the row is left to Steam", () => {
  assert.equal(step(start, "b", ctx).handled, false);
  assert.equal(step(run(["down"]), "b", ctx).handled, true);
});
test("with no tabs, buttons or cards there is only the row and the top bar", () => {
  const plain: NavContext = { ...ctx, tabs: [], topCount: 8, actionCount: 0, cardCount: 0 };
  assert.equal(run(["down"], start, plain).zone, "row");
  assert.equal(run(["r1"], start, plain).tab, "games");
  const top = run(["up"], start, plain);
  assert.deepEqual([top.zone, top.top], ["top", 0]);
  assert.equal(step(top, "a", plain).event, "top");
  assert.equal(run(["down"], top, plain).zone, "row");
});
test("without a top bar, up stays on the row and nothing is trapped", () => {
  const none: NavContext = { ...ctx, tabs: [], topCount: 0, actionCount: 0, cardCount: 0 };
  assert.equal(run(["up"], start, none).zone, "row");
  assert.equal(step(start, "up", none).handled, true);
  assert.equal(step(run(["up"]), "a", none).state.zone, "row");
});
test("a still row scrolls only when the selection would leave it", () => {
  assert.equal(scrollRow(0, 7, 20, 8), 0);
  assert.equal(scrollRow(0, 8, 20, 8), 1);
  assert.equal(scrollRow(5, 5, 20, 8), 5);
  assert.equal(scrollRow(5, 4, 20, 8), 4);
  assert.equal(scrollRow(12, 2, 3, 8), 0);
});
test("with cards but no buttons, down goes from the row to the cards and back", () => {
  const cards: NavContext = { ...ctx, tabs: [], topCount: 8, actionCount: 0, cardCount: 4 };
  const last = run(["down", "right", "right", "right", "right"], start, cards);
  assert.deepEqual([last.zone, last.card], ["cards", 3]);
  assert.equal(step(last, "a", cards).event, "card");
  assert.equal(run(["b"], last, cards).zone, "row");
});
test("in a grid, up and down move between tiles before leaving it, and bumpers turn pages", () => {
  // Two rows of two, one page each.
  const grid: NavContext["grid"] = { move: (i, way) => ({ up: [, , 0, 1], down: [2, 3], left: [, 0, , 2], right: [1, , 3] })[way][i], page: (i, by) => (by > 0 ? (i < 2 ? 2 : undefined) : i > 1 ? 0 : undefined) };
  const c: NavContext = { ...ctx, tabs: [], actionCount: 0, cardCount: 0, dock: true, grid };
  assert.equal(run(["right", "down"], start, c).focus.games, "library");
  assert.equal(run(["down", "down"], start, c).zone, "top");
  assert.equal(run(["down", "down", "up"], start, c).focus.games, "3");
  assert.equal(run(["up"], start, c).zone, "row");
  assert.equal(run(["r1"], start, c).focus.games, "3");
  assert.equal(step(start, "l1", c).sound, undefined);
  assert.equal(run(["down", "down", "r1"], start, c).zone, "top");
});
test("a row that loops goes on past both ends", () => {
  const loop = { ...ctx, loop: true };
  assert.equal(run(["left"], start, loop).focus.games, "library");
  assert.equal(run(["left", "right"], start, loop).focus.games, "1");
  assert.equal(run(Array(5).fill("right"), start, loop).focus.games, "2");
});
test("a looping row turns the short way, one place at a time", () => {
  assert.equal(turnTo(0, 9, 10), -1);
  assert.equal(turnTo(9, 0, 10), 10);
  assert.equal(turnTo(-1, 0, 10), 0);
  assert.equal(turnTo(12, 5, 10), 15);
  assert.equal(turnTo(0, 1, 3), 1);
  assert.equal(turnTo(0, 2, 3), -1);
});
test("a looping row has tiles at both sides and none twice", () => {
  assert.deepEqual(placesAround(0, 20, 4), [-4, -3, -2, -1, 0, 1, 2, 3, 4]);
  for (let count = 3; count < 12; count++) for (const at of [-7, 0, 5]) {
    const places = placesAround(at, count, 4), tiles = places.map((place) => wrap(place, count));
    assert.equal(new Set(tiles).size, tiles.length);
    assert.ok(places[0] < at && places[places.length - 1] > at);
  }
});
test("a column of games has its buttons at the right", () => {
  const move = (i: number, way: string) => (way === "down" && i < 3 ? i + 1 : way === "up" && i ? i - 1 : undefined);
  const c: NavContext = { ...ctx, tabs: ["games"], cardCount: 0, side: true, grid: { move, page: () => undefined } };
  assert.equal(run(["down", "down"], start, c).focus.games, "3");
  const play = run(["down", "right"], start, c);
  assert.deepEqual([play.zone, play.action, play.focus.games], ["actions", 0, "2"]);
  assert.equal(step(play, "a", c).event, "action");
  assert.equal(run(["right", "left"], play, c).action, 0);
  assert.equal(run(["left"], play, c).zone, "row");
  assert.equal(run(["b"], play, c).zone, "row");
  assert.equal(run(["down"], play, c).zone, "actions");
  // The top bar can be reached from anywhere in the list.
  assert.equal(run(["up"], play, c).zone, "top");
  assert.equal(run(["up", "down"], play, c).focus.games, "2");
  assert.equal(run(["up"], start, c).zone, "top");
});
test("a column with no buttons goes right to the top bar, and round", () => {
  const move = (i: number, way: string) => (way === "down" ? wrap(i + 1, 4) : way === "up" ? wrap(i - 1, 4) : undefined);
  const c: NavContext = { ...ctx, tabs: [], actionCount: 0, cardCount: 0, side: true, loop: true, grid: { move, page: () => undefined } };
  const last = run(["up"], start, c);
  assert.deepEqual([last.zone, last.focus.games], ["row", ctx.keys.games[3]]);
  assert.equal(run(["down"], last, c).focus.games, ctx.keys.games[0]);
  const top = run(["right"], last, c);
  assert.deepEqual([top.zone, top.top, top.focus.games], ["top", 0, last.focus.games]);
  assert.equal(run(["right"], top, c).top, 1);
  for (const back of ["left", "down", "b"] as const) assert.equal(run([back], top, c).zone, "row");
  assert.equal(run(["left"], last, c).zone, "row");
  assert.equal(run(["right"], last, { ...c, topCount: 0 }).zone, "row");
});
