import assert from "node:assert/strict";
import test from "node:test";
import { footerCSS, gamePageCSS, missingNames, type SteamClasses } from "../src/gamepage/css.ts";
import { PALETTES } from "../src/home/palettes.ts";

const any = (skip?: string) => new Proxy({}, { get: (_, name) => (name === skip ? undefined : `c-${String(name)}`) }) as Record<string, string>;
const classes = (skip?: string): SteamClasses => ({ page: any(skip), header: any(skip), play: any(skip), basic: any(skip), action: any(skip) });
const WORDS = { controller: "Controller", manage: 'Say "hi" \\' };
const LOOKS = ["ps5", "xbox", "cinema", "dock", "mosaic", "curtain", "list"] as const;

test("every colour set makes complete styles", () => {
  for (const palette of PALETTES) for (const look of LOOKS) for (const menu of [undefined, WORDS]) {
    const css = gamePageCSS(classes(), palette, look, menu);
    assert.ok(css.length > 1000);
    assert.doesNotMatch(css, /undefined/);
    assert.equal(css.split("{").length, css.split("}").length);
  }
});
test("Steam's page is left alone if any part was renamed", () => {
  for (const name of ["InnerContainer", "TitleLogo", "PlaySection", "CloudStatusRow", "Green", "MenuButton"]) {
    for (const look of LOOKS) assert.equal(gamePageCSS(classes(name), PALETTES[0], look), "");
    assert.equal(gamePageCSS(classes(name), PALETTES[0], "ps5", WORDS), "");
  }
  // Names that only the game menu needs do not take the play bar away.
  for (const name of ["ActionRow", "GameStatsSection"]) {
    assert.equal(gamePageCSS(classes(name), PALETTES[0], "ps5", WORDS), "");
    assert.notEqual(gamePageCSS(classes(name), PALETTES[0], "ps5"), "");
  }
  assert.equal(footerCSS(classes("PlaySection")), "");
  assert.doesNotMatch(footerCSS(classes()), /undefined/);
});
test("the game menu stacks every row, as Steam moves the controller the way they are drawn", () => {
  const css = gamePageCSS(classes(), PALETTES[0], "ps5", WORDS);
  assert.match(css, /ActionRow, [^{]*AppButtons, [^{]*ActionButtonAndStatusPanel \{[^}]*flex-direction: column/);
  assert.ok(css.includes(`content: ${JSON.stringify(WORDS.manage)}`));
  // A browser drops a whole rule with a pseudo-element inside :is().
  assert.doesNotMatch(css, /:is\([^)]*::(before|after)/);
});
test("the settings can tell which names are missing, for the style in use", () => {
  assert.deepEqual(missingNames(classes(), true), []);
  assert.deepEqual(missingNames(classes("TitleLogo"), false), ["TitleLogo"]);
  assert.deepEqual(missingNames(classes("ActionRow"), false), []);
  assert.deepEqual(missingNames(classes("ActionRow"), true), ["ActionRow"]);
});
