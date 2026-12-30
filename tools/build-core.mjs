import { build } from "esbuild";
await build({
  entryPoints: ["src/core.ts", "src/agent.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  outdir: "lib",
  outExtension: { ".js": ".mjs" },
});
console.log("CORE + AGENT MODULES COMPILED");
