import assert from "node:assert/strict";
import test from "node:test";
import { deep, fill, gradientVars, movingRing } from "../src/home/gradient.ts";
import { PALETTES, PLAIN_COLOURS } from "../src/home/palettes.ts";

const light = (rgb: string) => rgb.split(",").map((v) => +v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

test("text is readable all along a gradient, on light themes too", () => {
  const gradients = PALETTES.filter((p) => p.stops);
  assert.ok(gradients.length);
  for (const p of gradients) for (const stop of p.stops!) {
    assert.ok(contrast(p.onAccent, stop) >= 7, `${p.id} button at ${stop}: ${contrast(p.onAccent, stop)}`);
    assert.ok(contrast(stop, p.shade) >= 4.5, `${p.id} ring at ${stop}`);
    assert.ok(contrast("255, 255, 255", deep(stop)) >= 4.5, `${p.id} button on light at ${stop}`);
    assert.ok(contrast(deep(stop), PLAIN_COLOURS.light.back) >= 3, `${p.id} ring on light at ${stop}`);
  }
});

test("a plain colour stays as it was", () => {
  const plain = PALETTES[0];
  assert.equal(fill(plain), `rgb(${plain.accent})`);
  assert.deepEqual(gradientVars(plain), {});
});

test("the moving ring has the shape of the still one, in each style", () => {
  const css = `.sh-tile::before { inset: 1px; }\n.sh-tile[data-focus=true]::before { opacity: 1; }\n.sh-art { inset: 0; }\n[data-style=noir] .sh-tile::before { inset: 2px; }`;
  assert.equal(movingRing(css), `.sh-tile > .sh-ring { inset: 1px; }\n[data-style=noir] .sh-tile > .sh-ring { inset: 2px; }`);
});

test("each group of colours fills its rows of four in the settings", () => {
  const gradients = PALETTES.filter((p) => p.stops).length;
  assert.equal(gradients % 4, 0);
  assert.equal((PALETTES.length - gradients) % 4, 0);
  assert.equal(new Set(PALETTES.map((p) => p.id)).size, PALETTES.length);
});
