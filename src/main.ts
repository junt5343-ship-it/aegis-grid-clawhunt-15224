import * as THREE from "three";
import type { TowerType, Point } from "./core";
import { createAgentAPI } from "./agent";
import "./style.css";
type Elements = {
  scene: HTMLCanvasElement;
  x: HTMLInputElement;
  y: HTMLInputElement;
  start: HTMLButtonElement;
  pause: HTMLButtonElement;
  speed: HTMLButtonElement;
  reset: HTMLButtonElement;
  next: HTMLButtonElement;
  deploy: HTMLButtonElement;
  upgrade: HTMLButtonElement;
  sell: HTMLButtonElement;
};
type ElementFor<K extends string> = K extends keyof Elements
  ? Elements[K]
  : HTMLElement;
import { Game, TYPES, W, H, START, GOAL } from "./core";
const $ = <K extends string>(id: K) =>
  document.getElementById(id) as ElementFor<K>;
const game = new Game();
let chosen: TowerType = "pulse",
  selected: number | null = null,
  speed = 1;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x152734);
scene.fog = new THREE.Fog(0x152734, 40, 65);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(14, 17, 18);
camera.lookAt(0, 0, 0);
const renderer = new THREE.WebGLRenderer({
  canvas: $("scene"),
  antialias: true,
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x152734);
scene.add(new THREE.HemisphereLight(0xc8f4ff, 0x26372b, 2));
const sun = new THREE.DirectionalLight(0xffe8c4, 3);
sun.position.set(3, 12, 7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
  left: -11,
  right: 11,
  top: 11,
  bottom: -11,
});
scene.add(sun);
const board = new THREE.Group(),
  units = new THREE.Group(),
  shotGroup = new THREE.Group();
scene.add(board, units, shotGroup);
let tileMeshes: THREE.Mesh[] = [],
  lastBoard = "",
  lastUnits = "",
  lastShots = "";
const mat = (color: number, metalness = 0.25) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness });
function mesh(
  geometry: THREE.BufferGeometry,
  color: number,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
) {
  const m = new THREE.Mesh(geometry, mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function clear(group: THREE.Group) {
  while (group.children.length) {
    const o = group.children.pop()!;
    o.traverse((c) => {
      const drawable = c as THREE.Mesh;
      drawable.geometry?.dispose();
      const materials = Array.isArray(drawable.material)
        ? drawable.material
        : [drawable.material];
      for (const m of materials) {
        if (m) {
          (m as THREE.MeshStandardMaterial).map?.dispose();
          m.dispose();
        }
      }
    });
    o.parent = null;
  }
}
const wx = (x: number) => x - W / 2 + 0.5,
  wz = (y: number) => y - H / 2 + 0.5;
function drawBoard() {
  clear(board);
  tileMeshes = [];
  const blocked = game.config.blocked.map((p) => p.join(","));
  const path = new Set((game.path() || []).map((p) => p.join(",")));
  mesh(new THREE.BoxGeometry(13, 0.5, 9), 0x0e1c25, board, 0, -0.47, 0);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const wall = blocked.includes(`${x},${y}`),
        route = path.has(`${x},${y}`);
      const m = mesh(
        new THREE.BoxGeometry(0.95, wall ? 0.8 : 0.15, 0.95),
        wall ? 0x3c5961 : route ? 0x325b60 : 0x243c48,
        board,
        wx(x),
        wall ? 0.25 : -0.1,
        wz(y),
      );
      m.userData = { x, y };
      tileMeshes.push(m);
      if (wall)
        mesh(
          new THREE.BoxGeometry(0.66, 0.06, 0.66),
          0x638381,
          board,
          wx(x),
          0.68,
          wz(y),
        );
    }
  for (const [p, color] of [
    [START, 0xff8b72],
    [GOAL, 0x80eed0],
  ] as const) {
    const g = new THREE.Group();
    board.add(g);
    g.position.set(wx(p[0]), 0, wz(p[1]));
    mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.18, 6), color, g, 0, 0.12, 0);
    const ring = mesh(
      new THREE.TorusGeometry(0.37, 0.055, 8, 24),
      color,
      g,
      0,
      0.62,
      0,
    );
    ring.rotation.x = Math.PI / 2;
    mesh(new THREE.OctahedronGeometry(0.22), color, g, 0, 0.7, 0);
  }
  const label = (text: string, x: number, z: number) => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 64;
    const ctx = c.getContext("2d")!;
    ctx.font = "40px sans-serif";
    ctx.fillStyle = "#9cbabc";
    ctx.textAlign = "center";
    ctx.fillText(text, 64, 46);
    const texture = new THREE.CanvasTexture(c);
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      }),
    );
    sprite.position.set(x, 0.04, z);
    sprite.scale.set(0.65, 0.325, 1);
    board.add(sprite);
  };
  for (let x = 0; x < W; x++) label(String(x), wx(x), -H / 2 - 0.42);
  for (let y = 0; y < H; y++) label(String(y), -W / 2 - 0.42, wz(y));
}
const rangeRing = new THREE.Mesh(
  new THREE.RingGeometry(0.98, 1, 64),
  new THREE.MeshBasicMaterial({
    color: 0xb6edda,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  }),
);
rangeRing.rotation.x = -Math.PI / 2;
rangeRing.position.y = 0.02;
rangeRing.visible = false;
scene.add(rangeRing);
function drawUnits() {
  clear(units);
  for (const t of game.towers) {
    const d = TYPES[t.type],
      g = new THREE.Group();
    g.position.set(wx(t.x), 0.02, wz(t.y));
    units.add(g);
    mesh(
      new THREE.CylinderGeometry(0.36, 0.43, 0.18, 6),
      0x778c8d,
      g,
      0,
      0.1,
      0,
    );
    mesh(
      new THREE.CylinderGeometry(0.23, 0.28, 0.45, 8),
      d.color,
      g,
      0,
      0.39,
      0,
    );
    const head = mesh(
      t.type === "frost"
        ? new THREE.OctahedronGeometry(0.29)
        : t.type === "rail"
          ? new THREE.BoxGeometry(0.18, 0.22, 0.72)
          : t.type === "cannon"
            ? new THREE.SphereGeometry(0.29, 12, 8)
            : new THREE.CylinderGeometry(0.15, 0.15, 0.42, 8),
      d.color,
      g,
      0,
      0.78,
      0,
    );
    if (t.type === "pulse") head.rotation.z = Math.PI / 2;
    for (const [dx, dz] of [
      [-0.27, -0.27],
      [0.27, -0.27],
      [-0.27, 0.27],
      [0.27, 0.27],
    ])
      mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.09, 6),
        0xd8d2b5,
        g,
        dx,
        0.21,
        dz,
      );
    if (t.type === "rail") {
      for (const dx of [-0.16, 0.16])
        mesh(
          new THREE.BoxGeometry(0.075, 0.09, 0.92),
          0xdcb8ff,
          g,
          dx,
          0.8,
          0.04,
        );
      mesh(new THREE.BoxGeometry(0.38, 0.12, 0.24), 0x30495b, g, 0, 0.68, 0);
    }
    if (t.type === "cannon") {
      const muzzle = mesh(
        new THREE.CylinderGeometry(0.14, 0.19, 0.44, 12),
        0x3e5664,
        g,
        0,
        0.81,
        0.23,
      );
      muzzle.rotation.x = Math.PI / 2;
      mesh(
        new THREE.TorusGeometry(0.13, 0.025, 5, 12),
        0xffc17d,
        g,
        0,
        0.81,
        0.46,
      );
    }
    if (t.type === "frost") {
      for (let j = 0; j < 3; j++) {
        const crystal = mesh(
          new THREE.OctahedronGeometry(0.13),
          0xc5e9ff,
          g,
          Math.cos(j * 2.094) * 0.24,
          0.77,
          Math.sin(j * 2.094) * 0.24,
        );
        crystal.scale.y = 1.6;
      }
    }
    if (t.type === "pulse") {
      const arc = mesh(
        new THREE.TorusGeometry(0.26, 0.035, 6, 18),
        0x8df5d0,
        g,
        0,
        0.7,
        0,
      );
      arc.rotation.x = Math.PI / 2;
    }
    for (let i = 1; i < t.level; i++)
      mesh(
        new THREE.TorusGeometry(0.28, 0.025, 4, 16),
        0xffedba,
        g,
        0,
        0.2 + i * 0.13,
        0,
      ).rotation.x = Math.PI / 2;
  }
  for (const e of game.enemies) {
    const g = new THREE.Group();
    units.add(g);
    g.position.set(wx(e.x), 0.28, wz(e.y));
    mesh(
      new THREE.IcosahedronGeometry(0.2, 0),
      e.slowUntil > game.time ? 0x91c8ff : 0xff947b,
      g,
      0,
      0.02,
      0,
    );
    for (const side of [-1, 1]) {
      const wing = mesh(
        new THREE.BoxGeometry(0.18, 0.06, 0.3),
        e.slowUntil > game.time ? 0x547da5 : 0x9a5e55,
        g,
        side * 0.2,
        -0.04,
        0,
      );
      wing.rotation.z = side * 0.25;
    }
    mesh(new THREE.BoxGeometry(0.08, 0.08, 0.07), 0xffe0b2, g, 0, 0.05, 0.18);
    const bg = mesh(
      new THREE.BoxGeometry(0.48, 0.045, 0.055),
      0x15222b,
      g,
      0,
      0.42,
      0,
    );
    bg.castShadow = false;
    const hp = mesh(
      new THREE.BoxGeometry(
        0.46 * Math.max(0.02, e.hp / e.maxHp),
        0.035,
        0.065,
      ),
      0x9ee6bc,
      g,
      -0.23 * (1 - e.hp / e.maxHp),
      0.42,
      0.01,
    );
    hp.castShadow = false;
  }
  const t = game.towers.find((t) => t.id === selected);
  rangeRing.visible = !!t;
  if (t) {
    rangeRing.position.set(wx(t.x), 0.015, wz(t.y));
    rangeRing.scale.setScalar(TYPES[t.type].range + (t.level - 1) * 0.35);
  }
}
const hover = new THREE.Mesh(
  new THREE.BoxGeometry(0.95, 0.035, 0.95),
  new THREE.MeshBasicMaterial({
    color: 0x8ce9c8,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  }),
);
hover.visible = false;
scene.add(hover);
$("scene").addEventListener("pointermove", (ev) => {
  const b = $("scene").getBoundingClientRect();
  mouse.set(
    ((ev.clientX - b.left) / b.width) * 2 - 1,
    (-(ev.clientY - b.top) / b.height) * 2 + 1,
  );
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObjects(tileMeshes)[0];
  hover.visible = !!hit;
  if (hit) {
    const { x, y } = hit.object.userData as { x: number; y: number };
    hover.position.set(wx(x), 0.04, wz(y));
    (hover.material as THREE.MeshBasicMaterial).color.setHex(
      game.canBuild(x, y, chosen) ? 0xef8877 : 0x8ce9c8,
    );
  }
});
$("scene").addEventListener("pointerleave", () => {
  hover.visible = false;
});
function drawShots() {
  clear(shotGroup);
  for (const s of game.effects) {
    const g = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(wx(s.x), 0.8, wz(s.y)),
      new THREE.Vector3(wx(s.tx), 0.3, wz(s.ty)),
    ]);
    shotGroup.add(
      new THREE.Line(
        g,
        new THREE.LineBasicMaterial({
          color: TYPES[s.type].color,
          transparent: true,
          opacity: Math.min(1, s.ttl / 0.1),
        }),
      ),
    );
  }
}
const icons = { pulse: "✦", cannon: "◉", frost: "❄", rail: "↗" };
for (const [k, d] of Object.entries(TYPES)) {
  const button = document.createElement("button");
  button.className = "type";
  button.dataset.type = k;
  button.innerHTML = `<span class="icon" style="--accent:#${d.color.toString(16)}">${icons[k as TowerType]}</span><b>${d.name}<small>射程 ${d.range} · ${k === "cannon" ? "范围伤害" : k === "frost" ? "减速55%" : k === "rail" ? "穿甲重击" : "持续输出"}</small></b><span class="cost">${d.cost}</span>`;
  button.addEventListener("click", () => {
    chosen = k as TowerType;
    selected = null;
    ui();
  });
  $("types").append(button);
}
function deploy(x: number, y: number) {
  const existing = game.towers.find((t) => t.x === x && t.y === y);
  if (existing) {
    selected = existing.id;
    game.message = "已选中炮塔，可升级或出售";
  } else {
    const r = game.build(x, y, chosen);
    if (r.ok) selected = r.id!;
  }
  ui();
}
$("deploy").onclick = () => deploy(Number($("x").value), Number($("y").value));
const ray = new THREE.Raycaster(),
  mouse = new THREE.Vector2();
$("scene").addEventListener("pointerdown", (ev) => {
  const b = $("scene").getBoundingClientRect();
  mouse.set(
    ((ev.clientX - b.left) / b.width) * 2 - 1,
    (-(ev.clientY - b.top) / b.height) * 2 + 1,
  );
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObjects(tileMeshes)[0];
  if (hit) {
    $("x").value = hit.object.userData.x;
    $("y").value = hit.object.userData.y;
    deploy(hit.object.userData.x, hit.object.userData.y);
  }
});
$("start").onclick = () => {
  game.startWave();
  ui();
};
$("pause").onclick = () => {
  game.paused = !game.paused;
  ui();
};
$("speed").onclick = () => {
  speed = speed === 1 ? 2 : 1;
  ui();
};
$("reset").onclick = () => {
  game.reset(game.level);
  selected = null;
  speed = 1;
  ui();
};
$("next").onclick = () => {
  if (game.status === "won" && game.level < 4) {
    game.reset(game.level + 1);
    selected = null;
    ui();
  }
};
$("upgrade").onclick = () => {
  game.upgrade(selected);
  ui();
};
$("sell").onclick = () => {
  game.sell(selected);
  selected = null;
  ui();
};
window.addEventListener("keydown", (ev) => {
  if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName || "")) return;
  if (ev.code === "Space") {
    ev.preventDefault();
    $("start").click();
  }
  if (ev.code === "KeyP") $("pause").click();
  if (ev.code === "KeyR") $("reset").click();
});
function ui() {
  for (const [id, value] of Object.entries({
    sector: game.config.name,
    subtitle: game.config.subtitle,
    money: game.money,
    lives: game.lives,
    wave: `${game.wave} / 3`,
    kills: game.kills,
    message: game.message,
  }))
    $(id).textContent = String(value);
  document.querySelectorAll("[data-sector]").forEach((node, i) => {
    node.classList.toggle("current", i === game.level);
    node.classList.toggle("cleared", i < game.level);
    node.setAttribute("aria-current", i === game.level ? "step" : "false");
  });
  const outcome = $("outcome");
  outcome.hidden = !["won", "lost"].includes(game.status);
  outcome.classList.toggle("defeat", game.status === "lost");
  $("outcome-title").textContent =
    game.status === "won" ? "防线稳固 · 战区已守住" : "核心失守 · 重新布阵";
  $("outcome-detail").textContent =
    game.status === "won"
      ? game.lives + " 点耐久保留 / " + game.kills + " 个目标击破"
      : "试试延长路线，或组合减速与范围伤害";
  $("start").disabled = game.status !== "build";
  $("pause").textContent = game.paused ? "继续" : "暂停";
  $("speed").textContent = `速度 ×${speed}`;
  $("next").hidden = !(game.status === "won" && game.level < 4);
  if (game.status === "won" && game.level === 4)
    $("message").textContent = "五大战区全部完成。你守住了最后的光。";
  document.querySelectorAll(".type").forEach((b) => {
    b.classList.toggle("chosen", (b as HTMLElement).dataset.type === chosen);
    b.setAttribute(
      "aria-pressed",
      String((b as HTMLElement).dataset.type === chosen),
    );
  });
  const t = game.towers.find((t) => t.id === selected);
  $("selected").textContent = t
    ? `${TYPES[t.type].name}塔 · Lv.${t.level}`
    : "尚未选中防御塔";
  $("details").textContent = t
    ? `坐标 (${t.x}, ${t.y}) · 射程 ${(TYPES[t.type].range + (t.level - 1) * 0.35).toFixed(1)} · ${t.level < 3 ? "升级费用 " + Math.ceil(TYPES[t.type].cost * 0.7 * t.level) : "已满级"} · 出售返还 ${Math.floor(t.spent * 0.65)}`
    : "点击已有炮塔选择。建造最高三级炮塔，以不同射程与伤害方式构成防线。";
  $("upgrade").disabled =
    !t || t.level === 3 || !["wave", "build"].includes(game.status);
  $("sell").disabled = !t || !["wave", "build"].includes(game.status);
}
new ResizeObserver(() => {
  const b = $("viewport").getBoundingClientRect();
  renderer.setSize(b.width, b.height, false);
  camera.aspect = b.width / b.height;
  const narrow = b.width / b.height < 1.4;
  camera.position.set(narrow ? 17 : 14, narrow ? 22 : 17, narrow ? 22 : 18);
  camera.zoom = narrow ? 1.35 : 1.6;
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
}).observe($("viewport"));
let last = performance.now(),
  acc = 0,
  lastHUD = "";
function frame(now: number) {
  acc += Math.min((now - last) / 1000, 0.15) * speed;
  last = now;
  while (acc >= 1 / 60) {
    game.tick(1 / 60);
    acc -= 1 / 60;
  }
  const b = JSON.stringify([game.level, game.towers.map((t) => [t.x, t.y])]);
  if (b !== lastBoard) {
    drawBoard();
    lastBoard = b;
  }
  const u = JSON.stringify([game.towers, game.enemies, selected]);
  if (u !== lastUnits) {
    drawUnits();
    lastUnits = u;
  }
  const shots = JSON.stringify(game.effects);
  if (shots !== lastShots) {
    drawShots();
    lastShots = shots;
  }
  const h = JSON.stringify([
    game.money,
    game.lives,
    game.kills,
    game.status,
    game.message,
  ]);
  if (h !== lastHUD) {
    ui();
    lastHUD = h;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
ui();
requestAnimationFrame(frame);
// Read-only inspection for external verifier; no money, win, or mutation shortcuts.
const agentAPI = createAgentAPI(game, {
  select: (id) => {
    selected = id;
  },
  refresh: ui,
  speed: (value) => {
    speed = value;
  },
  renderer: () => ({
    engine: "Three.js",
    revision: THREE.REVISION,
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    cells: tileMeshes.map((tile) => {
      const p = tile.position.clone().project(camera);
      const box = $("scene").getBoundingClientRect();
      return {
        x: Number(tile.userData.x),
        y: Number(tile.userData.y),
        clientX: box.left + ((p.x + 1) * box.width) / 2,
        clientY: box.top + ((1 - p.y) * box.height) / 2,
      };
    }),
  }),
});

Object.assign(window, { aegis: agentAPI });
