import assert from "node:assert/strict";
import test from "node:test";
import { createWheel } from "../src/home/wheel.ts";

const setup = (count = 100, at = 50) => {
  const row = { at, ticks: 0, time: 1000 };
  const wheel = createWheel({ move: (by) => (row.at + by < 0 || row.at + by >= count ? false : ((row.at += by), true)), tick: () => row.ticks++ });
  /** Clockwise from `from` by `by` degrees, a message for every `each` of them. */
  const turn = (from: number, by: number, each = 4, radius = 0.8) => {
    for (let i = 0; i <= Math.abs(by) / each; i++) {
      const angle = ((from + Math.sign(by) * i * each) * -Math.PI) / 180;
      wheel.touch(Math.cos(angle) * radius, Math.sin(angle) * radius, (row.time += 8));
    }
  };
  return { row, wheel, turn };
};

test("a full turn is nine games, either way, wherever it starts", () => {
  for (const from of [0, 100, 179, 200, 359]) {
    const { row, turn } = setup();
    turn(from, 364);
    assert.equal(row.at, 59);
    row.time += 1000;
    turn(from, -364);
    assert.equal(row.at, 50);
  }
});
test("there are clicks between games, and less than a game moves nothing", () => {
  const { row, turn } = setup();
  turn(0, 36);
  assert.equal(row.at, 50);
  assert.ok(row.ticks >= 6 && row.ticks <= 7);
});
test("a new touch starts again", () => {
  const { row, wheel, turn } = setup();
  turn(0, 36);
  row.time += 1000;
  turn(90, 36);
  assert.equal(row.at, 50);
  // Lifted, and put down elsewhere at once.
  wheel.touch(0, 0, (row.time += 8));
  turn(180, 36);
  assert.equal(row.at, 50);
});
test("resting in the middle and going straight across are not turns", () => {
  const { row, wheel, turn } = setup();
  turn(0, 720, 30, 0.1);
  for (let x = -1; x <= 1; x += 0.05) wheel.touch(x, 0.02, (row.time += 8));
  wheel.touch(-0.9, 0.05, (row.time += 8));
  assert.equal(row.at, 50);
  assert.ok(row.ticks <= 2);
});
test("at the end it stops clicking, and turning back moves at once", () => {
  const { row, turn } = setup(10, 8);
  turn(0, 200);
  assert.equal(row.at, 9);
  const { ticks } = row;
  turn(200, 360);
  assert.equal(row.ticks, ticks);
  turn(560, -44);
  assert.equal(row.at, 8);
});
