import assert from "node:assert/strict";
import test from "node:test";
import { changeArt, finishArt, type Layer, SLOTS, titleSize } from "../src/home/layers.ts";

const art = (id: number) => ({ id, url: `${id}.jpg` });
const last = (layers: Layer[]) => finishArt(layers, layers.at(-1)?.key);
const first = last(changeArt([], art(1), 0));
const brief = (layers: Layer[]) => layers.map(({ id, move, slot }) => [id, move, slot]);

test("the first art fades in", () => {
  assert.deepEqual(brief(changeArt([], art(1), 0)), [[1, "fade", 0]]);
});
test("new art grows out of its card, over the old", () => {
  assert.deepEqual(brief(changeArt(first, art(2), 1)), [[1, "none", 0], [2, "grow", 1]]);
  assert.equal(changeArt(first, art(9), SLOTS).at(-1)?.move, "fade"); // its card was not on screen
});
test("art that has not filled the screen keeps what is under it", () => {
  const two = changeArt(first, art(2), 1);
  const three = changeArt(two, art(3), 1);
  assert.deepEqual(three.map((l) => l.id), [1, 2, 3]);
  assert.equal(three[1], two[1]); // untouched, so its animation carries on
  assert.deepEqual(brief(finishArt(three, two[1].key)), [[2, "none", 1], [3, "grow", 1]]);
  assert.deepEqual(brief(last(three)), [[3, "none", 1]]);
  assert.equal(finishArt(three, 99), three); // already gone
});
test("going back and forth quickly gives each layer its own key, never piles up, and ends on the right art", () => {
  let layers = first;
  for (let i = 0; i < 20; i++) layers = changeArt(layers, art(i % 2 ? 1 : 2), 0);
  assert.equal(new Set(layers.map((l) => l.key)).size, layers.length);
  assert.ok(layers.length <= 5);
  assert.equal(layers[0], first[0]);
  assert.deepEqual(brief(last(layers)), [[1, "none", 0]]);
});
test("a game without art still covers the last one", () => {
  assert.deepEqual(changeArt(first, { id: 2 }, 1).map((l) => l.url), ["1.jpg", undefined]);
});
test("showing the same art again changes nothing", () => {
  assert.equal(changeArt(first, art(1), 0), first);
});
test("titles shrink for long names and long words", () => {
  assert.equal(titleSize("Ember Hollow", 490), 76);
  assert.ok(titleSize("Counter-Strikers", 490) * 16 * 0.74 <= 490);
  assert.ok(titleSize("A Very Long Game Title: The Definitive Anniversary Collection", 490) <= 44);
  assert.equal(titleSize("x".repeat(80), 490), 30);
});
