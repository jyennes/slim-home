import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { neighbour, achievementsOf, readLibrary, readShelves, toGame } from "../src/steam/library.ts";
import * as format from "../src/home/format.ts";

const g = globalThis as any;
const app = (appid: number, extra = {}) => ({ appid, app_type: 1, display_name: `Game ${appid}`, installed: true, ...extra });
const steam = (apps: any[], groups: Record<string, any[]> = {}) => {
  g.collectionStore = {
    GetCollection: (id: string) => (groups[id] ? { allApps: groups[id] } : undefined),
    allAppsCollection: { allApps: apps },
  };
};
const names = (source: any = "installed", sort: any = "recent") => readLibrary({ source, sort })?.games.map((x) => x.appid);
beforeEach(() => { delete g.collectionStore; delete g.appAchievementProgressCache; });

test("missing Steam stores read as unavailable, not empty", () => {
  assert.equal(readLibrary({ source: "all", sort: "name" }), undefined);
  steam([]);
  assert.deepEqual(names(), []);
});
test("a store that throws is treated as unavailable", () => {
  g.collectionStore = { get allAppsCollection() { throw new Error("changed"); }, GetCollection() { throw new Error("changed"); } };
  assert.equal(readLibrary({ source: "all", sort: "name" }), undefined);
});
test("filters by source and leaves out hidden games, tools and duplicates", () => {
  const apps = [app(1), app(2, { installed: false }), app(3), app(4, { app_type: 4 }), app(1)];
  steam(apps, { hidden: [app(3)], favorite: [app(2)] });
  assert.deepEqual(names("installed"), [1]);
  assert.deepEqual(names("all", "name"), [1, 2]);
  assert.deepEqual(names("favorites"), [2]);
});
test("non-Steam and installed games are in one list", () => {
  steam([app(1), app(2, { app_type: 1073741824, installed: false }), app(3, { installed: false })]);
  assert.deepEqual(names("installed", "name"), [1, 2]);
});
test("the Library page has Steam's tabs, with non-Steam games among the installed ones", () => {
  const apps = [app(1), app(2, { installed: false }), app(3, { app_type: 1073741824 }), app(4), app(5, { app_type: 2 })];
  steam(apps, { hidden: [app(4)], favorite: [app(2)], "deck-games": [app(1), app(4)] });
  g.collectionStore.userCollections = [
    { id: "favorite", displayName: "Favorites", allApps: [app(2)] },
    { id: "uc-2", displayName: "RPG", allApps: [app(1), app(4), app(3)] },
    { id: "uc-1", displayName: "Co-op", allApps: [app(2)] },
    { id: "uc-3", displayName: "Only hidden", allApps: [app(4)] },
    { get id() { throw new Error("changed"); } },
  ];
  const { collections, ...lists } = readShelves("name")!;
  const only = (games: any[]) => games.map((x) => x.appid);
  assert.deepEqual(Object.fromEntries(Object.entries(lists).map(([id, games]) => [id, only(games)])), { installed: [1, 3, 5], deck: [1], favorites: [2], shortcuts: [3], all: [1, 2, 3, 5] });
  assert.deepEqual(collections.map((c) => [c.name, only(c.games)]), [["Co-op", [2]], ["RPG", [1, 3]]]);
});
test("the Library page works without collections, and tells missing stores from empty ones", () => {
  assert.equal(readShelves("name"), undefined);
  steam([app(1)]);
  assert.deepEqual(readShelves("name")!.collections, []);
  Object.defineProperty(g.collectionStore, "userCollections", { get() { throw new Error("changed"); } });
  assert.equal(readShelves("name")!.installed.length, 1);
});
test("sorts by recent, name and playtime", () => {
  steam([
    app(1, { display_name: "B", rt_last_time_played: 10, minutes_playtime_forever: 5 }),
    app(2, { display_name: "A", rt_last_time_played: 5, minutes_playtime_forever: 9 }),
    app(3, { display_name: "C" }),
  ]);
  assert.deepEqual(names("all", "recent"), [1, 2, 3]);
  assert.deepEqual(names("all", "name"), [2, 1, 3]);
  assert.deepEqual(names("all", "playtime"), [2, 1, 3]);
});
test("non-Steam games keep their own launch id and count as installed", () => {
  const game = toGame({ appid: 9, app_type: 1073741824, m_gameid: "12345678901234567890", display_name: "Emulator" })!;
  assert.equal(game.gameid, "12345678901234567890");
  assert.equal(game.installed, true);
});
test("recent playtime is read when Steam has it", () => {
  assert.equal(toGame(app(1, { minutes_playtime_last_two_weeks: 90 }))!.recentPlaytime, 90);
  assert.equal(toGame(app(1))!.recentPlaytime, 0);
});
test("achievements are only shown when Steam has a total", () => {
  const game = toGame(app(1))!;
  assert.equal(achievementsOf(game), undefined);
  g.appAchievementProgressCache = { m_achievementProgress: { mapCache: new Map([[1, { unlocked: 0, total: 20 }]]) } };
  assert.deepEqual(achievementsOf(game), { unlocked: 0, total: 20 });
});
test("times read naturally", () => {
  const now = new Date(2026, 0, 10, 0, 30);
  const at = (...a: [number, number, number, number]) => new Date(...a).getTime() / 1000;
  assert.equal(format.lastPlayed(at(2026, 0, 9, 23), now), "Played yesterday");
  assert.equal(format.lastPlayed(at(2026, 0, 10, 0), now), "Played today");
  assert.equal(format.lastPlayed(0, now), "Never played");
  assert.equal(format.playtime(45), "45 min");
  assert.equal(format.playtime(120), "2 hr");
  assert.equal(format.clock(new Date(2026, 0, 1, 0, 5), false), "12:05 AM");
  assert.equal(format.clock(new Date(2026, 0, 1, 0, 5), true), "00:05");
});

test("the next and previous game stop at the ends", () => {
  const games = [{ appid: 1 }, { appid: 2 }, { appid: 3 }] as any;
  assert.equal(neighbour(games, 2, 1)?.appid, 3);
  assert.equal(neighbour(games, 2, -1)?.appid, 1);
  assert.equal(neighbour(games, 3, 1), undefined);
  assert.equal(neighbour(games, 1, -1), undefined);
  assert.equal(neighbour(games, 99, 1)?.appid, 1);
  assert.equal(neighbour([], 1, 1), undefined);
});
