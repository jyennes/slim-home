import assert from "node:assert/strict";
import { test } from "node:test";
import { MARK, markSize } from "../src/home/marks.ts";

test("a logo of any shape keeps it and fits in its box", () => {
  for (const [w, h] of [[900, 260], [640, 360], [500, 500], [200, 800], [1200, 60]]) {
    const size = markSize(w, h);
    assert.ok(Math.abs(size.width / size.height - w / h) < 1e-9);
    assert.ok(size.width <= MARK.width - 2 * MARK.margin + 1e-9 && size.height <= MARK.height - 2 * MARK.margin + 1e-9);
  }
});

test("logos that fit cover the same area, whatever their shape or resolution", () => {
  const area = ([w, h]: number[]) => { const size = markSize(w, h); return Math.round(size.width * size.height); };
  assert.equal(area([400, 200]), area([1000, 400]));
  assert.equal(area([400, 200]), area([800, 400]));
});
