import assert from "node:assert/strict";
import test, { mock } from "node:test";
import { takeOver } from "../src/handover.ts";

const registry = (globalThis as any).__slimHome;
const router = () => ({ patches: [] as unknown[], addPatch(_: string, patch: unknown) { this.patches.push(patch); } });
const Old = () => null, New = () => null;
const OldPanel = () => null, NewPanel = () => null;

test("an update never leaves a gap for Steam's home", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const decky = router();
  const stopOld = takeOver(decky, "/library/home", Old, OldPanel);
  stopOld();
  assert.equal(registry.Current, Old, "old version stays while the new one loads");
  const stopNew = takeOver(decky, "/library/home", New, NewPanel);
  mock.timers.tick(10_000);
  assert.equal(registry.Current, New, "the old version's goodbye must not remove the new one");
  assert.equal(decky.patches.length, 1);
  stopNew();
  const stopAgain = takeOver(decky, "/library/home", New, NewPanel);
  mock.timers.tick(10_000);
  assert.equal(registry.Current, New, "restarting the same version must not remove it either");
  stopAgain();
  mock.timers.tick(10_000);
  assert.equal(registry.Current, undefined, "removing the plugin gives Steam its home back");
  mock.timers.reset();
});
test("a restarted Decky gets a new slot", () => {
  const decky = router();
  takeOver(decky, "/library/home", New, NewPanel);
  assert.equal(decky.patches.length, 1);
});
test("settings left open during an update become the new version's", () => {
  const decky = router();
  const stopOld = takeOver(decky, "/library/home", Old, OldPanel);
  let redraws = 0;
  const redraw = () => void redraws++;
  registry.listeners.add(redraw);
  stopOld();
  assert.equal(registry.Panel, OldPanel, "nothing blank while the new one loads");
  takeOver(decky, "/library/home", New, NewPanel);
  assert.equal(registry.Panel, NewPanel);
  assert.equal(redraws, 1, "the open panel is told");
  registry.listeners.delete(redraw);
});
