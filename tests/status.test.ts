import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { statusOf } from "../src/steam/status.ts";

const g = globalThis as any;
const game = (display_status?: number, status_percentage = 0) => ({ appid: 7, overview: { local_per_client_data: { display_status, status_percentage } } }) as any;
beforeEach(() => { delete g.appStore; delete g.downloadsStore; });

test("says what Steam is doing with a game", () => {
  const said = { 4: "Running", 18: "Paused", 19: "Queued", 20: "Update", 22: "Paused", 23: "Queued" };
  for (const [status, words] of Object.entries(said)) assert.equal(statusOf(game(Number(status))), words);
});
test("says nothing about a game at rest, or when Steam has changed", () => {
  assert.equal(statusOf(game(11)), undefined);
  assert.equal(statusOf(game()), undefined);
  assert.equal(statusOf({ appid: 7, overview: {} } as any), undefined);
  assert.equal(statusOf({ appid: 7, overview: { get local_per_client_data() { throw new Error("changed"); } } } as any), undefined);
});
test("the active download is counted by Steam's downloads, others by their own item or the game", () => {
  assert.equal(statusOf(game(7, 12.7)), "12%");
  g.downloadsStore = { LocalDownloadOverview: { update_appid: 7, overall_percent_complete: 42 }, GetDownloadItem: () => ({ overall_percent_complete: 5 }) };
  assert.equal(statusOf(game(7, 12)), "42%");
  g.downloadsStore.LocalDownloadOverview.update_appid = 8;
  assert.equal(statusOf(game(6, 12)), "5%");
  g.downloadsStore.GetDownloadItem = () => { throw new Error("changed"); };
  assert.equal(statusOf(game(6, 12)), "12%");
});
test("reads the game as it is now, not as it was when the library was read", () => {
  g.appStore = { GetAppOverviewByAppID: () => game(4).overview };
  assert.equal(statusOf(game(11)), "Running");
});
