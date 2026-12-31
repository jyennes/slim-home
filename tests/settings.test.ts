import assert from "node:assert/strict";
import { test } from "node:test";
import { paletteKey } from "../src/home/palettes.ts";
import { libraryStyleOf, allDefaults, DEFAULTS, floating, LOOK_SETTINGS, lookDefaults, pageMotionOf, type Settings, upgrade } from "../src/settings.ts";

test("a new install gets the defaults", () => assert.deepEqual(upgrade({}), DEFAULTS));

test("older on / off settings become a choice for the bottom", () => {
  assert.equal(upgrade({ xboxCards: true, tileStats: true }).xboxBottom, "cards");
  assert.equal(upgrade({ xboxCards: false, tileStats: true }).xboxBottom, "stats");
  assert.equal(upgrade({ xboxCards: false, tileStats: false }).xboxBottom, "none");
  assert.equal(upgrade({ cinemaProgress: true }).cinemaBottom, "progress");
  assert.equal(upgrade({ cinemaProgress: false }).cinemaBottom, "none");
});

test("a newer choice wins, and the old settings are dropped", () => {
  const settings = upgrade({ xboxCards: false, xboxBottom: "details", cinemaProgress: false, cinemaBottom: "progress" });
  assert.equal(settings.xboxBottom, "details");
  assert.equal(settings.cinemaBottom, "progress");
  assert.ok(!("xboxCards" in settings) && !("cinemaProgress" in settings));
});

test("the game page animation is off until chosen, and stays on for who chose it for the Deck style", () => {
  const settings = upgrade({ gamePageMotion: true });
  assert.ok(settings.pageMotion === undefined && !("gamePageMotion" in settings));
  assert.ok(upgrade({ cinemaMotion: true }).pageMotion && upgrade({ cinemaMotion: false }).pageMotion === undefined);
});

test("Cinema's game details, no longer offered, become the default", () => assert.equal(upgrade({ cinemaBottom: "details" }).cinemaBottom, DEFAULTS.cinemaBottom));

test("Mosaic's old background becomes a theme and a background", () => {
  const from = (mosaicBackground: string) => { const s = upgrade({ mosaicBackground }); return [s.mosaicTheme, s.mosaicBackground]; };
  assert.deepEqual(from("light"), ["light", "plain"]);
  assert.deepEqual(from("dark"), ["dark", "plain"]);
  assert.deepEqual(from("art"), ["dark", "sharp"]);
  assert.deepEqual(upgrade({ mosaicTheme: "oled", mosaicBackground: "blurred" }).mosaicBackground, "blurred");
});

test("Dock's old background becomes a theme and a background that look the same", () => {
  const from = (dockBackground: string) => { const s = upgrade({ dockBackground }); return [s.dockTheme, s.dockBackground]; };
  assert.deepEqual(from("art"), ["dark", "sharp"]);
  for (const theme of ["light", "dark", "oled"]) assert.deepEqual(from(theme), [theme, "plain"]);
  assert.deepEqual(upgrade({ dockTheme: "light", dockBackground: "blurred" }), { ...DEFAULTS, dockTheme: "light", dockBackground: "blurred" });
});

test("Logos stays on Home in the look it moved to, and Edge gives way to Curtain", () => {
  assert.deepEqual(upgrade({ look: "gallery", galleryLayout: "logos", cinemaStyle: "noir" }), { ...DEFAULTS, look: "cinema", cinemaStyle: "logos" });
  assert.deepEqual(upgrade({ look: "mosaic", mosaicStyle: "edge" }), { ...DEFAULTS, look: "curtain" });
  assert.deepEqual(upgrade({ look: "curtain", curtainStyle: "edge", curtainPalette: "rose" }), { ...DEFAULTS, look: "curtain", curtainPalette: "rose" });
  // In a look that is not on, the style only goes back to the first one.
  assert.deepEqual(upgrade({ look: "ps5", galleryLayout: "logos", mosaicStyle: "edge", cinemaStyle: "noir" }), { ...DEFAULTS, cinemaStyle: "noir" });
});

test("Spotlight becomes a style of Cinema that looks the same", () => {
  const moved = { ...DEFAULTS, look: "cinema", cinemaBar: "simple", cinemaPalette: "rose" };
  assert.deepEqual(upgrade({ look: "gallery", galleryPalette: "rose", cinemaPalette: "ice", cinemaBar: "text", cinemaBottom: "progress" }), { ...moved, cinemaStyle: "shelf", cinemaBackground: "blurred", cinemaAngled: true });
  assert.deepEqual(upgrade({ look: "gallery", galleryPalette: "rose", galleryLayout: "shelf", galleryBackground: "sharp", galleryAngled: false }), { ...moved, cinemaStyle: "shelf", cinemaBackground: "sharp", cinemaAngled: false });
  // The banner's art was always sharp.
  assert.deepEqual(upgrade({ look: "gallery", galleryPalette: "rose", galleryLayout: "banner", galleryBackground: "blurred", galleryAngled: true }), { ...moved, cinemaStyle: "banner", cinemaBackground: "sharp", cinemaAngled: true });
  // Not on Home, so what is there does not change.
  assert.deepEqual(upgrade({ look: "cinema", cinemaStyle: "noir", galleryLayout: "banner", galleryPalette: "rose", galleryAngled: true }), { ...DEFAULTS, look: "cinema", cinemaStyle: "noir" });
});

test("Frame and Chapter become the List look, and keep their colour, bar and bottom", () => {
  assert.deepEqual(upgrade({ look: "frame", framePalette: "rose", frameBorder: "color" }), { ...DEFAULTS, look: "list", listPalette: "rose", frameBorder: "color" });
  assert.deepEqual(upgrade({ look: "cinema", cinemaStyle: "chapter", cinemaPalette: "ice", cinemaBar: "none", cinemaBottom: "progress", framePalette: "rose" }), { ...DEFAULTS, look: "list", listStyle: "chapter", listPalette: "ice", listBar: "none", listBottom: "progress", cinemaPalette: "ice", cinemaBar: "none", cinemaBottom: "progress" });
  const plain = upgrade({ look: "cinema", cinemaStyle: "chapter" });
  assert.deepEqual([plain.listPalette, plain.listBar], ["amber", "xbox"]);
  assert.deepEqual(upgrade({ look: "ps5", cinemaStyle: "chapter" }), DEFAULTS);
});

test("upgrading twice changes nothing more", () => {
  for (const saved of [{ look: "gallery" }, { look: "frame", framePalette: "rose" }, { look: "cinema", cinemaStyle: "chapter" }]) assert.deepEqual(upgrade(upgrade(saved)), upgrade(saved));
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

test("restoring a look resets its colour and options, and nothing else", () => {
  const looks = Object.keys(LOOK_SETTINGS) as Settings["look"][];
  for (const look of looks) assert.ok(LOOK_SETTINGS[look].includes(paletteKey({ ...DEFAULTS, look })));
  // A new option of a look must be added to its list.
  for (const look of looks) for (const key of Object.keys(DEFAULTS)) if (key.startsWith(look)) assert.ok(LOOK_SETTINGS[look].includes(key as keyof Settings), key);
  const changed = upgrade({ look: "xbox", xboxPalette: "rose", xboxBottom: "none", cinemaPalette: "rose", thinBars: true });
  assert.deepEqual({ ...changed, ...lookDefaults("xbox") }, { ...DEFAULTS, look: "xbox", cinemaPalette: "rose", thinBars: true });
});

test("restoring everything keeps only the choice about test versions", () => {
  const changed = upgrade({ look: "list", librarySort: "name", palette: "rose", testVersions: true });
  assert.deepEqual(JSON.parse(JSON.stringify({ ...changed, ...allDefaults() })), { ...DEFAULTS, testVersions: true });
});

test("the library goes with the look until a style is chosen", () => {
  assert.equal(libraryStyleOf(upgrade({ look: "mosaic" })), "tiles");
  assert.equal(libraryStyleOf(upgrade({ look: "ps5" })), "wall");
  assert.equal(libraryStyleOf(upgrade({ look: "mosaic", libraryStyle: "wall" })), "wall");
  assert.equal(libraryStyleOf(upgrade({ look: "ps5", libraryStyle: "tiles" })), "tiles");
});

test("the Grid style and the Soft finish are extra: nothing changes until they are chosen", () => {
  const { mosaicStyle, mosaicFinish } = upgrade({ look: "mosaic" });
  assert.deepEqual([mosaicStyle, mosaicFinish], ["mosaic", "paper"]);
  assert.equal(upgrade({ look: "mosaic", mosaicStyle: "five" }).mosaicStyle, "five");
});

test("the game page animation is on where Home shows the game's logo, until it is chosen", () => {
  for (const saved of [{}, { look: "list" }, { look: "curtain" }, { look: "cinema", cinemaStyle: "deck" }, { look: "cinema", cinemaStyle: "logos" }]) assert.equal(pageMotionOf(upgrade(saved)), true);
  for (const saved of [{ look: "xbox" }, { look: "cinema" }, { look: "cinema", cinemaStyle: "shelf" }, { look: "cinema", cinemaStyle: "banner" }]) assert.equal(pageMotionOf(upgrade(saved)), false);
  assert.equal(pageMotionOf(upgrade({ look: "xbox", pageMotion: true })), true);
  assert.equal(pageMotionOf(upgrade({ pageMotion: false })), false);
  assert.equal(pageMotionOf({ ...upgrade({ pageMotion: false }), ...allDefaults() } as Settings), true);
});
