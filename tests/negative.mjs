import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { build } from "esbuild";
const source = fs.readFileSync("src/core.ts", "utf8"),
  results = [];
for (const [name, from, to] of [
  ["free-build", /this\.money\s*-=\s*t\.spent/, "this.money -= 0"],
  ["no-damage", /e\.hp\s*-=\s*def\.damage/, "e.hp -= 0 * def.damage"],
  [
    "block-all-paths",
    /if\s*\(\s*!findPath\(START,\s*GOAL,\s*b\)\s*\|\|/,
    "if(false||",
  ],
]) {
  assert.ok(from.test(source));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aegis-negative-"));
  fs.mkdirSync(path.join(dir, "src"));
  fs.mkdirSync(path.join(dir, "lib"));
  fs.mkdirSync(path.join(dir, "tests"));
  fs.writeFileSync(path.join(dir, "package.json"), '{"type":"module"}');
  fs.writeFileSync(path.join(dir, "src/core.ts"), source.replace(from, to));
  fs.copyFileSync("src/levels.json", path.join(dir, "src/levels.json"));
  fs.copyFileSync("tests/core.test.mjs", path.join(dir, "tests/core.test.mjs"));
  await build({
    entryPoints: [path.join(dir, "src/core.ts")],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile: path.join(dir, "lib/core.mjs"),
  });
  const run = spawnSync(process.execPath, ["--test", "tests/core.test.mjs"], {
    cwd: dir,
    encoding: "utf8",
  });
  assert.notEqual(run.status, 0, `${name} incorrectly passed`);
  results.push({ mutant: name, rejected: true, exit: run.status });
  if (
    path.resolve(dir).startsWith(path.resolve(os.tmpdir()) + path.sep) &&
    path.basename(dir).startsWith("aegis-negative-")
  )
    fs.rmSync(dir, { recursive: true });
}
fs.writeFileSync(
  "evidence/negative-controls.json",
  JSON.stringify(results, null, 2),
);
console.log(JSON.stringify(results, null, 2));
