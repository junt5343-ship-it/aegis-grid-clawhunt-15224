import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
fs.mkdirSync("evidence", { recursive: true });
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aegis-starter-check-"));
fs.mkdirSync(path.join(dir, "lib"));
fs.mkdirSync(path.join(dir, "tests"));
await build({
  entryPoints: ["starter/src/core.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: path.join(dir, "lib/core.mjs"),
});
fs.copyFileSync("tests/core.test.mjs", path.join(dir, "tests/core.test.mjs"));
const r = spawnSync(process.execPath, ["--test", "tests/core.test.mjs"], {
  cwd: dir,
  encoding: "utf8",
});
fs.writeFileSync(
  "evidence/starter-rejection-raw.txt",
  `$ node --test tests/core.test.mjs\nCandidate: compiled starter/src/core.ts\n${r.stdout}${r.stderr}\nEXIT ${r.status}\n`,
);
assert.notEqual(
  r.status,
  0,
  "Empty starter must not pass the reference behavior tests",
);
const result = {
  candidate: "starter/src/core.ts",
  same_test_suite: "tests/core.test.mjs",
  expected_outcome: "fail",
  actual_exit: r.status,
  rejected: true,
};
fs.writeFileSync(
  "evidence/starter-rejection.json",
  JSON.stringify(result, null, 2),
);
console.log(JSON.stringify(result, null, 2));
if (
  path.resolve(dir).startsWith(path.resolve(os.tmpdir()) + path.sep) &&
  path.basename(dir).startsWith("aegis-starter-check-")
)
  fs.rmSync(dir, { recursive: true });
