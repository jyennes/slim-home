import assert from "node:assert/strict";
import { test } from "node:test";
import { switchesOf } from "../src/home/switches.ts";
import { DEFAULTS, getSettings, LOOK_SETTINGS, type Settings, updateSettings } from "../src/settings.ts";

const looks = Object.keys(LOOK_SETTINGS) as Settings["look"][];
const names = (patch: Partial<Settings>) => switchesOf({ ...DEFAULTS, ...patch }).map(({ label }) => label);

test("each look has buttons only for what it can change", () => {
  const counts = Object.fromEntries(looks.map((look) => [look, names({ look }).length]));
  assert.deepEqual(counts, { ps5: 0, xbox: 0, cinema: 1, dock: 2, mosaic: 3, gallery: 2, curtain: 1, frame: 1 });
});

test("one setting hides them in every look", () => {
  for (const look of looks) assert.deepEqual(names({ look, lookButtons: false }), []);
});

test("a button says what it is on", () => assert.deepEqual(names({ look: "dock", dockTheme: "oled", dockBackground: "plain" }), ["Theme: OLED black", "Background: Plain"]));

test("the background button is only there where it does something", () => assert.equal(names({ look: "gallery", galleryLayout: "banner" }).length, 1));
test("Tiile U's Edge style has no background button", () => assert.deepEqual(names({ look: "mosaic", mosaicStyle: "edge" }), ["Theme: Light", "Style: Edge"]));

test("presses go through every choice and round again, even before Home is drawn", () => {
  updateSettings({ ...DEFAULTS, look: "dock", dockTheme: "light" });
  const [theme] = switchesOf(getSettings());
  const seen = [1, 2, 3].map(() => (theme.open(), getSettings().dockTheme));
  assert.deepEqual(seen, ["dark", "oled", "light"]);
  assert.equal(getSettings().dockBackground, DEFAULTS.dockBackground);
});

test("a saved choice that no longer exists still works", () => {
  updateSettings({ ...DEFAULTS, look: "frame", frameBorder: "gone" as Settings["frameBorder"] });
  const [border] = switchesOf(getSettings());
  assert.equal(border.label, "Border: From art");
  border.open();
  assert.equal(getSettings().frameBorder, "art");
});
