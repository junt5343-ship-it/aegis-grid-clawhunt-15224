import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { serve } from "../tools/server.mjs";
fs.mkdirSync("evidence", { recursive: true });
const server = await serve(0),
  url = `http://127.0.0.1:${server.address().port}`;
const channel =
  process.env.PLAYWRIGHT_CHANNEL ||
  (fs.existsSync("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe")
    ? "msedge"
    : undefined);
const browser = await chromium.launch({
  channel,
  headless: true,
  args: [
    "--enable-webgl",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const page = await browser.newPage({
      viewport: { width: 1440, height: 1080 },
    }),
    errors = [],
    remote = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  page.on("request", (r) => {
    if (!r.url().startsWith(url) && !r.url().startsWith("data:"))
      remote.push(r.url());
  });
  await page.goto(url);
  await page.waitForFunction(() => window.aegis?.renderer().triangles > 0);
  const softwareRenderer = await page.evaluate(() => {
    const gl = document.querySelector("canvas").getContext("webgl2");
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return ext
      ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
  });
  assert.match(softwareRenderer, /SwiftShader|llvmpipe|Software/i);
  assert.equal(await page.title(), "AEGIS GRID · 立体哨塔");
  await page.screenshot({ path: "evidence/desktop.png", fullPage: true });
  const before = await page.evaluate(() => aegis.snapshot());
  await page.locator("#deploy").click();
  await page.waitForFunction(() => aegis.snapshot().towers.length === 1);
  const built = await page.evaluate(() => aegis.snapshot());
  assert.equal(built.money, before.money - 45);
  await page.locator("#upgrade").click();
  assert.equal(
    (await page.evaluate(() => aegis.snapshot())).towers[0].level,
    2,
  );
  await page.locator("#sell").click();
  assert.equal((await page.evaluate(() => aegis.snapshot())).towers.length, 0);
  await page.locator("#reset").click();
  const clickTarget = await page.evaluate(() =>
    aegis.renderer().cells.find((c) => c.x === 3 && c.y === 3),
  );
  await page.mouse.click(clickTarget.clientX, clickTarget.clientY);
  assert.equal((await page.evaluate(() => aegis.snapshot())).towers.length, 1);
  await page.locator("#reset").click();
  await page.locator('[data-type="frost"]').click();
  await page.locator("#deploy").click();
  assert.equal(
    (await page.evaluate(() => aegis.snapshot())).towers[0].type,
    "frost",
  );
  await page.locator("#start").click();
  await page.waitForFunction(() => aegis.snapshot().enemies.length > 0);
  await page.locator("#pause").click();
  const paused = await page.evaluate(() => aegis.snapshot());
  await page.waitForTimeout(400);
  assert.deepEqual(await page.evaluate(() => aegis.snapshot()), paused);
  await page.locator("#pause").click();
  await page.waitForFunction((t) => aegis.snapshot().time > t, paused.time);
  await page.locator("#speed").click();
  assert.equal(await page.locator("#speed").innerText(), "速度 ×2");
  await page.locator("#pause").click();
  await page.screenshot({ path: "evidence/combat.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "evidence/mobile.png", fullPage: true });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.locator("#reset").click();
  assert.equal((await page.evaluate(() => aegis.snapshot())).status, "build");
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.locator('[data-type="pulse"]').click();
  for (const x of [2, 4, 6, 8]) {
    await page.locator("#x").fill(String(x));
    await page.locator("#y").fill("3");
    await page.locator("#deploy").click();
  }
  assert.equal((await page.evaluate(() => aegis.snapshot())).money, 50);
  await page.locator("#speed").click();
  for (let wave = 1; wave <= 3; wave++) {
    await page.locator("#start").click();
    await page.waitForFunction(
      () => ["build", "won", "lost"].includes(aegis.snapshot().status),
      {},
      { timeout: 120000 },
    );
    const state = await page.evaluate(() => aegis.snapshot());
    assert.equal(state.wave, wave);
    assert.equal(state.status, wave === 3 ? "won" : "build");
  }
  const victory = await page.evaluate(() => aegis.snapshot());
  await page.screenshot({ path: "evidence/victory.png", fullPage: true });
  await page.locator("#next").click();
  assert.equal((await page.evaluate(() => aegis.snapshot())).level, 1);
  const result = {
    passed: true,
    browser: browser.version(),
    engine: await page.evaluate(() => {
      const { engine, revision, calls, triangles } = aegis.renderer();
      return { engine, revision, calls, triangles };
    }),
    softwareRenderer,
    victory: {
      lives: victory.lives,
      kills: victory.kills,
      waves: victory.wave,
    },
    checks: [
      "real WebGL rendering",
      "actual DOM build/upgrade/sell",
      "tower type selector",
      "wave spawn",
      "pause/resume immutability",
      "speed toggle",
      "restart",
      "desktop/mobile screenshots",
      "390px no horizontal overflow",
      "normal-budget first-sector victory through actual buttons",
      "next-sector navigation",
      "no page errors",
      "no external requests",
    ],
    errors,
    remote,
  };
  assert.deepEqual(errors, []);
  assert.deepEqual(remote, []);
  fs.writeFileSync(
    "evidence/browser-results.json",
    JSON.stringify(result, null, 2),
  );
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
}
