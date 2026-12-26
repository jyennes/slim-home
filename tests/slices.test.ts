import assert from "node:assert/strict";
import test from "node:test";
import { jump, openAt, openWidth, reelMove, SLICE, sliceAt, sliceRange, stackPlaces, stackSpot, WALL, wallAt, wallLeap, wallMove, wallPlace, wallRange, wallShift } from "../src/home/slices.ts";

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
test("the stack never has a game twice, and shows every game of a small library", () => {
  for (let count = 1; count <= 12; count++) for (let at = -5; at <= 15; at++) {
    const games = stackPlaces(at, count).map((place) => ((place % count) + count) % count);
    assert.equal(new Set(games).size, games.length);
    assert.equal(games.length, Math.min(count, 6));
    assert.ok(stackPlaces(at, count).includes(at));
  }
});
test("cards further back are smaller and show at the right of the one in front", () => {
  for (let i = 0; i < 4; i++) {
    assert.ok(stackSpot(i + 1).edge > stackSpot(i).edge);
    assert.ok(stackSpot(i + 1).scale < stackSpot(i).scale);
  }
});
test("every game on the wall and in the reel can be reached", () => {
  for (const move of [wallMove, reelMove]) for (let count = 1; count <= 30; count++) {
    const seen = new Set([0]);
    for (const at of seen) for (const way of ["up", "down", "left", "right"] as const) {
      const next = move(at, way, count);
      if (next !== undefined) assert.ok(next >= 0 && next < count && next !== at), seen.add(next);
    }
    assert.equal(seen.size, count);
  }
});
test("the first game leads up to the top bar", () => {
  assert.equal(wallMove(0, "up", 30), undefined);
  assert.equal(reelMove(0, "up", 30), undefined);
});
/** The middle of a cover on screen: its place on the wall, turned and moved as the page does it. */
const wallSpot = (index: number, selected: number, count: number) => {
  const { x, y } = wallPlace(index), shift = wallShift(selected, count), turn = (WALL.lean * Math.PI) / 180;
  return { x: shift.x + x * Math.cos(turn) - y * Math.sin(turn), y: shift.y + x * Math.sin(turn) + y * Math.cos(turn) };
};
test("the wall only slides as far as covers are drawn", () => {
  assert.equal(wallLeap(4, 5), false);
  assert.equal(wallLeap(4, 6), false);
  assert.equal(wallLeap(4, 12), true);
  assert.equal(wallLeap(12, 4), true);
});
test("the selected cover on the wall is on screen, and few covers are drawn", () => {
  for (const count of [1, 2, 3, 4, 9, 40, 2000]) for (const selected of [0, 1, 2, 3, count >> 1, count - 2, count - 1].filter((i) => i >= 0 && i < count)) {
    const { x, y } = wallSpot(selected, selected, count);
    const at = wallAt(selected, count);
    assert.ok(Math.abs(x - at.x) < 0.001 && Math.abs(y - at.y) < 0.001);
    assert.ok(x - WALL.width / 2 > 0 && x + WALL.width / 2 < 1280);
    const [from, to] = wallRange(selected, count);
    assert.ok(from <= selected && to >= selected && to < count && to - from < 18);
  }
});
test("nothing on screen is left out of the wall", () => {
  for (const count of [5, 40]) for (let selected = 0; selected < count; selected++) {
    const [from, to] = wallRange(selected, count);
    for (let i = 0; i < count; i++) {
      const { x, y } = wallSpot(i, selected, count);
      // Half of a cover as it leans, on each axis.
      if (x > -198 && x < 1478 && y > -260 && y < 1000) assert.ok(i >= from && i <= to, `${i} from ${selected} of ${count}`);
    }
  }
});
test("jumping stops at the ends", () => {
  assert.equal(jump(3, 8, 40), 11);
  assert.equal(jump(3, -8, 40), 0);
  assert.equal(jump(0, -8, 40), undefined);
  assert.equal(jump(39, 8, 40), undefined);
});
