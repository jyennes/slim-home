import assert from "node:assert/strict";
import test from "node:test";
import { openAt, openWidth, SLICE, sliceAt, sliceRange } from "../src/home/slices.ts";

test("the slices fill the screen, however many games there are and whichever is open", () => {
  for (let count = 1; count <= 40; count++) for (let selected = 0; selected < count; selected++) {
    const [from, to] = sliceRange(selected, count);
    assert.ok(sliceAt(from, selected, count) <= 0, `left, ${selected} of ${count}`);
    const end = sliceAt(to, selected, count) + (to === selected ? openWidth(count) : SLICE);
    assert.ok(end >= 1280, `right, ${selected} of ${count}`);
  }
});
test("each slice ends where the next begins", () => {
  for (let i = 0; i < 19; i++) assert.equal(sliceAt(i + 1, 7, 20) - sliceAt(i, 7, 20), i === 7 ? openWidth(20) : SLICE);
});
test("the open slice is always whole", () => {
  for (let count = 1; count <= 40; count++) for (let selected = 0; selected < count; selected++) {
    const at = openAt(selected, count);
    assert.ok(at >= 0 && at + openWidth(count) <= 1280);
  }
});
test("only a few slices are drawn from a large library", () => {
  for (const selected of [0, 1, 1000, 1998, 1999]) {
    const [from, to] = sliceRange(selected, 2000);
    assert.ok(from <= selected && to >= selected && from >= 0 && to < 2000);
    assert.ok(to - from < 12);
  }
});
