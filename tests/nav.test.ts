import assert from "node:assert/strict";
import test from "node:test";
import { type Button, focusedIndex, type NavContext, type NavState, step } from "../src/home/nav.ts";

const ctx: NavContext = {
  keys: { games: ["store", "1", "2", "3", "library"], media: ["screenshots", "downloads"] },
  topCount: 5, actionCount: 2, cardCount: 3,
};
const start: NavState = { zone: "row", tab: "games", focus: { games: "", media: "" }, top: 0, action: 0, card: 0 };
const run = (buttons: Button[], from = start, c = ctx) => buttons.reduce((s, b) => step(s, b, c).state, from);

test("starts on the first game, not the store", () => {
  assert.equal(focusedIndex(start, ctx.keys), 1);
  assert.equal(focusedIndex(start, { games: ["store"], media: [] }), 0);
});
test("the row stops at both ends", () => {
  assert.equal(run(["left", "left", "left"]).focus.games, "store");
  const end = run(Array(9).fill("right"));
  assert.equal(end.focus.games, "library");
  assert.equal(step(end, "right", ctx).sound, undefined);
});
test("focus follows a game when the list is re-sorted", () => {
  const state = run(["right", "right"]);
  assert.equal(state.focus.games, "3");
  assert.equal(focusedIndex(state, { ...ctx.keys, games: ["store", "3", "1", "2"] }), 1);
});
test("a removed game falls back to the first game", () => {
  assert.equal(focusedIndex(run(["right", "right"]), { ...ctx.keys, games: ["store", "1", "library"] }), 1);
});
test("down and up walk through every zone", () => {
  assert.equal(run(["down"]).zone, "actions");
  assert.equal(run(["down", "down"]).zone, "cards");
  assert.equal(run(["down", "down", "up", "up", "up"]).zone, "top");
  assert.equal(run(["down"], start, { ...ctx, cardCount: 0 }).zone, "actions");
  assert.equal(run(["down", "down"], start, { ...ctx, cardCount: 0 }).zone, "actions");
});
test("cards that vanish do not trap focus", () => {
  assert.equal(step(run(["down", "down"]), "a", { ...ctx, cardCount: 0 }).state.zone, "actions");
});
test("bumpers switch tabs and each tab keeps its place", () => {
  const state = run(["right", "r1", "right", "l1"]);
  assert.equal(state.tab, "games");
  assert.deepEqual(state.focus, { games: "2", media: "downloads" });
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
