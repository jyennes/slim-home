import assert from "node:assert/strict";
import test from "node:test";
import { type Direction, neighbourOf, pageCount, pageOf, PAGES, pageStart, slotOf, turnPage, pageRange, pageStyle, zoomBy } from "../src/home/grid.ts";

const STYLES = Object.keys(PAGES) as (keyof typeof PAGES)[];

test("every page is filled exactly, with no overlaps", () => {
  for (const style of STYLES) for (const page of [0, 1, 2]) {
    const { columns, rows } = PAGES[style];
    const cells = new Set<string>();
    let area = 0;
    for (let i = pageStart(page, style); i < pageStart(page + 1, style); i++) {
      const { x, y, w, h } = slotOf(i, style);
      assert.ok(x >= page * columns && x + w <= (page + 1) * columns && y + h <= rows);
      area += w * h;
      for (let cx = x; cx < x + w; cx++) for (let cy = y; cy < y + h; cy++) cells.add(`${cx},${cy}`);
    }
    assert.equal(area, columns * rows, style);
    assert.equal(cells.size, area, style);
  }
});
test("every game can be reached with the d-pad, however full the last page is", () => {
  for (const style of STYLES) for (let count = 1; count <= 50; count++) {
    const seen = new Set([0]);
    for (const at of seen) for (const way of ["up", "down", "left", "right"] as Direction[]) {
      const next = neighbourOf(at, way, count, style);
      if (next !== undefined) assert.ok(next < count), seen.add(next);
    }
    assert.equal(seen.size, count, `${count} games in ${style}`);
  }
});
test("moving goes to the tile alongside, and on to the next page", () => {
  assert.equal(neighbourOf(0, "right", 30, "mosaic"), 1);
  assert.equal(neighbourOf(0, "down", 30, "mosaic"), 7);
  assert.equal(neighbourOf(0, "left", 30, "mosaic"), undefined);
  assert.equal(neighbourOf(7, "down", 30, "mosaic"), undefined);
  assert.equal(neighbourOf(3, "right", 30, "mosaic"), 10);
  assert.equal(neighbourOf(10, "left", 30, "mosaic"), 3);
});
test("pages turn one at a time and stop at the ends", () => {
  assert.equal(pageCount(0, "mosaic"), 1);
  assert.equal(pageCount(10, "mosaic"), 1);
  assert.equal(pageCount(11, "mosaic"), 2);
  assert.equal(pageOf(22, "mosaic"), 1);
  assert.equal(pageOf(23, "mosaic"), 2);
  assert.equal(turnPage(4, 1, 30, "mosaic"), 10);
  assert.equal(turnPage(12, -1, 30, "mosaic"), 0);
  assert.equal(turnPage(4, -1, 30, "mosaic"), undefined);
  assert.equal(turnPage(29, 1, 30, "mosaic"), undefined);
});
test("the other styles move to the tile alongside too", () => {
  assert.equal(neighbourOf(4, "right", 30, "showcase"), 15);
  assert.equal(neighbourOf(7, "down", 30, "showcase"), 12);
  assert.equal(neighbourOf(0, "right", 30, "edge"), 1);
  assert.equal(neighbourOf(0, "right", 30, "five"), 1);
  assert.equal(neighbourOf(1, "down", 30, "five"), 3);
  assert.equal(neighbourOf(4, "right", 30, "five"), 8);
});
test("only this page and the ones beside it are drawn", () => {
  assert.deepEqual(pageRange("edge", 0), [0, 24]);
  assert.deepEqual(pageRange("edge", 25), [10, 54]);
});
test("zooming goes one size at a time and stops at both ends", () => {
  assert.equal(zoomBy("large", -1), "medium");
  assert.equal(zoomBy("medium", -1), "small");
  assert.equal(zoomBy("small", -1), undefined);
  assert.equal(zoomBy("small", 1), "medium");
  assert.equal(zoomBy("large", 1), undefined);
});
test("only the Grid style has sizes", () => {
  assert.equal(pageStyle({ mosaicStyle: "grid", mosaicZoom: "small" }), "small");
  assert.equal(pageStyle({ mosaicStyle: "mosaic", mosaicZoom: "small" }), "mosaic");
  assert.equal(pageCount(36, "small"), 1);
  assert.equal(neighbourOf(8, "right", 72, "small"), 36);
});
