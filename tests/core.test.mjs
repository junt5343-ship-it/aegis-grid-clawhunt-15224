import test from "node:test";
import assert from "node:assert/strict";
import {
  Game,
  TYPES,
  levels,
  findPath,
  START,
  GOAL,
  W,
  H,
  key,
} from "../lib/core.mjs";
function bfs(start, goal, blocked) {
  const q = [[start]],
    seen = new Set([start.join(",")]);
  while (q.length) {
    const p = q.shift(),
      last = p.at(-1);
    if (last.join(",") === goal.join(",")) return p;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const n = [last[0] + dx, last[1] + dy],
        k = n.join(",");
      if (
        n[0] < 0 ||
        n[0] >= W ||
        n[1] < 0 ||
        n[1] >= H ||
        blocked.has(k) ||
        seen.has(k)
      )
        continue;
      seen.add(k);
      q.push([...p, n]);
    }
  }
  return null;
}
test("R1: five JSON sectors, three distinct waves each, all maps traversable", () => {
  assert.equal(levels.length, 5);
  assert.equal(new Set(levels.map((l) => l.name)).size, 5);
  for (let i = 0; i < 5; i++) {
    const g = new Game(i);
    assert.equal(g.config.waves.length, 3);
    assert.ok(g.path());
    for (const w of g.config.waves)
      for (const k of ["count", "hp", "speed", "interval"]) assert.ok(w[k] > 0);
  }
});
test("R2: A* agrees with independent BFS on 80 deterministic obstacle layouts", () => {
  let seed = 15224;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  for (let i = 0; i < 80; i++) {
    const b = new Set();
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (
          rnd() < 0.27 &&
          key(x, y) !== key(...START) &&
          key(x, y) !== key(...GOAL)
        )
          b.add(key(x, y));
    const actual = findPath(START, GOAL, b),
      expected = bfs(START, GOAL, b);
    assert.equal(actual?.length, expected?.length);
    if (actual)
      for (let j = 1; j < actual.length; j++) {
        assert.equal(
          Math.abs(actual[j][0] - actual[j - 1][0]) +
            Math.abs(actual[j][1] - actual[j - 1][1]),
          1,
        );
        assert.ok(!b.has(key(...actual[j])));
      }
  }
});
test("R2/R3: legal builds debit exact prices, four tower classes, unique ownership", () => {
  const g = new Game();
  g.money = 1000;
  let expected = 1000;
  for (const [i, type] of Object.keys(TYPES).entries()) {
    const r = g.build(i + 2, 0, type);
    assert.ok(r.ok);
    expected -= TYPES[type].cost;
    assert.equal(g.money, expected);
  }
  assert.equal(new Set(g.towers.map((t) => t.type)).size, 4);
  const before = g.money;
  assert.equal(g.build(2, 0, "pulse").ok, false);
  assert.equal(g.money, before);
});
test("R2/R3: bounds, fractional cells, portals, walls and insufficient funds rejected atomically", () => {
  const g = new Game();
  for (const p of [[-1, 2], [12, 2], [2.5, 2], START, GOAL, [4, 2]]) {
    const s = g.snapshot();
    assert.equal(g.build(...p, "pulse").ok, false);
    assert.equal(g.money, s.money);
    assert.equal(g.towers.length, 0);
  }
  g.money = 44;
  assert.equal(g.build(3, 3, "pulse").ok, false);
  assert.equal(g.money, 44);
});
test("R2: complete barrier is refused without charging; route changes before it closes", () => {
  const g = new Game();
  g.money = 10000;
  const initial = JSON.stringify(g.path());
  for (let y = 0; y < H - 1; y++) assert.ok(g.build(2, y, "pulse").ok);
  const cash = g.money;
  assert.equal(g.build(2, H - 1, "pulse").ok, false);
  assert.equal(g.money, cash);
  assert.notEqual(JSON.stringify(g.path()), initial);
  assert.ok(g.path());
});
test("R3: upgrade levels/costs, cap and 65% sale refund", () => {
  const g = new Game();
  g.money = 500;
  const r = g.build(3, 3, "pulse");
  assert.ok(g.upgrade(r.id));
  assert.ok(g.upgrade(r.id));
  const t = g.towers[0];
  assert.equal(t.level, 3);
  assert.equal(t.spent, 45 + 32 + 63);
  const before = g.money;
  assert.equal(g.upgrade(r.id), false);
  assert.equal(g.money, before);
  assert.ok(g.sell(r.id));
  assert.equal(g.money, before + Math.floor(140 * 0.65));
  assert.equal(g.towers.length, 0);
  assert.equal(g.sell(r.id), false);
});
function fixture(type) {
  const g = new Game();
  g.money = 1000;
  g.build(3, 2, type);
  g.startWave();
  g.spawned = g.config.waves[0].count;
  g.spawnClock = 999;
  g.enemies = [
    {
      id: 98,
      x: 3,
      y: 3,
      hp: 200,
      maxHp: 200,
      speed: 1,
      slowUntil: 0,
      route: [
        [4, 3],
        [5, 3],
        [6, 3],
        [7, 3],
        [8, 3],
        [9, 3],
        [10, 3],
        [11, 3],
      ],
    },
    {
      id: 99,
      x: 3.2,
      y: 3,
      hp: 200,
      maxHp: 200,
      speed: 1,
      slowUntil: 0,
      route: [
        [4, 3],
        [5, 3],
        [6, 3],
        [7, 3],
        [8, 3],
        [9, 3],
        [10, 3],
        [11, 3],
      ],
    },
  ];
  return g;
}
test("R4: pulse/rail single-target, cannon splash, frost slow have distinct effects", () => {
  for (const type of Object.keys(TYPES)) {
    const g = fixture(type);
    g.tick(0.1);
    const [a, b] = g.enemies;
    assert.equal(a.hp, 200 - TYPES[type].damage);
    assert.equal(b.hp, type === "cannon" ? 172 : 200);
    if (type === "frost") {
      assert.ok(a.slowUntil > g.time);
      assert.ok(a.x < 3.05);
    } else assert.ok(a.x >= 3.09);
  }
});
test("R4: damage upgrades and kill reward affect actual simulation", () => {
  const g = fixture("rail");
  g.upgrade(g.towers[0].id);
  g.enemies[0].hp = 1;
  const money = g.money;
  g.tick(0.1);
  assert.equal(g.kills, 1);
  assert.equal(g.money, money + 8);
  assert.equal(g.enemies.length, 1);
});
test("R5: pause freezes gameplay; resume advances; reset restores defaults", () => {
  const g = new Game();
  g.startWave();
  g.tick(0.1);
  g.paused = true;
  const s = g.snapshot();
  g.tick(0.1);
  assert.deepEqual(g.snapshot(), s);
  g.paused = false;
  g.tick(0.1);
  assert.ok(g.time > s.time);
  g.reset();
  assert.equal(g.money, 230);
  assert.equal(g.lives, 15);
  assert.equal(g.wave, 0);
  assert.equal(g.enemies.length, 0);
});
test("R6: no-defense play loses and cannot start extra waves after loss", () => {
  const g = new Game();
  g.startWave();
  for (let i = 0; i < 20000 && g.status !== "lost"; i++) {
    g.tick(1 / 60);
    if (g.status === "build") g.startWave();
  }
  assert.equal(g.status, "lost");
  assert.equal(g.lives, 0);
  assert.equal(g.startWave(), false);
});
test("R6: win all waves in every sector, correct sequential wave gating", () => {
  for (let n = 0; n < 5; n++) {
    const g = new Game(n);
    g.money = 100000;
    for (let x = 1; x < 11; x++)
      for (const y of [2, 4])
        if (g.build(x, y, "rail").ok) {
          const id = g.towers.at(-1).id;
          g.upgrade(id);
          g.upgrade(id);
        }
    for (let w = 1; w <= 3; w++) {
      assert.ok(g.startWave());
      assert.equal(g.startWave(), false);
      for (let i = 0; i < 20000 && g.status === "wave"; i++) g.tick(1 / 60);
      assert.equal(g.wave, w);
      assert.equal(g.status, w === 3 ? "won" : "build");
    }
    assert.equal(g.lives, 15);
    assert.equal(g.startWave(), false);
  }
});
test("R6: first sector can be won with normal starting economy and four pulse towers", () => {
  const g = new Game();
  for (const p of [
    [2, 3],
    [4, 3],
    [6, 3],
    [8, 3],
  ])
    assert.ok(g.build(...p, "pulse").ok);
  for (let wave = 0; wave < 3; wave++) {
    g.startWave();
    for (let i = 0; i < 20000 && g.status === "wave"; i++) g.tick(1 / 60);
  }
  assert.equal(g.status, "won");
  assert.ok(g.lives > 0);
});
