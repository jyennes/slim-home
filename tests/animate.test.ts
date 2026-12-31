import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

test("nothing relies on a bare layout read, which the plugin's build drops", () => {
  const src = new URL("../src/", import.meta.url);
  const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((name) => /\.tsx?$/.test(name));
  assert.ok(files.length > 20);
  for (const name of files) assert.doesNotMatch(readFileSync(new URL(name, src), "utf8"), /^\s*(void )?[\w.!?]+\.(offset|client|scroll)(Width|Height|Top|Left);/m, name);
});
