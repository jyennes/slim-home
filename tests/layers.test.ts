import assert from "node:assert/strict";
import test from "node:test";
import { changeArt, type Layer, settleArt, SLOTS, titleSize } from "../src/home/layers.ts";

const art = (id: number) => ({ id, url: `${id}.jpg` });
const at = (id: number): Layer[] => [{ ...art(id), move: "none", slot: 0 }];
const brief = (layers: Layer[]) => layers.map(({ id, move, slot }) => [id, move, slot]);

test("the first art fades in", () => {
  assert.deepEqual(brief(changeArt([], art(1), 0)), [[1, "fade", 0]]);
});
test("moving on grows the new art out of its card, over the old", () => {
  assert.deepEqual(brief(changeArt(at(1), art(2), 1)), [[1, "none", 0], [2, "grow", 0]]);
  assert.deepEqual(brief(changeArt(at(1), art(4), 3)), [[1, "none", 0], [4, "grow", 2]]);
});
test("moving back shrinks the old art into its card, over the new", () => {
  assert.deepEqual(brief(changeArt(at(2), art(1), -1)), [[1, "none", 0], [2, "shrink", 0]]);
});
test("art with no card on screen fades", () => {
  assert.equal(changeArt(at(1), art(9), SLOTS + 1).at(-1)?.move, "fade");
  assert.equal(changeArt(at(1), art(9), 0).at(-1)?.move, "fade");
});
test("interrupted moves never pile up, and end on the right art", () => {
  const back = changeArt(changeArt(at(3), art(2), -1), art(1), -1);
  assert.deepEqual(brief(back), [[1, "none", 0], [2, "shrink", 0]]);
  const turned = changeArt(back, art(2), 1);
  assert.deepEqual(brief(turned), [[1, "none", 0], [2, "grow", 0]]);
  assert.deepEqual(brief(settleArt(turned)), [[2, "none", 0]]);
  assert.deepEqual(brief(settleArt(back)), [[1, "none", 0]]);
});
test("showing the same art again changes nothing", () => {
  const layers = at(1);
  assert.equal(changeArt(layers, art(1), 0), layers);
  assert.equal(settleArt(layers), layers);
});
test("titles shrink for long names and long words", () => {
  assert.equal(titleSize("Ember Hollow", 490), 76);
  assert.ok(titleSize("Counter-Strikers", 490) * 16 * 0.74 <= 490);
  assert.ok(titleSize("A Very Long Game Title: The Definitive Anniversary Collection", 490) <= 44);
  assert.equal(titleSize("x".repeat(80), 490), 30);
});
