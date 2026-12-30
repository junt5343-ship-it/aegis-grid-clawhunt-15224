// src/core.ts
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

// src/agent.ts
function createAgentAPI(game, adapter) {
  return Object.freeze({
    version: "2.0.0",
    snapshot: () => game.snapshot(),
    renderer: adapter.renderer,
    command: (input) => {
      let ok = false, error;
      if (!input || typeof input !== "object")
        return { ok: false, error: "INVALID_COMMAND", state: game.snapshot() };
      const c = input;
      switch (c.type) {
        case "build": {
          if (typeof c.x !== "number" || typeof c.y !== "number" || typeof c.tower !== "string" || !Object.hasOwn(TYPES, c.tower)) {
            error = "INVALID_ARGUMENTS";
            break;
          }
          const r = game.build(c.x, c.y, c.tower);
          ok = r.ok;
          error = r.error;
          if (r.ok) adapter.select(r.id);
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
        error: ok ? void 0 : error || "ACTION_REJECTED",
        state: game.snapshot()
      };
    }
  });
}
export {
  createAgentAPI
};
