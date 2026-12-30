import data from "./levels.json";
export type Point = [number, number];
export type TowerType = "pulse" | "cannon" | "frost" | "rail";
export interface Wave {
  count: number;
  hp: number;
  speed: number;
  interval: number;
}
export interface Sector {
  name: string;
  subtitle: string;
  blocked: Point[];
  waves: Wave[];
}
export interface TowerDef {
  name: string;
  cost: number;
  range: number;
  damage: number;
  cooldown: number;
  color: number;
  splash?: number;
  slow?: number;
}
export interface Tower {
  id: number;
  x: number;
  y: number;
  type: TowerType;
  level: number;
  spent: number;
  cd: number;
}
export interface Enemy {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  slowUntil: number;
  route: Point[];
}
export interface Effect {
  x: number;
  y: number;
  tx: number;
  ty: number;
  type: TowerType;
  ttl: number;
}
export type Phase = "build" | "wave" | "won" | "lost";
const levels = data as Sector[];
export { levels };
export const W = 12,
  H = 8;
export const START: Point = [0, 3],
  GOAL: Point = [11, 3];
export const TYPES: Record<TowerType, TowerDef> = {
  pulse: {
    name: "脉冲",
    cost: 45,
    range: 3,
    damage: 8,
    cooldown: 0.3,
    color: 0x65e8ca,
  },
  cannon: {
    name: "榴弹",
    cost: 80,
    range: 3.2,
    damage: 28,
    cooldown: 1.4,
    splash: 1.35,
    color: 0xffbb75,
  },
  frost: {
    name: "寒霜",
    cost: 65,
    range: 2.8,
    damage: 3,
    cooldown: 0.65,
    slow: 0.45,
    color: 0x83b9ff,
  },
  rail: {
    name: "轨道",
    cost: 110,
    range: 5,
    damage: 55,
    cooldown: 1.65,
    color: 0xd6a4ff,
  },
};
export const key = (x: number, y: number) => `${x},${y}`;
const equal = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1];
export function findPath(
  from: Point,
  to: Point,
  blocked: Set<string>,
): Point[] | null {
  const heuristic = (p: Point) =>
    Math.abs(p[0] - to[0]) + Math.abs(p[1] - to[1]);
  const open = [{ p: from, g: 0, f: heuristic(from) }],
    dist = new Map([[key(...from), 0]]),
    parent = new Map<string, Point>();
  while (open.length) {
    open.sort((a, b) => a.f - b.f || a.g - b.g);
    const { p, g } = open.shift()!;
    if (g !== dist.get(key(...p))) continue;
    if (equal(p, to)) {
      const route = [p];
      while (parent.has(key(...route[0])))
        route.unshift(parent.get(key(...route[0]))!);
      return route;
    }
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [0, -1],
      [-1, 0],
    ]) {
      const n: Point = [p[0] + dx, p[1] + dy],
        k = key(...n),
        ng = g + 1;
      if (
        n[0] < 0 ||
        n[0] >= W ||
        n[1] < 0 ||
        n[1] >= H ||
        blocked.has(k) ||
        ng >= (dist.get(k) ?? Infinity)
      )
        continue;
      dist.set(k, ng);
      parent.set(k, p);
      open.push({ p: n, g: ng, f: ng + heuristic(n) });
    }
  }
  return null;
}
export class Game {
  level!: number;
  config!: Sector;
  money!: number;
  lives!: number;
  wave!: number;
  kills!: number;
  time!: number;
  status!: Phase;
  paused!: boolean;
  towers!: Tower[];
  enemies!: Enemy[];
  effects!: Effect[];
  nextId!: number;
  spawned!: number;
  spawnClock!: number;
  message!: string;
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
    this.message = "选择炮塔，再点击空地部署。保留一条通往核心的路线。";
  }
  blocked(extra?: Point) {
    const b = new Set(this.config.blocked.map((p) => key(...p)));
    for (const t of this.towers) b.add(key(t.x, t.y));
    if (extra) b.add(key(...extra));
    return b;
  }
  path() {
    return findPath(START, GOAL, this.blocked());
  }
  canBuild(x: number, y: number, type: TowerType) {
    if (
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      x < 0 ||
      x >= W ||
      y < 0 ||
      y >= H
    )
      return "超出地图";
    if (!TYPES[type]) return "未知塔型";
    if (!["build", "wave"].includes(this.status)) return "本关已结束";
    if (
      equal([x, y], START) ||
      equal([x, y], GOAL) ||
      this.blocked().has(key(x, y))
    )
      return "此处不能建造";
    if (this.money < TYPES[type].cost) return "能量不足";
    if (
      this.enemies.some(
        (e) =>
          Math.hypot(e.x - x, e.y - y) < 0.8 ||
          equal(e.route[0] || [-1, -1], [x, y]),
      )
    )
      return "敌人正在占用该位置";
    const b = this.blocked([x, y]);
    if (
      !findPath(START, GOAL, b) ||
      this.enemies.some((e) => !findPath(e.route[0] || GOAL, GOAL, b))
    )
      return "不能封死敌人的全部路线";
    return null;
  }
  build(x: number, y: number, type: TowerType) {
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
      cd: 0,
    };
    this.money -= t.spent;
    this.towers.push(t);
    const blocked = this.blocked();
    for (const e of this.enemies)
      e.route = findPath(e.route[0] || GOAL, GOAL, blocked)!;
    this.message = `${TYPES[type].name}塔已部署`;
    return { ok: true, id: t.id };
  }
  upgrade(id: number | null) {
    const t = this.towers.find((t) => t.id === id);
    if (!t || t.level >= 3 || !["build", "wave"].includes(this.status))
      return false;
    const cost = Math.ceil(TYPES[t.type].cost * 0.7 * t.level);
    if (this.money < cost) {
      this.message = "升级能量不足";
      return false;
    }
    this.money -= cost;
    t.spent += cost;
    t.level++;
    this.message = "升级成功";
    return true;
  }
  sell(id: number | null) {
    const i = this.towers.findIndex((t) => t.id === id);
    if (i < 0 || !["build", "wave"].includes(this.status)) return false;
    const t = this.towers[i];
    this.money += Math.floor(t.spent * 0.65);
    this.towers.splice(i, 1);
    const b = this.blocked();
    for (const e of this.enemies)
      e.route = findPath(e.route[0] || GOAL, GOAL, b)!;
    this.message = "已回收65%投入";
    return true;
  }
  startWave() {
    if (this.status !== "build" || this.wave >= this.config.waves.length)
      return false;
    this.status = "wave";
    this.wave++;
    this.spawned = 0;
    this.spawnClock = 0;
    this.message = `第 ${this.wave} 波来袭`;
    return true;
  }
  tick(dt: number) {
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
        route: this.path()!.slice(1),
      });
    }
    for (const t of this.towers) {
      t.cd = Math.max(0, t.cd - dt);
      if (t.cd > 0) continue;
      const def = TYPES[t.type],
        range = def.range + (t.level - 1) * 0.35;
      const candidates = this.enemies
        .filter((e) => e.hp > 0 && Math.hypot(e.x - t.x, e.y - t.y) <= range)
        .sort((a, b) => a.route.length - b.route.length || a.id - b.id);
      const target = candidates[0];
      if (!target) continue;
      t.cd = def.cooldown / (1 + 0.15 * (t.level - 1));
      const victims = def.splash
        ? this.enemies.filter(
            (e) =>
              e.hp > 0 &&
              Math.hypot(e.x - target.x, e.y - target.y) <= (def.splash ?? 0),
          )
        : [target];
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
        ttl: 0.12,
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
        const p = e.route[0],
          distance = Math.hypot(p[0] - e.x, p[1] - e.y);
        if (distance <= move) {
          e.x = p[0];
          e.y = p[1];
          e.route.shift();
          move -= distance;
        } else {
          e.x += ((p[0] - e.x) * move) / distance;
          e.y += ((p[1] - e.y) * move) / distance;
          move = 0;
        }
      }
      if (!e.route.length) {
        this.lives--;
        if (this.lives <= 0) {
          this.lives = 0;
          this.status = "lost";
          this.message = "核心失守 · 调整布阵，再来一次";
        }
      } else survivors.push(e);
    }
    this.enemies = survivors;
    if (this.status === "lost") return;
    if (this.spawned === spec.count && !this.enemies.length) {
      this.money += 50 + this.level * 10;
      this.status = this.wave === this.config.waves.length ? "won" : "build";
      this.message =
        this.status === "won"
          ? "防线稳固 · 本关完成"
          : "波次清理完成：奖励能量已发放，可继续部署";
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
        path: this.path(),
      }),
    );
  }
}
