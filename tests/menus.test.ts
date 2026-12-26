import assert from "node:assert/strict";
import test from "node:test";
import { PALETTES } from "../src/home/palettes.ts";
import { type MenuClasses, optionsCSS, promptsCSS, settingsCSS, sidesCSS, tint } from "../src/menus/css.ts";

const any = (skip?: string) => new Proxy({}, { get: (_, name) => (name === skip ? undefined : `c-${String(name)}`) }) as Record<string, string>;
const classes = (skip?: string): MenuClasses => ({ context: any(skip), steam: any(skip), running: any(skip), quick: any(skip), dialog: any(skip), slider: any(skip), paged: any(skip) });

test("every colour set makes complete menu styles", () => {
  for (const palette of PALETTES) for (const css of [promptsCSS(palette), optionsCSS(classes(), palette), settingsCSS(classes(), palette), sidesCSS(classes(), palette, true)]) {
    assert.ok(css.length > 300);
    assert.doesNotMatch(css, /undefined|NaN/);
    assert.equal(css.split("{").length, css.split("}").length);
  }
});

test("the side menus are found without any of Steam's class names", () => {
  const css = sidesCSS({} as MenuClasses, PALETTES[0], true);
  assert.match(css, /#MainNavMenuContainer :is\(\[role="menu"\]\) \{/);
  assert.match(css, /\[id\^="quickaccess_tab_"\]/);
  assert.doesNotMatch(css, /undefined/);
});

test("the options menu and settings list are left alone if Steam renamed a part they depend on", () => {
  const [palette] = PALETTES;
  assert.equal(optionsCSS(classes("contextMenuItem"), palette), "");
  assert.equal(settingsCSS(classes("PagedSettingsDialog_PageListItem"), palette), "");
  assert.doesNotMatch(optionsCSS(classes("Destructive"), palette) + settingsCSS(classes("Separator"), palette), /undefined/);
});

test("switches are never pale, as their knobs are white", () => {
  for (const palette of PALETTES) {
    const colour = tint(palette);
    if (colour) assert.ok(Math.min(...colour.split(",").map(Number)) < 170, palette.id);
    assert.doesNotMatch(sidesCSS(classes(), palette, true), /ToggleSwitch/);
  }
});

test("only a window with nothing else in it loses its background", () => {
  assert.match(sidesCSS(classes(), PALETTES[0], true), /html, body/);
  assert.doesNotMatch(sidesCSS(classes(), PALETTES[0], false), /html, body/);
});
