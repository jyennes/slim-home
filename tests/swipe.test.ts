import assert from "node:assert/strict";
import test from "node:test";
import { createSwipe } from "../src/home/swipe.ts";

const setup = (count = 20, at = 5) => {
  const row = { at };
  const swipe = createSwipe({ pitch: () => 100, move: (by) => (row.at + by < 0 || row.at + by >= count ? false : ((row.at += by), true)) });
  return { row, swipe };
};
const point = (x: number, time: number, y = 300) => ({ x, y, time });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

test("the row follows a slow drag and stays where it is let go", async () => {
  const { row, swipe } = setup();
  swipe.down(point(800, 0));
  for (let i = 1; i <= 10; i++) swipe.drag(point(800 - i * 30, i * 100));
  assert.equal(row.at, 8);
  for (let i = 1; i <= 10; i++) swipe.drag(point(500 + i * 40, 1000 + i * 100));
  assert.equal(row.at, 4);
  swipe.drag(point(900, 2500));
  swipe.up(point(900, 2600));
  await wait(80);
  assert.equal(row.at, 4);
  assert.ok(swipe.takesClick());
  assert.ok(!swipe.takesClick());
});
test("a tap is left alone, even with a shaky finger", () => {
  const { row, swipe } = setup();
  swipe.down(point(800, 0));
  assert.ok(!swipe.drag(point(794, 40, 305)));
  swipe.up(point(794, 60, 305));
  assert.equal(row.at, 5);
  assert.ok(!swipe.takesClick());
});
test("moving up or down does not move the row", () => {
  const { row, swipe } = setup();
  swipe.down(point(800, 0));
  swipe.drag(point(790, 20, 340));
  swipe.drag(point(400, 60, 400));
  swipe.up(point(400, 80, 400));
  assert.equal(row.at, 5);
});
test("a short flick moves one tile, and a hard one runs on and stops at the end", async () => {
  const short = setup();
  short.swipe.down(point(800, 0));
  short.swipe.drag(point(780, 30));
  short.swipe.drag(point(765, 60));
  short.swipe.up(point(765, 62));
  assert.equal(short.row.at, 6);

  const hard = setup(9);
  hard.swipe.down(point(800, 0));
  for (let i = 1; i <= 4; i++) hard.swipe.drag(point(800 - i * 50, i * 15));
  hard.swipe.up(point(600, 61));
  await wait(400);
  assert.equal(hard.row.at, 8);
});
test("touching a running row stops it without pressing anything", async () => {
  const { row, swipe } = setup(100, 5);
  swipe.down(point(800, 0));
  for (let i = 1; i <= 4; i++) swipe.drag(point(800 - i * 60, i * 15));
  swipe.up(point(560, 61));
  swipe.takesClick();
  swipe.down(point(700, 90));
  const at = row.at;
  swipe.up(point(700, 120));
  assert.ok(swipe.takesClick());
  await wait(150);
  assert.equal(row.at, at);
});
test("with whole pages, one swipe turns one page however fast it is", async () => {
  for (const [to, time] of [[300, 20], [760, 20]]) { // a long flick and a short one
    const row = { at: 5 };
    const swipe = createSwipe({ pitch: () => 460, paged: () => true, move: (by) => ((row.at += by), true) });
    swipe.down(point(800, 0));
    swipe.drag(point(to, time));
    swipe.up(point(to, time + 1));
    await wait(200);
    swipe.stop();
    assert.equal(row.at, 6);
  }
});
