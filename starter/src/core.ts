import data from "./levels.json";
export type Point = [number, number];
export type TowerType = "pulse" | "cannon" | "frost" | "rail";
export const levels = data;
export const W = 12,
  H = 8;
export const START: Point = [0, 3],
  GOAL: Point = [11, 3];
export const TYPES = {
  pulse: { cost: 45, damage: 8 },
  cannon: { cost: 80, damage: 28 },
  frost: { cost: 65, damage: 3 },
  rail: { cost: 110, damage: 55 },
};
export const key = (x: number, y: number) => x + "," + y;
// TODO R2: implement four-neighbour pathfinding. This is deliberately not a solution.
export function findPath(
  _from: Point,
  _to: Point,
  _blocked: Set<string>,
): Point[] | null {
  return null;
}
export class Game {
  level = 0;
  config = levels[0];
  money = 0;
  lives = 0;
  wave = 0;
  kills = 0;
  time = 0;
  status = "build";
  paused = false;
  towers: unknown[] = [];
  enemies: unknown[] = [];
  effects: unknown[] = [];
  spawned = 0;
  spawnClock = 0;
  constructor(_level = 0) {}
  reset(_level = 0) {}
  blocked(_extra?: Point) {
    return new Set<string>();
  }
  path(): Point[] | null {
    return null;
  }
  canBuild(_x: number, _y: number, _type: TowerType) {
    return "NOT_IMPLEMENTED";
  }
  build(_x: number, _y: number, _type: TowerType) {
    return { ok: false, error: "NOT_IMPLEMENTED", id: undefined };
  }
  upgrade(_id: number | null) {
    return false;
  }
  sell(_id: number | null) {
    return false;
  }
  startWave() {
    return false;
  }
  tick(_dt: number) {}
  snapshot() {
    return {
      level: this.level,
      status: this.status,
      money: this.money,
      lives: this.lives,
      wave: this.wave,
      towers: this.towers,
      enemies: this.enemies,
    };
  }
}
