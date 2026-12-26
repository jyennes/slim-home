import assert from "node:assert/strict";
import test from "node:test";
import { COLUMNS, COVER, coverRange, coverSpot, firstRow, GROUPS, leap, LIST, moveOn, moveTile, OPEN, ROWS_SHOWN, rowOf, skip, tilePage, tileRange, TILES, turnTiles, type Way } from "../src/library/wall.ts";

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
    const at = coverSpot(open, open, 0, true).x;
    assert.ok(at >= 47.9 && at + OPEN <= 1280 - 40, `column ${open}`);
    for (let i = 0; i < COLUMNS; i++) {
      const { x } = coverSpot(i, open, 0, true);
      if (i < open) assert.ok(x + COVER.w < at);
      if (i > open) assert.ok(x > at + OPEN);
    }
  }
});
test("other rows stand still", () => assert.equal(coverSpot(8, 3, 0, true).x, coverSpot(8, 0, 0, false).x));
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
test("a closed cover moves nothing, and every full row fits the screen", () => {
  for (let i = 0; i < COLUMNS; i++) assert.equal(coverSpot(i, 3, 0, false).x, coverSpot(i, 0, 0, false).x);
  assert.ok(coverSpot(COLUMNS - 1, 0, 0, false).x + COVER.w <= 1280 - 40);
  assert.ok(coverSpot(GROUPS.columns - 1, 0, 0, false, GROUPS).x + GROUPS.w <= 1280 - 40);
});
test("collections move by their own columns", () => {
  assert.equal(moveOn(1, "down", 9, GROUPS), 5);
  assert.equal(moveOn(6, "down", 9, GROUPS), 8);
  assert.equal(firstRow(0, 8, 9, GROUPS), 1);
  assert.deepEqual(coverRange(0, 100, GROUPS), [0, 16]);
});
test("left and right in the list go by letter, or by a screen", () => {
  const names = ["7 Days", "Abzu", "Alba", "Braid", "Éclair", "Echo", "Zoo", "Zuma"];
  const go = (at: number, by: 1 | -1) => leap(at, by, names.length, names);
  assert.deepEqual([0, 1, 3, 4].map((at) => go(at, 1)), [1, 3, 4, 6]);
  assert.deepEqual([6, 7].map((at) => go(at, 1)), [undefined, undefined]);
  assert.deepEqual([7, 6, 5, 4, 2, 1, 0].map((at) => go(at, -1)), [6, 4, 4, 3, 1, 0, undefined]);
  assert.equal(leap(0, 1, 40), LIST.rows);
  assert.equal(leap(38, 1, 40), 39);
  assert.equal(leap(39, 1, 40), undefined);
  assert.equal(leap(0, 1, 0), undefined);
});
test("the list keeps the selected name on screen and draws few", () => {
  let first = 0;
  for (let i = 0; i < 60; i++) {
    first = firstRow(first, i, 60, LIST);
    assert.ok(i >= first && i < first + LIST.rows);
  }
  const [from, to] = coverRange(100, 2000, LIST);
  assert.ok(from < 100 && to - from <= 20);
  assert.ok(LIST.top + LIST.rows * LIST.pitch <= 720 - 60 - 70, "above the footer and the count on the shortest screen");
});
test("every tile can be reached, and pages turn at every edge", () => {
  for (const count of [1, 7, 21, 22, 30, 64]) {
    const seen = new Set([0]);
    for (const at of seen) for (const way of ["up", "down", "left", "right"] as Way[]) {
      const next = moveTile(at, way, count);
      if (next !== undefined) assert.ok(next >= 0 && next < count && next !== at, `${count}: ${at} ${way}`), seen.add(next);
    }
    assert.equal(seen.size, count);
  }
  assert.equal(moveTile(13, "right", 64), 28, "the same row of the next page");
  assert.equal(moveTile(28, "left", 64), 13);
  assert.equal(moveTile(16, "down", 64), 23, "the same column of the next page");
  assert.equal(moveTile(23, "up", 64), 16);
  assert.equal(moveTile(20, "right", 24), 23, "a short page has no such row");
  assert.equal(moveTile(20, "right", 21), undefined);
  assert.equal(moveTile(7, "left", 64), undefined);
});
test("a page of tiles turns as a whole, and only nearby pages are drawn", () => {
  assert.equal(turnTiles(5, 1, 64), 26);
  assert.equal(turnTiles(20, 1, 24), 23);
  assert.equal(turnTiles(3, -1, 64), undefined);
  assert.equal(turnTiles(63, 1, 64), undefined);
  assert.equal(turnTiles(0, 1, 0), undefined);
  assert.equal(tilePage(21), 1);
  assert.deepEqual(tileRange(0, 5), [0, 5]);
  assert.deepEqual(tileRange(1000, 2000), [966, 966 + 3 * TILES.page]);
});
test("the triggers skip a screen, and stop at the first and last game", () => {
  assert.equal(skip(3, 1, 60), 3 + COLUMNS * ROWS_SHOWN);
  assert.equal(skip(5, -1, 60), 0);
  assert.equal(skip(55, 1, 60), 59);
  assert.equal(skip(59, 1, 60), undefined);
  assert.equal(skip(0, 1, 0), undefined);
  assert.equal(skip(0, 1, 60, LIST), LIST.rows);
  assert.equal(skip(1, 1, 60, GROUPS), 1 + GROUPS.columns * ROWS_SHOWN);
});
