// Makes out/SlimHome-v<version>.zip, which Decky can install from a file.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const out = join(root, "out");
const zip = `SlimHome-v${version}.zip`;
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "SlimHome", "dist"), { recursive: true });
for (const file of ["dist/index.js", "plugin.json", "package.json", "README.md", "LICENSE"]) cpSync(join(root, file), join(out, "SlimHome", file));
execFileSync("zip", ["-qrX", zip, "SlimHome"], { cwd: out });
rmSync(join(out, "SlimHome"), { recursive: true });
console.log(`out/${zip}`);
