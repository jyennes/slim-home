import assert from "node:assert/strict";
import test, { mock } from "node:test";
import { onLaunch, watchLaunch } from "../src/steam/launch.ts";
import { findGame } from "../src/steam/library.ts";

/** Starts watching game 5, and returns ways to act as Steam. */
function start(gone = true, action?: number) {
  const heard: Record<string, (...args: any[]) => void> = {};
  let open = 0, reveals = 0;
  const register = (name: string) => (f: any) => (open++, (heard[name] = f), { unregister: () => open-- });
  const Apps = Object.fromEntries(["Start", "TaskChange", "UserRequest", "ShowError", "End"].map((n) => [`RegisterForGameAction${n}`, register(n)]));
  (globalThis as any).SteamClient = { Apps, GameSessions: { RegisterForAppLifetimeNotifications: register("Lifetime") } };
  const stop = watchLaunch("5", () => gone, () => reveals++, action);
  return {
    heard, stop,
    task: (name: string, app = "5") => heard.TaskChange(1, app, "LaunchApp", name, ""),
    get reveals() { return reveals; },
    get open() { return open; },
  };
}
const timed = (name: string, run: () => void) =>
  test(name, () => {
    mock.timers.enable({ apis: ["setTimeout"] });
    try { run(); } finally { mock.timers.reset(); }
  });

timed("a normal launch stays covered while the game loads, and ends when it closes", () => {
  const it = start();
  it.heard.Start(1, "5", "LaunchApp", 100);
  for (const step of ["SynchronizingCloud", "CreatingProcess", "WaitingGameWindow"]) it.task(step), mock.timers.tick(5000);
  it.heard.Lifetime({ bRunning: true });
  it.heard.End(1);
  mock.timers.tick(30_000);
  assert.equal(it.reveals, 0);
  it.heard.Lifetime({ bRunning: false });
  assert.equal(it.reveals, 1);
  assert.equal(it.open, 0, "nothing keeps listening");
  mock.timers.tick(200_000);
  assert.equal(it.reveals, 1);
});
timed("a launch that is cancelled, fails or shows an error is revealed at once", () => {
  for (const step of ["Cancelled", "Failed"]) {
    const it = start();
    it.task(step);
    assert.equal(it.reveals, 1, step);
  }
  const it = start();
  it.task("Starting");
  it.heard.ShowError(1, "5", "LaunchApp", "no", "");
  assert.equal(it.reveals, 1);
});
timed("a question is revealed, unless Steam answers it itself", () => {
  const asks = start();
  asks.task("ShowEula");
  mock.timers.tick(1000);
  assert.equal(asks.reveals, 1);
  const answers = start();
  answers.task("SynchronizingCloud");
  answers.heard.UserRequest(1, "5", "LaunchApp", "ShowLaunchOption", "5");
  answers.task("CreatingProcess");
  mock.timers.tick(5000);
  assert.equal(answers.reveals, 0);
  answers.stop();
});
timed("a long step before loading is revealed, so its progress can be seen", () => {
  const it = start();
  it.task("ProcessingShaderCache");
  mock.timers.tick(6000);
  assert.equal(it.reveals, 1);
});
timed("another game's launch changes nothing", () => {
  const it = start();
  it.task("CreatingProcess");
  it.task("Failed", "6");
  assert.equal(it.reveals, 0);
  it.stop();
});
timed("without news from Steam the cover still goes", () => {
  const stayed = start(false);
  mock.timers.tick(5000);
  assert.equal(stayed.reveals, 1);
  const left = start();
  mock.timers.tick(5000);
  assert.equal(left.reveals, 0);
  mock.timers.tick(10_000);
  assert.equal(left.reveals, 1);
  delete (globalThis as any).SteamClient;
  let reveals = 0;
  watchLaunch("5", () => true, () => reveals++);
  mock.timers.tick(5000);
  mock.timers.tick(10_000);
  assert.equal(reveals, 1);
});
timed("a launch that had already begun is followed by its number", () => {
  const begun = (more: (it: ReturnType<typeof start>) => void) => {
    const it = start(false, 9);
    more(it);
    return it.reveals;
  };
  assert.equal(begun((it) => it.heard.ShowError(9, "5", "LaunchApp", "no", "")), 1);
  assert.equal(begun((it) => it.heard.ShowError(8, "6", "LaunchApp", "no", "")), 0);
  assert.equal(begun(() => mock.timers.tick(5500)), 0, "still on the page it was started from, but Steam is busy");
  assert.equal(begun(() => mock.timers.tick(6000)), 1, "no news");
});
test("only launches are told of, with their number", () => {
  const it = start();
  const heard: unknown[] = [];
  it.stop();
  const stop = onLaunch((launch) => heard.push(launch));
  it.heard.Start(3, "5", "UpdateApp", 100);
  it.heard.Start(4, "5", "LaunchApp", 100);
  assert.deepEqual(heard, [{ gameid: "5", action: 4 }]);
  stop();
  assert.equal(it.open, 0);
});
test("a launch is matched to its game by either id", () => {
  const app = { appid: 77, m_gameid: "15564440312192434176", app_type: 1073741824, display_name: "Mine" };
  Object.assign(globalThis, { appStore: undefined, collectionStore: { allAppsCollection: { allApps: [app] } } });
  assert.equal(findGame("15564440312192434176")?.name, "Mine");
  assert.equal(findGame("77")?.name, "Mine");
  assert.equal(findGame("78"), undefined);
});
