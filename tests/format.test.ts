import assert from "node:assert/strict";
import test from "node:test";
import { titleSize } from "../src/home/format.ts";

test("titles shrink for long names and long words", () => {
  assert.equal(titleSize("Ember Hollow", 490), 76);
  assert.ok(titleSize("Counter-Strikers", 490) * 16 * 0.74 <= 490);
  assert.ok(titleSize("A Very Long Game Title: The Definitive Anniversary Collection", 490) <= 44);
  assert.equal(titleSize("x".repeat(80), 490), 30);
});
