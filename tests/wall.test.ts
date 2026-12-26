import assert from "node:assert/strict";
import test from "node:test";
import { COLUMNS, COVER, coverRange, coverSpot, firstRow, moveOn, OPEN, ROWS_SHOWN, rowOf, type Way } from "../src/library/wall.ts";

test("every game can be reached, however full the last row is", () => {
  for (let count = 1; count <= 30; count++) {
    const seen = new Set([0]);
    for (const at of seen) for (const way of ["up", "down", "left", "right"] as Way[]) {
      const next = moveOn(at, way, count);
      if (next !== undefined) assert.ok(next >= 0 && next < count), seen.add(next);
    }
    assert.equal(seen.size, count);
  }
});
test("up and down keep the column, and down reaches a short last row", () => {
  assert.equal(moveOn(3, "down", 20), 10);
  assert.equal(moveOn(10, "up", 20), 3);
  assert.equal(moveOn(13, "down", 16), 15);
  assert.equal(moveOn(15, "down", 16), undefined);
  assert.equal(moveOn(2, "up", 16), undefined);
  assert.equal(moveOn(0, "left", 16), undefined);
  assert.equal(moveOn(15, "right", 16), undefined);
});
test("the open cover is always whole, and never over the ones beside it", () => {
  for (let open = 0; open < COLUMNS; open++) {
    const at = coverSpot(open, open, 0).x;
    assert.ok(at >= 47.9 && at + OPEN <= 1280 - 40, `column ${open}`);
    for (let i = 0; i < COLUMNS; i++) {
      const { x } = coverSpot(i, open, 0);
      if (i < open) assert.ok(x + COVER.w < at);
      if (i > open) assert.ok(x > at + OPEN);
    }
  }
});
test("other rows stand still", () => assert.equal(coverSpot(8, 3, 0).x, coverSpot(8, 0, 0).x));
test("the selected row is always one of the whole ones", () => {
  for (const count of [0, 1, 7, 8, 15, 40]) {
    let first = 0;
    for (let i = 0; i < Math.max(1, count); i++) {
      first = firstRow(first, i, count);
      assert.ok(first >= 0 && rowOf(i) >= first && rowOf(i) < first + ROWS_SHOWN);
    }
  }
  assert.equal(firstRow(9, 0, 3), 0, "a shorter list goes back to its start");
});
test("only covers near the screen are drawn, however large the library is", () => {
  const [from, to] = coverRange(100, 2000);
  assert.ok(to - from <= COLUMNS * (ROWS_SHOWN + 3));
  assert.deepEqual(coverRange(0, 3), [0, 3]);
});
