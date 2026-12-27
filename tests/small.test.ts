import assert from "node:assert/strict";
import { test } from "node:test";
import { askSmall, keptSmall, restSmall, type SmallJob } from "../src/home/small.ts";
import type { Artwork } from "../src/steam/artwork.ts";

// Just enough of a page. Images whose link has "bad" in it do not load.
let loading = 0, most = 0;
const asked: string[] = [];
(globalThis as any).Image = class {
  src = "";
  naturalWidth = 1920;
  naturalHeight = 620;
  async decode() {
    asked.push(this.src);
    most = Math.max(most, ++loading);
    await new Promise((done) => setTimeout(done, 5));
    loading--;
    if (this.src.includes("bad")) throw new Error("no image");
  }
};
const brush = { drawImage() {}, fillRect() {}, createRadialGradient: () => ({ addColorStop() {} }) };
const page = { createElement: () => ({ width: 0, height: 0, getContext: () => brush }) } as unknown as Document;
const artOf = (name: string, more: Partial<Artwork> = {}): Artwork => ({ cover: [], chosen: [], banners: [`${name}-banner`], wide: [`${name}-banner`, `${name}-hero`], hero: [`${name}-hero`, `${name}-banner`], logo: [`${name}-logo`], ...more });
const drawn: string[] = [];
const ask = (name: string, more: Partial<Artwork> = {}, job: Partial<SmallJob> = {}) => {
  const art = artOf(name, more);
  return { art, cancel: askSmall({ art, size: 144, page, near: () => false, done: () => void drawn.push(name), ...job }) };
};
const settle = (ms = 400) => new Promise((done) => setTimeout(done, ms));

test("draws one at a time, those on the page being looked at first, and none that are cancelled", async () => {
  const a = ask("a");
  ask("b").cancel();
  ask("c", {}, { near: () => true });
  await settle();
  assert.deepEqual(drawn.splice(0), ["c", "a"]);
  assert.equal(most, 1);
  assert.ok(!asked.some((url) => url.startsWith("b-")));
  // The same art, looked up again, as when Home is opened again.
  assert.equal(keptSmall(artOf("a"))?.width, 144);
  assert.equal(keptSmall({ ...a.art, chosen: ["new"] }), undefined);
});

test("a game without a logo or without wide art keeps its cover, and the next one is still drawn", async () => {
  asked.length = 0;
  ask("d", { logo: ["d-bad"] });
  ask("e", { hero: ["e-bad", "e-banner"] });
  ask("f");
  await settle();
  assert.deepEqual(drawn.splice(0), ["f"]);
  assert.ok(!asked.includes("d-hero") && !asked.includes("e-banner"));
});

test("waits while a page turns", async () => {
  restSmall(200);
  ask("g");
  await settle(120);
  assert.deepEqual(drawn, []);
  await settle();
  assert.deepEqual(drawn.splice(0), ["g"]);
});
