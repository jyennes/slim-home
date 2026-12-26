import assert from "node:assert/strict";
import test, { mock } from "node:test";
import { createElement } from "react";
import { LibrarySlot, takeLibrary, takeOver } from "../src/handover.ts";

const registry = (globalThis as any).__slimHome;
const router = () => ({ patches: [] as any[], addPatch(_: string, patch: unknown) { this.patches.push(patch); }, removePatch(_: string, patch: unknown) { this.patches.splice(this.patches.indexOf(patch), 1); } });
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

test("Steam's Library is only patched while ours is on", () => {
  const decky = router();
  const library = takeLibrary(decky, "/library", New);
  assert.equal(decky.patches.length, 0);
  library.show(true);
  library.show(true);
  assert.equal(decky.patches.length, 1);
  const original = createElement("div");
  const { children } = decky.patches[0]({ children: original });
  assert.equal(children.type, LibrarySlot);
  assert.equal(children.props.original, original, "Steam's page is kept to fall back to");
  library.show(false);
  assert.equal(decky.patches.length, 0);
  assert.equal(registry.Library, undefined);
});
test("an update keeps our Library on screen, and removing the plugin gives Steam's back", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const decky = router();
  const old = takeLibrary(decky, "/library", Old);
  old.show(true);
  old.giveBack();
  mock.timers.tick(1000);
  assert.equal(registry.Library, Old);
  const next = takeLibrary(decky, "/library", New);
  next.show(true);
  mock.timers.tick(10_000);
  assert.equal(registry.Library, New);
  assert.equal(decky.patches.length, 1);
  next.giveBack();
  mock.timers.tick(10_000);
  assert.equal(registry.Library, undefined);
  assert.equal(decky.patches.length, 0);
  mock.timers.reset();
});
