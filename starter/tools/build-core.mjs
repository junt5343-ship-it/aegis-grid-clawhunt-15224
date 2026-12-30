import { build } from "esbuild";
await build({
  entryPoints: ["src/core.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: "lib/core.mjs",
});
console.log("CORE MODULE COMPILED");
