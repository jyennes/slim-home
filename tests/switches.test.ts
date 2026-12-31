import assert from "node:assert/strict";
import { test } from "node:test";
import { switchesOf } from "../src/home/switches.ts";
import { DEFAULTS, getSettings, LOOK_SETTINGS, type Settings, updateSettings } from "../src/settings.ts";

const looks = Object.keys(LOOK_SETTINGS) as Settings["look"][];
const names = (patch: Partial<Settings>) => switchesOf({ ...DEFAULTS, ...patch }).map(({ label }) => label);

test("each look has buttons only for what it can change", () => {
  const counts = Object.fromEntries(looks.map((look) => [look, names({ look }).length]));
  assert.deepEqual(counts, { ps5: 0, xbox: 0, cinema: 2, dock: 3, mosaic: 3, curtain: 1, list: 2 });
});

test("one setting hides them in every look", () => {
  for (const look of looks) assert.deepEqual(names({ look, lookButtons: false }), []);
});

test("a button says what it is on", () => assert.deepEqual(names({ look: "dock", dockTheme: "oled", dockBackground: "plain" }), ["Theme: OLED black", "Style: Switch", "Background: Plain"]));

test("a bar of words has short names, with the choice apart", () => {
  const [, background] = switchesOf({ ...DEFAULTS, look: "cinema", cinemaBackground: "blurred" });
  assert.deepEqual([background.name, background.value, background.label], ["Background", "Blurred art", "Background: Blurred art"]);
});

test("the background button is only there where it does something", () => {
  assert.deepEqual(names({ look: "cinema", cinemaStyle: "noir" }), ["Style: Noir"]);
  assert.deepEqual(names({ look: "cinema", cinemaStyle: "deck" }), ["Style: Deck", "Background: Sharp art"]);
  assert.deepEqual(names({ look: "list", listStyle: "frame" }), ["Style: Frame", "Border: From art"]);
  assert.deepEqual(names({ look: "list", listStyle: "chapter" }), ["Style: Chapter", "Background: Sharp art"]);
});

test("presses go through every choice and round again, even before Home is drawn", () => {
  updateSettings({ ...DEFAULTS, look: "dock", dockTheme: "light" });
  const [theme] = switchesOf(getSettings());
  const seen = [1, 2, 3].map(() => (theme.open(), getSettings().dockTheme));
  assert.deepEqual(seen, ["dark", "oled", "light"]);
  assert.equal(getSettings().dockBackground, DEFAULTS.dockBackground);
});

test("a saved choice that no longer exists still works", () => {
  updateSettings({ ...DEFAULTS, look: "list", frameBorder: "gone" as Settings["frameBorder"] });
  const [, border] = switchesOf(getSettings());
  assert.equal(border.label, "Border: From art");
  border.open();
  assert.equal(getSettings().frameBorder, "art");
});
