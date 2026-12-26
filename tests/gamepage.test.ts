import assert from "node:assert/strict";
import test from "node:test";
import { footerCSS, gamePageCSS, type SteamClasses } from "../src/gamepage/css.ts";
import { PALETTES } from "../src/home/palettes.ts";

const any = (skip?: string) => new Proxy({}, { get: (_, name) => (name === skip ? undefined : `c-${String(name)}`) }) as Record<string, string>;
const classes = (skip?: string): SteamClasses => ({ page: any(skip), header: any(skip), play: any(skip), basic: any(skip), action: any(skip) });
const LOOKS = ["ps5", "xbox", "cinema", "dock", "mosaic", "gallery", "curtain", "frame"] as const;

test("every colour set makes complete styles", () => {
  for (const palette of PALETTES) for (const look of LOOKS) {
    const css = gamePageCSS(classes(), palette, look);
    assert.ok(css.length > 1000);
    assert.doesNotMatch(css, /undefined/);
    assert.equal(css.split("{").length, css.split("}").length);
  }
});
test("Steam's page is left alone if any part was renamed", () => {
  for (const name of ["InnerContainer", "TitleLogo", "PlaySection", "CloudStatusRow", "Green", "MenuButton"]) {
    for (const look of LOOKS) assert.equal(gamePageCSS(classes(name), PALETTES[0], look), "");
  }
  assert.equal(footerCSS(classes("PlaySection")), "");
  assert.doesNotMatch(footerCSS(classes()), /undefined/);
});
