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
  pulse: { cost: 45, damage: 8 },
  cannon: { cost: 80, damage: 28 },
  frost: { cost: 65, damage: 3 },
  rail: { cost: 110, damage: 55 }
};
var key = (x, y) => x + "," + y;
function findPath(_from, _to, _blocked) {
  return null;
}
var Game = class {
  level = 0;
  config = levels[0];
  money = 0;
  lives = 0;
  wave = 0;
  kills = 0;
  time = 0;
  status = "build";
  paused = false;
  towers = [];
  enemies = [];
  effects = [];
  spawned = 0;
  spawnClock = 0;
  constructor(_level = 0) {
  }
  reset(_level = 0) {
  }
  blocked(_extra) {
    return /* @__PURE__ */ new Set();
  }
  path() {
    return null;
  }
  canBuild(_x, _y, _type) {
    return "NOT_IMPLEMENTED";
  }
  build(_x, _y, _type) {
    return { ok: false, error: "NOT_IMPLEMENTED", id: void 0 };
  }
  upgrade(_id) {
    return false;
  }
  sell(_id) {
    return false;
  }
  startWave() {
    return false;
  }
  tick(_dt) {
  }
  snapshot() {
    return {
      level: this.level,
      status: this.status,
      money: this.money,
      lives: this.lives,
      wave: this.wave,
      towers: this.towers,
      enemies: this.enemies
    };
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
