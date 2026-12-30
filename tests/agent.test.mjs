import test from "node:test";
import assert from "node:assert/strict";
import { Game } from "../lib/core.mjs";
import { createAgentAPI } from "../lib/agent.mjs";
test("R5: Agent API validates commands, cannot grant currency, respects same gameplay rules", () => {
  const game = new Game();
  let speed = 1;
  const api = createAgentAPI(game, {
    select() {},
    refresh() {},
    speed: (v) => {
      speed = v;
    },
    renderer: () => ({ engine: "Three.js" }),
  });
  for (const bad of [
    null,
    {},
    "win",
    { type: "grantMoney", amount: 9999 },
    { type: "build", x: NaN, y: 0, tower: "pulse" },
    { type: "build", x: 2, y: 3, tower: "made-up" },
    { type: "speed", value: 100 },
    { type: "nextLevel" },
  ])
    assert.equal(api.command(bad).ok, false);
  assert.equal(game.money, 230);
  const before = api.snapshot();
  before.money = 99999;
  assert.equal(game.money, 230);
  assert.ok(api.command({ type: "build", x: 3, y: 3, tower: "pulse" }).ok);
  assert.equal(game.money, 185);
  const id = game.towers[0].id;
  assert.ok(api.command({ type: "upgrade", id }).ok);
  assert.equal(game.towers[0].level, 2);
  assert.ok(api.command({ type: "sell", id }).ok);
  assert.ok(api.command({ type: "speed", value: 2 }).ok);
  assert.equal(speed, 2);
  assert.ok(api.command({ type: "startWave" }).ok);
  assert.ok(api.command({ type: "pause", value: true }).ok);
  const time = game.time;
  game.tick(0.1);
  assert.equal(game.time, time);
  assert.ok(api.command({ type: "reset" }).ok);
  assert.equal(game.money, 230);
  assert.equal(speed, 1);
});
