import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULTS, floating, upgrade } from "../src/settings.ts";

test("a new install gets the defaults", () => assert.deepEqual(upgrade({}), DEFAULTS));

test("older on / off settings become a choice for the bottom", () => {
  assert.equal(upgrade({ xboxCards: true, tileStats: true }).xboxBottom, "cards");
  assert.equal(upgrade({ xboxCards: false, tileStats: true }).xboxBottom, "stats");
  assert.equal(upgrade({ xboxCards: false, tileStats: false }).xboxBottom, "none");
  assert.equal(upgrade({ cinemaProgress: true }).cinemaBottom, "progress");
  assert.equal(upgrade({ cinemaProgress: false }).cinemaBottom, "none");
});

test("a newer choice wins, and the old settings are dropped", () => {
  const settings = upgrade({ xboxCards: false, xboxBottom: "details", cinemaProgress: false, cinemaBottom: "details" });
  assert.equal(settings.xboxBottom, "details");
  assert.equal(settings.cinemaBottom, "details");
  assert.ok(!("xboxCards" in settings) && !("cinemaProgress" in settings));
});

test("Mosaic's old background becomes a theme and a background", () => {
  const from = (mosaicBackground: string) => { const s = upgrade({ mosaicBackground }); return [s.mosaicTheme, s.mosaicBackground]; };
  assert.deepEqual(from("light"), ["light", "plain"]);
  assert.deepEqual(from("dark"), ["dark", "plain"]);
  assert.deepEqual(from("art"), ["dark", "sharp"]);
  assert.deepEqual(upgrade({ mosaicTheme: "oled", mosaicBackground: "blurred" }).mosaicBackground, "blurred");
});

test("one switch turns every floating menu on or off", () => {
  assert.ok(Object.values(floating(upgrade({ floatMenus: true }))).every(Boolean));
  assert.ok(!Object.values(floating(upgrade({ floatMenus: false }))).some(Boolean));
  // 0.8.0-beta.15 saved four switches. Those who never turned one on still get all of them from the new switch.
  const off = { floatSides: false, floatOptions: false };
  assert.equal(upgrade(off).floatMenus, false);
  assert.ok(!("floatBar" in upgrade({ floatMenus: true, floatBar: true })));
  assert.deepEqual(upgrade({ ...off, floatBar: true }), DEFAULTS);
  assert.ok(!("floatPrompts" in upgrade({ floatMenus: true, floatPrompts: true })));
  assert.ok(Object.values(floating({ ...upgrade(off), floatMenus: true })).every(Boolean));
  assert.deepEqual(floating(upgrade({ ...off, floatSides: true })), { ...off, floatSides: true });
});
