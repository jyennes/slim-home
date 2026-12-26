import assert from "node:assert/strict";
import test from "node:test";
import { type Direction, neighbourOf, PAGE_COLUMNS, PAGE_ROWS, pageCount, pageOf, pageStart, slotOf, turnPage } from "../src/home/grid.ts";

test("every page is filled exactly, with no overlaps", () => {
  for (const page of [0, 1, 2]) {
    const cells = new Set<string>();
    let area = 0;
    for (let i = pageStart(page); i < pageStart(page + 1); i++) {
      const { x, y, w, h } = slotOf(i);
      assert.ok(x >= page * PAGE_COLUMNS && x + w <= (page + 1) * PAGE_COLUMNS && y + h <= PAGE_ROWS);
      area += w * h;
      for (let cx = x; cx < x + w; cx++) for (let cy = y; cy < y + h; cy++) cells.add(`${cx},${cy}`);
    }
    assert.equal(area, PAGE_COLUMNS * PAGE_ROWS);
    assert.equal(cells.size, area);
  }
});
test("every game can be reached with the d-pad, however full the last page is", () => {
  for (let count = 1; count <= 50; count++) {
    const seen = new Set([0]);
    for (const at of seen) for (const way of ["up", "down", "left", "right"] as Direction[]) {
      const next = neighbourOf(at, way, count);
      if (next !== undefined) assert.ok(next < count), seen.add(next);
    }
    assert.equal(seen.size, count, `${count} games`);
  }
});
test("moving goes to the tile alongside, and on to the next page", () => {
  assert.equal(neighbourOf(0, "right", 30), 1);
  assert.equal(neighbourOf(0, "down", 30), 7);
  assert.equal(neighbourOf(0, "left", 30), undefined);
  assert.equal(neighbourOf(7, "down", 30), undefined);
  assert.equal(neighbourOf(3, "right", 30), 10);
  assert.equal(neighbourOf(10, "left", 30), 3);
});
test("pages turn one at a time and stop at the ends", () => {
  assert.equal(pageCount(0), 1);
  assert.equal(pageCount(10), 1);
  assert.equal(pageCount(11), 2);
  assert.equal(pageOf(22), 1);
  assert.equal(pageOf(23), 2);
  assert.equal(turnPage(4, 1, 30), 10);
  assert.equal(turnPage(12, -1, 30), 0);
  assert.equal(turnPage(4, -1, 30), undefined);
  assert.equal(turnPage(29, 1, 30), undefined);
});
