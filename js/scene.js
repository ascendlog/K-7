// Alles, was in 3D zu sehen ist.
import * as THREE from '../vendor/three.min.js';
import { parseLevel } from './engine.js';

const SPEED = new URLSearchParams(location.search).has('fast') ? 0.05 : 1;
const VIEW = { az: 0.24, el: 0.95 };
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

const lambert = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const basic = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, ...extra });

function mesh(geometry, material, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

// K-7: kleines Kettenfahrzeug mit Linsenkopf. Vorne ist -Z.
function buildBot() {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);
  const wheels = [];
  const dark = lambert(0x3a4654);
  const rim = lambert(0x9fb0c0);
  const orange = lambert(0xff7a1a);

  for (const s of [-1, 1]) {
    mesh(new THREE.BoxGeometry(0.15, 0.18, 0.64), dark, rig, s * 0.27, 0.11, 0);
    for (const z of [-0.21, 0, 0.21]) {
      const wheel = new THREE.Group();
      wheel.position.set(s * 0.355, 0.11, z);
      rig.add(wheel);
      mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.03, 12), rim, wheel).rotation.z = Math.PI / 2;
      mesh(new THREE.BoxGeometry(0.04, 0.13, 0.03), dark, wheel);
      wheels.push(wheel);
    }
  }
  mesh(new THREE.BoxGeometry(0.38, 0.18, 0.46), orange, rig, 0, 0.25, 0.04);
  const nose = mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.17, 3), orange, rig, 0, 0.25, -0.29);
  nose.rotation.y = Math.PI;
  nose.scale.set(1.04, 1, 0.8);
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.08, 0.04, 0.02), basic(0xff4d5e), rig, s * 0.11, 0.27, 0.28);

  const head = new THREE.Group();
  head.position.set(0, 0.48, 0.03);
  rig.add(head);
  mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.08, 10), dark, head, 0, -0.13, 0);
  mesh(new THREE.BoxGeometry(0.36, 0.24, 0.3), lambert(0x58697b), head);
  mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 24), lambert(0xe4edf5), head, 0, 0, -0.165).rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.04, 24), basic(0x0b0f14), head, 0, 0, -0.19).rotation.x = Math.PI / 2;
  mesh(new THREE.SphereGeometry(0.032, 12, 8), basic(0xffd23f), head, 0.022, 0.022, -0.212);
  mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), dark, head, 0.11, 0.19, 0.07);
  const bulb = mesh(new THREE.SphereGeometry(0.032, 10, 8), basic(0x3df0b5), head, 0.11, 0.28, 0.07);

  // Pfeil am Boden zeigt die Blickrichtung
  const arrow = new THREE.Shape();
  arrow.moveTo(0, 0.12).lineTo(0.14, -0.06).lineTo(0, 0).lineTo(-0.14, -0.06).closePath();
  const chevron = mesh(new THREE.ShapeGeometry(arrow), basic(0xffd23f, { transparent: true, opacity: 0.9 }), root, 0, 0.012, -0.53);
  chevron.rotation.x = -Math.PI / 2;
  mesh(new THREE.CircleGeometry(0.38, 24), basic(0x000000, { transparent: true, opacity: 0.35 }), root, 0, 0.006, 0).rotation.x = -Math.PI / 2;

  return { root, rig, head, bulb, wheels };
}

function buildCell() {
  const group = new THREE.Group();
  const core = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.26, 6), lambert(0x3df0b5, { emissive: 0x1a9c74 }), group);
  const halo = mesh(new THREE.TorusGeometry(0.25, 0.015, 8, 32), basic(0x3df0b5), group);
  halo.rotation.x = Math.PI / 2;
  return { group, core, halo };
}

export function createScene(canvas, { onOrbit } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0e14);
  scene.fog = new THREE.Fog(0x0a0e14, 20, 48);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x221a2a, 1.9));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(3, 8, 5);
  scene.add(sun);

  const stars = [];
  for (let i = 0; i < 500; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 10 + Math.random() * 18;
    stars.push(Math.cos(a) * r, -4 - Math.random() * 9, Math.sin(a) * r);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
  scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0x9fc4e8, size: 0.07 })));
  const grid = new THREE.GridHelper(48, 48, 0x1a2836, 0x131d28);
  grid.position.y = -2.6;
  scene.add(grid);

  const world = new THREE.Group();
  scene.add(world);
  const bot = buildBot();
  scene.add(bot.root);

  const tileGeometry = new THREE.BoxGeometry(0.93, 0.24, 0.93);
  const edgeGeometry = new THREE.EdgesGeometry(tileGeometry);
  const tileMaterial = lambert(0x2a3c52);
  const startMaterial = lambert(0x245b7d);
  const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x5691bb });

  let data = null;
  let cells = new Map();
  let corners = [];
  const target = new THREE.Vector3();
  const view = { ...VIEW, dist: 8, zoom: 1 };
  const tweens = new Set();

  function placeCamera() {
    const d = view.dist * view.zoom;
    camera.position.set(
      target.x + d * Math.cos(view.el) * Math.sin(view.az),
      target.y + d * Math.sin(view.el),
      target.z + d * Math.cos(view.el) * Math.cos(view.az),
    );
    camera.lookAt(target);
  }

  // Kameraabstand so wählen, dass das ganze Level ins Bild passt
  function fit() {
    if (!corners.length) return;
    const zoom = view.zoom;
    view.zoom = 1;
    let low = 2;
    let high = 60;
    const point = new THREE.Vector3();
    for (let i = 0; i < 24; i++) {
      view.dist = (low + high) / 2;
      placeCamera();
      camera.updateMatrixWorld();
      const inside = corners.every((c) => {
        point.copy(c).project(camera);
        return Math.abs(point.x) < 0.9 && Math.abs(point.y) < 0.86 && point.z < 1;
      });
      if (inside) high = view.dist;
      else low = view.dist;
    }
    view.dist = Math.max(high, 5.5);
    view.zoom = zoom;
    placeCamera();
  }

  function tween(ms, update) {
    return new Promise((done) => tweens.add({ ms: ms * SPEED, update, done, start: null }));
  }

  function cancel() {
    for (const t of tweens) t.done();
    tweens.clear();
  }

  function reset() {
    cancel();
    if (!data) return;
    bot.root.position.set(data.start[0], 0, data.start[1]);
    bot.root.rotation.set(0, (-data.dir * Math.PI) / 2, 0);
    bot.rig.position.set(0, 0, 0);
    bot.rig.rotation.set(0, 0, 0);
    for (const cell of cells.values()) {
      cell.group.visible = true;
      cell.group.scale.setScalar(1);
      cell.group.position.y = 0.42;
    }
  }

  function load(level) {
    cancel();
    data = parseLevel(level);
    world.clear();
    cells = new Map();
    const xs = [];
    const zs = [];
    for (const key of data.tiles) {
      const [x, z] = key.split(',').map(Number);
      xs.push(x);
      zs.push(z);
      const isStart = x === data.start[0] && z === data.start[1];
      const tile = mesh(tileGeometry, isStart ? startMaterial : tileMaterial, world, x, -0.12, z);
      tile.add(new THREE.LineSegments(edgeGeometry, edgeMaterial));
    }
    for (const [x, z] of data.cells) {
      const cell = buildCell();
      cell.group.position.set(x, 0.42, z);
      world.add(cell.group);
      cells.set(`${x},${z}`, cell);
    }
    const x0 = Math.min(...xs) - 0.55;
    const x1 = Math.max(...xs) + 0.55;
    const z0 = Math.min(...zs) - 0.55;
    const z1 = Math.max(...zs) + 0.55;
    corners = [];
    for (const x of [x0, x1]) for (const y of [-0.25, 0.75]) for (const z of [z0, z1]) corners.push(new THREE.Vector3(x, y, z));
    target.set((x0 + x1) / 2, 0.1, (z0 + z1) / 2);
    Object.assign(view, VIEW, { zoom: 1 });
    reset();
    fit();
  }

  const spinWheels = (amount) => bot.wheels.forEach((w) => { w.rotation.x = amount; });

  function move([x, z]) {
    const from = bot.root.position.clone();
    return tween(480, (k) => {
      const e = ease(k);
      bot.root.position.set(from.x + (x - from.x) * e, 0, from.z + (z - from.z) * e);
      bot.rig.position.y = Math.abs(Math.sin(k * Math.PI * 3)) * 0.015;
      spinWheels(-e * 9);
    });
  }

  function turn(direction) {
    const from = bot.root.rotation.y;
    return tween(420, (k) => {
      bot.root.rotation.y = from - direction * (Math.PI / 2) * ease(k);
      spinWheels(ease(k) * 5);
    });
  }

  async function fall([x, z]) {
    const from = bot.root.position.clone();
    await tween(360, (k) => {
      bot.root.position.set(from.x + (x - from.x) * 0.62 * k, 0, from.z + (z - from.z) * 0.62 * k);
      bot.rig.rotation.x = -0.35 * k;
    });
    await tween(650, (k) => {
      bot.root.position.y = -5 * k * k;
      bot.rig.rotation.x = -0.35 - 2.4 * k;
    });
  }

  function collect(key) {
    const cell = cells.get(key);
    if (!cell) return;
    tween(380, (k) => {
      cell.group.position.y = 0.42 + k * 0.7;
      cell.group.scale.setScalar(1 - k);
      if (k === 1) cell.group.visible = false;
    });
  }

  function celebrate() {
    return tween(1100, (k) => {
      bot.rig.position.y = Math.abs(Math.sin(k * Math.PI * 2)) * 0.45;
      bot.rig.rotation.y = ease(k) * Math.PI * 2;
    });
  }

  // Drehen mit einem Finger, Zoomen mit zwei Fingern
  const pointers = new Map();
  let dragged = 0;
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragged = 0;
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (pointers.size === 2) {
      const before = spread();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      view.zoom = THREE.MathUtils.clamp((view.zoom * before) / (spread() || before), 0.55, 1.7);
    } else {
      view.az -= (e.clientX - p.x) * 0.008;
      view.el = THREE.MathUtils.clamp(view.el + (e.clientY - p.y) * 0.006, 0.45, 1.5);
      dragged += Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    placeCamera();
  });
  const release = (e) => {
    pointers.delete(e.pointerId);
    if (!pointers.size && dragged > 50) {
      dragged = 0;
      onOrbit?.();
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    fit();
  }).observe(canvas.parentElement);

  renderer.setAnimationLoop((now) => {
    for (const t of [...tweens]) {
      t.start ??= now;
      const k = Math.min(1, (now - t.start) / t.ms);
      t.update(k);
      if (k === 1) {
        tweens.delete(t);
        t.done();
      }
    }
    const s = now / 1000;
    for (const cell of cells.values()) {
      cell.core.rotation.y = s * 1.6;
      cell.halo.position.y = Math.sin(s * 2.4) * 0.07;
    }
    bot.head.rotation.y = tweens.size ? 0 : Math.sin(s * 0.8) * 0.22;
    bot.bulb.visible = s % 1.6 < 1.3;
    renderer.render(scene, camera);
  });

  return {
    load, reset, move, turn, fall, collect, celebrate,
    wait: (ms) => tween(ms, () => {}),
    resetView() {
      Object.assign(view, VIEW, { zoom: 1 });
      fit();
    },
  };
}
