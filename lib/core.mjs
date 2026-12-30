// src/levels.json
var levels_default = [
  {
    name: "01 / EMBER GATE",
    subtitle: "\u5B66\u4F1A\u6539\u53D8\u654C\u4EBA\u7684\u8DEF\u7EBF",
    blocked: [
      [4, 2],
      [4, 5],
      [7, 2],
      [7, 5]
    ],
    waves: [
      { count: 8, hp: 26, speed: 1.1, interval: 1 },
      { count: 10, hp: 36, speed: 1.2, interval: 0.9 },
      { count: 12, hp: 50, speed: 1.3, interval: 0.8 }
    ]
  },
  {
    name: "02 / GLASS QUARRY",
    subtitle: "\u5BD2\u971C\u5854\u514B\u5236\u9AD8\u901F\u7A81\u88AD",
    blocked: [
      [3, 1],
      [3, 2],
      [3, 5],
      [3, 6],
      [8, 3],
      [8, 4]
    ],
    waves: [
      { count: 10, hp: 34, speed: 1.8, interval: 0.8 },
      { count: 12, hp: 58, speed: 1.4, interval: 0.8 },
      { count: 14, hp: 72, speed: 1.6, interval: 0.7 }
    ]
  },
  {
    name: "03 / IRON SPINE",
    subtitle: "\u91CD\u7532\u90E8\u961F\u9700\u8981\u8F68\u9053\u70AE",
    blocked: [
      [5, 0],
      [5, 1],
      [5, 2],
      [5, 5],
      [5, 6],
      [5, 7]
    ],
    waves: [
      { count: 8, hp: 100, speed: 0.9, interval: 1.2 },
      { count: 12, hp: 125, speed: 1, interval: 1 },
      { count: 14, hp: 150, speed: 1.1, interval: 0.9 }
    ]
  },
  {
    name: "04 / NEON FLOOD",
    subtitle: "\u69B4\u5F39\u7684\u8303\u56F4\u4F24\u5BB3\u5BF9\u6297\u96C6\u7FA4",
    blocked: [
      [2, 2],
      [2, 5],
      [5, 2],
      [5, 5],
      [8, 2],
      [8, 5]
    ],
    waves: [
      { count: 18, hp: 65, speed: 1.4, interval: 0.4 },
      { count: 22, hp: 80, speed: 1.5, interval: 0.35 },
      { count: 25, hp: 95, speed: 1.5, interval: 0.3 }
    ]
  },
  {
    name: "05 / LAST LIGHT",
    subtitle: "\u5B88\u4F4F\u6700\u540E\u4E00\u5EA7\u80FD\u91CF\u6838\u5FC3",
    blocked: [
      [3, 2],
      [3, 5],
      [6, 1],
      [6, 6],
      [9, 2],
      [9, 5]
    ],
    waves: [
      { count: 14, hp: 145, speed: 1.4, interval: 0.8 },
      { count: 18, hp: 170, speed: 1.5, interval: 0.7 },
      { count: 22, hp: 210, speed: 1.6, interval: 0.65 }
    ]
  }
];

// src/core.ts
var levels = levels_default;
var W = 12;
var H = 8;
var START = [0, 3];
var GOAL = [11, 3];
var TYPES = {
  pulse: {
    name: "\u8109\u51B2",
    cost: 45,
    range: 3,
    damage: 8,
    cooldown: 0.3,
    color: 6678730
  },
  cannon: {
    name: "\u69B4\u5F39",
    cost: 80,
    range: 3.2,
    damage: 28,
    cooldown: 1.4,
    splash: 1.35,
    color: 16759669
  },
  frost: {
    name: "\u5BD2\u971C",
    cost: 65,
    range: 2.8,
    damage: 3,
    cooldown: 0.65,
    slow: 0.45,
    color: 8632831
  },
  rail: {
    name: "\u8F68\u9053",
    cost: 110,
    range: 5,
    damage: 55,
    cooldown: 1.65,
    color: 14066943
  }
};
var key = (x, y) => `${x},${y}`;
var equal = (a, b) => a[0] === b[0] && a[1] === b[1];
function findPath(from, to, blocked) {
  const heuristic = (p) => Math.abs(p[0] - to[0]) + Math.abs(p[1] - to[1]);
  const open = [{ p: from, g: 0, f: heuristic(from) }], dist = /* @__PURE__ */ new Map([[key(...from), 0]]), parent = /* @__PURE__ */ new Map();
  while (open.length) {
    open.sort((a, b) => a.f - b.f || a.g - b.g);
    const { p, g } = open.shift();
    if (g !== dist.get(key(...p))) continue;
    if (equal(p, to)) {
      const route = [p];
      while (parent.has(key(...route[0])))
        route.unshift(parent.get(key(...route[0])));
      return route;
    }
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [0, -1],
      [-1, 0]
    ]) {
      const n = [p[0] + dx, p[1] + dy], k = key(...n), ng = g + 1;
      if (n[0] < 0 || n[0] >= W || n[1] < 0 || n[1] >= H || blocked.has(k) || ng >= (dist.get(k) ?? Infinity))
        continue;
      dist.set(k, ng);
      parent.set(k, p);
      open.push({ p: n, g: ng, f: ng + heuristic(n) });
    }
  }
  return null;
}
var Game = class {
  level;
  config;
  money;
  lives;
  wave;
  kills;
  time;
  status;
  paused;
  towers;
  enemies;
  effects;
  nextId;
  spawned;
  spawnClock;
  message;
  constructor(level = 0) {
    this.reset(level);
  }
  reset(level = 0) {
    this.level = Math.max(0, Math.min(4, level));
    this.config = levels[this.level];
    this.money = 230 + this.level * 30;
    this.lives = 15;
    this.wave = 0;
    this.kills = 0;
    this.time = 0;
    this.status = "build";
    this.paused = false;
    this.towers = [];
    this.enemies = [];
    this.effects = [];
    this.nextId = 1;
    this.spawned = 0;
    this.spawnClock = 0;
    this.message = "\u9009\u62E9\u70AE\u5854\uFF0C\u518D\u70B9\u51FB\u7A7A\u5730\u90E8\u7F72\u3002\u4FDD\u7559\u4E00\u6761\u901A\u5F80\u6838\u5FC3\u7684\u8DEF\u7EBF\u3002";
  }
  blocked(extra) {
    const b = new Set(this.config.blocked.map((p) => key(...p)));
    for (const t of this.towers) b.add(key(t.x, t.y));
    if (extra) b.add(key(...extra));
    return b;
  }
  path() {
    return findPath(START, GOAL, this.blocked());
  }
  canBuild(x, y, type) {
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= W || y < 0 || y >= H)
      return "\u8D85\u51FA\u5730\u56FE";
    if (!TYPES[type]) return "\u672A\u77E5\u5854\u578B";
    if (!["build", "wave"].includes(this.status)) return "\u672C\u5173\u5DF2\u7ED3\u675F";
    if (equal([x, y], START) || equal([x, y], GOAL) || this.blocked().has(key(x, y)))
      return "\u6B64\u5904\u4E0D\u80FD\u5EFA\u9020";
    if (this.money < TYPES[type].cost) return "\u80FD\u91CF\u4E0D\u8DB3";
    if (this.enemies.some(
      (e) => Math.hypot(e.x - x, e.y - y) < 0.8 || equal(e.route[0] || [-1, -1], [x, y])
    ))
      return "\u654C\u4EBA\u6B63\u5728\u5360\u7528\u8BE5\u4F4D\u7F6E";
    const b = this.blocked([x, y]);
    if (!findPath(START, GOAL, b) || this.enemies.some((e) => !findPath(e.route[0] || GOAL, GOAL, b)))
      return "\u4E0D\u80FD\u5C01\u6B7B\u654C\u4EBA\u7684\u5168\u90E8\u8DEF\u7EBF";
    return null;
  }
  build(x, y, type) {
    const error = this.canBuild(x, y, type);
    if (error) {
      this.message = error;
      return { ok: false, error };
    }
    const t = {
      id: this.nextId++,
      x,
      y,
      type,
      level: 1,
      spent: TYPES[type].cost,
      cd: 0
    };
    this.money -= t.spent;
    this.towers.push(t);
    const blocked = this.blocked();
    for (const e of this.enemies)
      e.route = findPath(e.route[0] || GOAL, GOAL, blocked);
    this.message = `${TYPES[type].name}\u5854\u5DF2\u90E8\u7F72`;
    return { ok: true, id: t.id };
  }
  upgrade(id) {
    const t = this.towers.find((t2) => t2.id === id);
    if (!t || t.level >= 3 || !["build", "wave"].includes(this.status))
      return false;
    const cost = Math.ceil(TYPES[t.type].cost * 0.7 * t.level);
    if (this.money < cost) {
      this.message = "\u5347\u7EA7\u80FD\u91CF\u4E0D\u8DB3";
      return false;
    }
    this.money -= cost;
    t.spent += cost;
    t.level++;
    this.message = "\u5347\u7EA7\u6210\u529F";
    return true;
  }
  sell(id) {
    const i = this.towers.findIndex((t2) => t2.id === id);
    if (i < 0 || !["build", "wave"].includes(this.status)) return false;
    const t = this.towers[i];
    this.money += Math.floor(t.spent * 0.65);
    this.towers.splice(i, 1);
    const b = this.blocked();
    for (const e of this.enemies)
      e.route = findPath(e.route[0] || GOAL, GOAL, b);
    this.message = "\u5DF2\u56DE\u653665%\u6295\u5165";
    return true;
  }
  startWave() {
    if (this.status !== "build" || this.wave >= this.config.waves.length)
      return false;
    this.status = "wave";
    this.wave++;
    this.spawned = 0;
    this.spawnClock = 0;
    this.message = `\u7B2C ${this.wave} \u6CE2\u6765\u88AD`;
    return true;
  }
  tick(dt) {
    if (!Number.isFinite(dt) || dt <= 0 || this.paused) return;
    dt = Math.min(dt, 0.1);
    this.effects = this.effects.filter((f) => (f.ttl -= dt) > 0);
    if (this.status !== "wave") return;
    this.time += dt;
    const spec = this.config.waves[this.wave - 1];
    this.spawnClock -= dt;
    if (this.spawned < spec.count && this.spawnClock <= 0) {
      this.spawnClock += spec.interval;
      this.spawned++;
      this.enemies.push({
        id: this.nextId++,
        x: START[0],
        y: START[1],
        hp: spec.hp,
        maxHp: spec.hp,
        speed: spec.speed,
        slowUntil: 0,
        route: this.path().slice(1)
      });
    }
    for (const t of this.towers) {
      t.cd = Math.max(0, t.cd - dt);
      if (t.cd > 0) continue;
      const def = TYPES[t.type], range = def.range + (t.level - 1) * 0.35;
      const candidates = this.enemies.filter((e) => e.hp > 0 && Math.hypot(e.x - t.x, e.y - t.y) <= range).sort((a, b) => a.route.length - b.route.length || a.id - b.id);
      const target = candidates[0];
      if (!target) continue;
      t.cd = def.cooldown / (1 + 0.15 * (t.level - 1));
      const victims = def.splash ? this.enemies.filter(
        (e) => e.hp > 0 && Math.hypot(e.x - target.x, e.y - target.y) <= (def.splash ?? 0)
      ) : [target];
      for (const e of victims) {
        e.hp -= def.damage * (1 + 0.6 * (t.level - 1));
        if (def.slow) e.slowUntil = this.time + 1.2;
      }
      this.effects.push({
        x: t.x,
        y: t.y,
        tx: target.x,
        ty: target.y,
        type: t.type,
        ttl: 0.12
      });
    }
    const survivors = [];
    for (const e of this.enemies) {
      if (e.hp <= 0) {
        this.kills++;
        this.money += 8 + this.level * 2;
        continue;
      }
      let move = e.speed * (e.slowUntil > this.time ? 0.45 : 1) * dt;
      while (move > 0 && e.route.length) {
        const p = e.route[0], distance = Math.hypot(p[0] - e.x, p[1] - e.y);
        if (distance <= move) {
          e.x = p[0];
          e.y = p[1];
          e.route.shift();
          move -= distance;
        } else {
          e.x += (p[0] - e.x) * move / distance;
          e.y += (p[1] - e.y) * move / distance;
          move = 0;
        }
      }
      if (!e.route.length) {
        this.lives--;
        if (this.lives <= 0) {
          this.lives = 0;
          this.status = "lost";
          this.message = "\u6838\u5FC3\u5931\u5B88 \xB7 \u8C03\u6574\u5E03\u9635\uFF0C\u518D\u6765\u4E00\u6B21";
        }
      } else survivors.push(e);
    }
    this.enemies = survivors;
    if (this.status === "lost") return;
    if (this.spawned === spec.count && !this.enemies.length) {
      this.money += 50 + this.level * 10;
      this.status = this.wave === this.config.waves.length ? "won" : "build";
      this.message = this.status === "won" ? "\u9632\u7EBF\u7A33\u56FA \xB7 \u672C\u5173\u5B8C\u6210" : "\u6CE2\u6B21\u6E05\u7406\u5B8C\u6210\uFF1A\u5956\u52B1\u80FD\u91CF\u5DF2\u53D1\u653E\uFF0C\u53EF\u7EE7\u7EED\u90E8\u7F72";
    }
  }
  snapshot() {
    return JSON.parse(
      JSON.stringify({
        level: this.level,
        money: this.money,
        lives: this.lives,
        wave: this.wave,
        status: this.status,
        paused: this.paused,
        kills: this.kills,
        time: this.time,
        towers: this.towers,
        enemies: this.enemies,
        path: this.path()
      })
    );
  }
};
export {
  GOAL,
  Game,
  H,
  START,
  TYPES,
  W,
  findPath,
  key,
  levels
};
