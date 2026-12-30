import assert from "node:assert/strict";
import { test } from "node:test";
import { paletteKey } from "../src/home/palettes.ts";
import { DEFAULTS } from "../src/settings.ts";
import { readNetwork } from "../src/steam/network.ts";

const from = (store: unknown) => ((globalThis as any).SystemNetworkStore = store, readNetwork());
const wifi = (estrength: number, estate = 5) => ({ hasNetworkConnection: true, wirelessNetworkDevice: { estate, wireless: { aps: [{ is_active: false, estrength: 4 }, { is_active: true, estrength }] } } });

test("Wi-Fi bars are those of the network in use", () => assert.deepEqual([0, 1, 2, 3, 4].map((n) => from(wifi(n))), [1, 1, 2, 3, 3]));

test("a cable, and nothing at all", () => {
  assert.equal(from({ hasNetworkConnection: true, wirelessNetworkDevice: null }), "wired");
  assert.equal(from({ ...wifi(4, 2) }), "wired"); // Wi-Fi is there, but not what is in use
  assert.equal(from({ hasNetworkConnection: false, wirelessNetworkDevice: null }), "off");
});

test("nothing is said when Steam does not say", () => {
  for (const store of [undefined, {}, { isAwaitingInitialNetworkState: true, hasNetworkConnection: false }, { get wirelessNetworkDevice() { throw new Error("changed"); } }]) assert.equal(from(store), undefined);
});

test("the Switch 2 style has a colour of its own, and the other keeps the one it had", () => {
  assert.equal(paletteKey({ ...DEFAULTS, look: "dock" }), "dockPalette");
  assert.equal(paletteKey({ ...DEFAULTS, look: "dock", dockStyle: "switch2" }), "dockTwoPalette");
  assert.equal(paletteKey({ ...DEFAULTS, look: "xbox", dockStyle: "switch2" }), "xboxPalette");
});
