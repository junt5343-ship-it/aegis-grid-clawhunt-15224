import { Game, TYPES, type TowerType } from "./core";
export interface Adapter {
  select: (id: number | null) => void;
  refresh: () => void;
  speed: (value: 1 | 2) => void;
  renderer: () => Record<string, unknown>;
}
/** Agent commands go through the same validated gameplay methods as the UI. */
export function createAgentAPI(game: Game, adapter: Adapter) {
  return Object.freeze({
    version: "2.0.0",
    snapshot: () => game.snapshot(),
    renderer: adapter.renderer,
    command: (input: unknown) => {
      let ok = false,
        error: string | undefined;
      if (!input || typeof input !== "object")
        return { ok: false, error: "INVALID_COMMAND", state: game.snapshot() };
      const c = input as Record<string, unknown>;
      switch (c.type) {
        case "build": {
          if (
            typeof c.x !== "number" ||
            typeof c.y !== "number" ||
            typeof c.tower !== "string" ||
            !Object.hasOwn(TYPES, c.tower)
          ) {
            error = "INVALID_ARGUMENTS";
            break;
          }
          const r = game.build(c.x, c.y, c.tower as TowerType);
          ok = r.ok;
          error = r.error;
          if (r.ok) adapter.select(r.id!);
          break;
        }
        case "upgrade":
          ok = typeof c.id === "number" && game.upgrade(c.id);
          break;
        case "sell":
          ok = typeof c.id === "number" && game.sell(c.id);
          if (ok) adapter.select(null);
          break;
        case "startWave":
          ok = game.startWave();
          break;
        case "pause":
          if (typeof c.value === "boolean") {
            game.paused = c.value;
            ok = true;
          } else error = "INVALID_ARGUMENTS";
          break;
        case "speed":
          if (c.value === 1 || c.value === 2) {
            adapter.speed(c.value);
            ok = true;
          } else error = "INVALID_ARGUMENTS";
          break;
        case "reset":
          game.reset(game.level);
          adapter.select(null);
          adapter.speed(1);
          ok = true;
          break;
        case "nextLevel":
          if (game.status === "won" && game.level < 4) {
            game.reset(game.level + 1);
            adapter.select(null);
            ok = true;
          }
          break;
        default:
          error = "UNKNOWN_COMMAND";
      }
      adapter.refresh();
      return {
        ok,
        error: ok ? undefined : error || "ACTION_REJECTED",
        state: game.snapshot(),
      };
    },
  });
}
