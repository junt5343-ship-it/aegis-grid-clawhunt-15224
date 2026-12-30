import * as THREE from "three";
import "./style.css";
import { Game } from "./core";
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x152734);
const camera = new THREE.PerspectiveCamera(
  40,
  innerWidth / innerHeight,
  0.1,
  100,
);
camera.position.set(14, 17, 18);
camera.lookAt(0, 0, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff, 0x223344, 3));
for (let x = 0; x < 12; x++)
  for (let y = 0; y < 8; y++) {
    const portal = (x === 0 || x === 11) && y === 3;
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.2, 0.95),
      new THREE.MeshStandardMaterial({ color: portal ? 0x80eed0 : 0x325b60 }),
    );
    m.position.set(x - 5.5, 0, y - 3.5);
    scene.add(m);
  }
renderer.render(scene, camera);
// TODO: implement R1–R8. No fake enemy or win screen is supplied.

const game = new Game();
Object.assign(window, {
  aegis: {
    snapshot: () => game.snapshot(),
    command: () => ({ ok: false, error: "NOT_IMPLEMENTED" }),
  },
});
