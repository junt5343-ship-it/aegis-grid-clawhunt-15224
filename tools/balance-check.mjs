import { Game } from "../lib/core.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
const outcomes = [];
for (let level = 0; level < 5; level++) {
  let found = null;
  for (let trial = 0; trial < 80 && !found; trial++) {
    let seed = 15224 + level * 1000 + trial;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
    const g = new Game(level),
      actions = [];
    const options = ["pulse", "pulse", "rail", "frost", "cannon"];
    function spend() {
      for (let tries = 0; tries < 4; tries++) {
        if (g.towers.length && rnd() < 0.35) {
          const t = g.towers[Math.floor(rnd() * g.towers.length)];
          if (g.upgrade(t.id))
            actions.push({
              at: Number(g.time.toFixed(3)),
              type: "upgrade",
              id: t.id,
            });
        } else {
          const x = 1 + Math.floor(rnd() * 10),
            y = 1 + Math.floor(rnd() * 6),
            tower = options[Math.floor(rnd() * options.length)];
          const r = g.build(x, y, tower);
          if (r.ok)
            actions.push({
              at: Number(g.time.toFixed(3)),
              type: "build",
              x,
              y,
              tower,
            });
        }
      }
    }
    for (let i = 0; i < 12; i++) spend();
    for (let wave = 0; wave < 3 && g.status !== "lost"; wave++) {
      g.startWave();
      actions.push({ at: Number(g.time.toFixed(3)), type: "startWave" });
      for (let frame = 0; frame < 20000 && g.status === "wave"; frame++) {
        g.tick(1 / 60);
        if (frame % 120 === 0) spend();
      }
    }
    if (g.status === "won")
      found = {
        level: level + 1,
        trial,
        seed: 15224 + level * 1000 + trial,
        initialMoney: 230 + level * 30,
        lives: g.lives,
        kills: g.kills,
        actions,
      };
  }
  assert.ok(
    found,
    `No normal-budget winning strategy found for level ${level + 1}`,
  );
  outcomes.push(found);
  console.log(
    JSON.stringify({
      level: found.level,
      trial: found.trial,
      lives: found.lives,
      kills: found.kills,
      actions: found.actions.length,
    }),
  );
}
fs.writeFileSync(
  "evidence/balance-witnesses.json",
  JSON.stringify(outcomes, null, 2),
);
console.log(
  "BALANCE PASS: every sector has a normal-economy winning play trace; no extra currency or damage.",
);
