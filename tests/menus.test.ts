import assert from "node:assert/strict";
import test from "node:test";
import { PALETTES } from "../src/home/palettes.ts";
import { type MenuClasses, optionsCSS, promptsCSS, settingsCSS, sidesCSS } from "../src/menus/css.ts";

const any = (skip?: string) => new Proxy({}, { get: (_, name) => (name === skip ? undefined : `c-${String(name)}`) }) as Record<string, string>;
const classes = (skip?: string): MenuClasses => ({ footer: any(skip), context: any(skip), steam: any(skip), running: any(skip), quick: any(skip), dialog: any(skip), paged: any(skip) });

test("every colour set makes complete menu styles", () => {
  for (const palette of PALETTES) for (const css of [promptsCSS(classes(), palette), optionsCSS(classes(), palette), settingsCSS(classes(), palette), sidesCSS(classes(), palette, true)]) {
    assert.ok(css.length > 300);
    assert.doesNotMatch(css, /undefined|NaN/);
    assert.equal(css.split("{").length, css.split("}").length);
  }
});

test("a menu is left alone if Steam renamed a part it depends on, and the others are not", () => {
  const [palette] = PALETTES;
  assert.equal(promptsCSS(classes("Spacer"), palette), "");
  assert.equal(optionsCSS(classes("contextMenuItem"), palette), "");
  assert.equal(settingsCSS(classes("PagedSettingsDialog_PageListItem"), palette), "");
  assert.doesNotMatch(sidesCSS(classes("Menu"), palette, true), /undefined|NavigationColumn/);
  assert.match(sidesCSS(classes("Menu"), palette, true), /QuickAccess-Menu/);
  assert.doesNotMatch(sidesCSS(classes("Tab"), palette, true), /undefined|QuickAccess-Menu/);
  assert.equal(sidesCSS({ ...classes(), steam: undefined, quick: undefined }, palette, true), "");
});

test("a small part that is missing does not stop the rest", () => {
  const css = sidesCSS(classes("ActiveDot"), PALETTES[0], true);
  assert.match(css, /c-Menu/);
  assert.doesNotMatch(css, /undefined/);
});

test("only a window with nothing else in it loses its background", () => {
  assert.match(sidesCSS(classes(), PALETTES[0], true), /html, body/);
  assert.doesNotMatch(sidesCSS(classes(), PALETTES[0], false), /html, body/);
});
