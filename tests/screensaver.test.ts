import assert from "node:assert/strict";
import test from "node:test";
import { shuffled } from "../src/screensaver/order.ts";
import { portalFrom } from "../src/steam/portal.ts";

test("the screensaver shows each of the games played last once", () => {
  const games = Array.from({ length: 100 }, (_, i) => ({ appid: i, lastPlayed: i })) as any[];
  const list = shuffled(games);
  assert.equal(list.length, 60);
  assert.equal(new Set(list).size, 60);
  assert.ok(list.every((game) => game.appid >= 40));
  assert.equal(games[0].appid, 0);
  assert.deepEqual(shuffled([]), []);
});

const here = {}, there = {};
const element = (fiber: any) => ({ ownerDocument: here, __reactFiber$abc: fiber }) as any;
const portal = (ownerDocument: object) => ({ tag: 4, stateNode: { containerInfo: { ownerDocument } } });

test("what is drawn in another window is found among the children, however deep", () => {
  const wanted = portal(there);
  assert.equal(portalFrom(element({ child: { sibling: { child: { sibling: wanted } } } })), wanted.stateNode.containerInfo);
  assert.equal(portalFrom(element({ alternate: { child: wanted } })), wanted.stateNode.containerInfo);
});
test("menus in the same window, siblings of the element, and pages without React are not mistaken for it", () => {
  assert.equal(portalFrom(element({ child: portal(here), sibling: portal(there) })), undefined);
  assert.equal(portalFrom({ ownerDocument: here } as any), undefined);
  const loop: any = {};
  loop.sibling = loop.child = loop;
  assert.equal(portalFrom(element({ child: loop })), undefined);
});
