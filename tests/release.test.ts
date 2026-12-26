import assert from "node:assert/strict";
import test from "node:test";
import { isNewer, newestUpdate, REPO, updateFrom } from "../src/update/release.ts";
import { DOCK_PLAIN, PALETTES, paletteOf, PLAIN_COLOURS } from "../src/home/palettes.ts";

const release = (version = "1.10.0", asset = {}, extra = {}) => ({
  tag_name: `v${version}`,
  assets: [{ name: `SlimHome-v${version}.zip`, digest: `sha256:${"b".repeat(64)}`, browser_download_url: `https://github.com/${REPO}/releases/download/v${version}/SlimHome-v${version}.zip`, ...asset }],
  ...extra,
});
test("versions compare as numbers", () => {
  assert.ok(isNewer("1.10.0", "1.9.9"));
  assert.ok(isNewer("v2.0.0", "1.99.99"));
  assert.ok(!isNewer("1.2.3", "1.2.3"));
  assert.ok(!isNewer("1.2.3", "1.3.0"));
  assert.ok(!isNewer("latest", "0.1.0"));
});
test("test versions come in order, before the finished version", () => {
  assert.ok(isNewer("1.2.0-beta.1", "1.1.0"));
  assert.ok(isNewer("1.2.0-beta.10", "1.2.0-beta.9"));
  assert.ok(isNewer("1.2.0", "1.2.0-beta.9"));
  assert.ok(!isNewer("1.2.0-beta.9", "1.2.0"));
  assert.ok(!isNewer("1.1.9", "1.2.0-beta.1"));
});
test("test versions are only offered to those who ask", () => {
  const beta = release("1.2.0-beta.2", {}, { prerelease: true });
  assert.equal(updateFrom(beta, "1.1.0"), undefined);
  assert.equal(updateFrom(release("1.2.0-beta.2"), "1.1.0"), undefined); // even if not marked as a pre-release
  assert.equal(updateFrom(release("1.2.0"), "1.2.0-beta.2")?.version, "1.2.0");
  assert.equal(newestUpdate([release("1.1.0"), beta, release("1.2.0-beta.1")], "1.1.0")?.version, "1.2.0-beta.2");
  assert.equal(newestUpdate([beta, release("1.2.0")], "1.2.0-beta.1")?.version, "1.2.0");
  assert.equal(newestUpdate([beta], "1.2.0-beta.2"), undefined);
  assert.equal(newestUpdate([{ ...beta, draft: true }, release("1.3.0", { digest: null })], "1.1.0"), undefined);
  assert.equal(newestUpdate({ message: "Not Found" }, "1.1.0"), undefined);
});
test("a newer release is offered with its checksum", () => {
  const update = updateFrom(release(), "1.9.0");
  assert.equal(update?.version, "1.10.0");
  assert.equal(update?.sha256.length, 64);
});
test("unsafe or unfinished releases are refused", () => {
  assert.equal(updateFrom(release("1.0.0", { digest: null }), "0.1.0"), undefined);
  assert.equal(updateFrom(release("1.0.0", { browser_download_url: "https://example.com/x.zip" }), "0.1.0"), undefined);
  assert.equal(updateFrom(release("1.0.0", { name: "other.zip" }), "0.1.0"), undefined);
  assert.equal(updateFrom(release("1.0.0", {}, { prerelease: true }), "0.1.0"), undefined);
  assert.equal(updateFrom({ message: "Not Found" }, "0.1.0"), undefined);
});
test("every colour set is readable", () => {
  const light = (rgb: string) => rgb.split(",").map((v) => +v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const p of PALETTES) {
    assert.ok(contrast(p.panelText, p.panel) >= 7, `${p.id} card text`);
    assert.ok(contrast(p.panelDim, p.panel) >= 4.5, `${p.id} card detail`);
    assert.ok(contrast(p.onAccent, p.accent) >= 7, `${p.id} button`);
    assert.ok(contrast(p.accent, p.shade) >= 4.5, `${p.id} focus ring`);
    assert.ok(contrast(p.accent, PLAIN_COLOURS.dark.back) >= 3, `${p.id} focus ring on plain dark`);
    assert.ok(contrast(p.glow, PLAIN_COLOURS.light.back) >= 4.5, `${p.id} focus ring on plain light`);
    assert.ok(contrast("255, 255, 255", p.glow) >= 4.5, `${p.id} focused icon on plain light`);
  }
  // The Dock look's themes, plain and where the colour set is strongest.
  const mix = (over: string, under: string, a: number) => { const [x, y] = [over, under].map((c) => c.split(",").map(Number)); return x.map((v, i) => v * a + y[i] * (1 - a)).join(","); };
  for (const p of PALETTES) for (const theme of ["light", "dark"] as const) for (const strength of [0, DOCK_PLAIN[theme].wash]) for (const base of [DOCK_PLAIN[theme].top, DOCK_PLAIN[theme].bottom]) {
    const back = mix(theme === "light" ? p.accent : p.glow, base, strength);
    assert.ok(contrast(PLAIN_COLOURS[theme].text, back) >= 7, `${p.id} text on dock ${theme}`);
    assert.ok(contrast(PLAIN_COLOURS[theme].dim, back) >= 4.5, `${p.id} dim text on dock ${theme}: ${contrast(PLAIN_COLOURS[theme].dim, back)}`);
    assert.ok(contrast(theme === "light" ? p.glow : p.accent, back) >= 3, `${p.id} frame on dock ${theme}`);
  }
  for (const { back, text, dim } of Object.values(PLAIN_COLOURS)) {
    assert.ok(contrast(text, back) >= 7);
    assert.ok(contrast(dim, back) >= 4.5);
  }
  assert.equal(paletteOf("gone").id, "midnight");
});
