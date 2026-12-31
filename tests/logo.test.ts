import assert from "node:assert/strict";
import test from "node:test";
import { logoBox, onto } from "../src/gamepage/logo.ts";

const deck = { w: 1280, h: 800 };
test("the logo ends above the play bar, at the left", () => {
  assert.deepEqual(logoBox(false, { w: 1024, h: 256 }, deck), { x: 24, y: 544, w: 512, h: 128 });
});
test("in the game menu it ends at the top right", () => {
  const { x, y, w, h } = logoBox(true, { w: 768, h: 192 }, deck);
  assert.deepEqual([x + w, y, w, h].map(Math.round), [1222, 104, 384, 96]);
});
test("a small or tall logo keeps its shape and is never enlarged", () => {
  assert.equal(logoBox(false, { w: 100, h: 50 }, deck).w, 100);
  const tall = logoBox(false, { w: 500, h: 1000 }, deck);
  assert.deepEqual([tall.w, tall.h, tall.y + tall.h], [104, 208, 672]);
});
test("the way between two places", () => assert.equal(onto({ x: 24, y: 544, w: 512, h: 128 }, { x: 72, y: 300, w: 256, h: 64 }), "translate(48px, -244px) scale(0.5)"));
