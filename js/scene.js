// Alles, was in 3D zu sehen ist.
import * as THREE from '../vendor/three.min.js';
import { parseLevel } from './engine.js';

const SPEED = new URLSearchParams(location.search).has('fast') ? 0.05 : 1;
const VIEW = { az: 0.24, el: 0.95 };
const BUILD_VIEW = { az: 0, el: 1.2 };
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

  // Werkzeuge aus der Werkstatt, zunächst unsichtbar
  const steel = lambert(0xc4d2de);
  const tools = { J: new THREE.Group(), G: new THREE.Group(), Z: new THREE.Group() };
  for (const s of [-1, 1]) {
    mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.2, 12), steel, tools.J, s * 0.12, 0.34, 0.33).rotation.x = 0.35;
    mesh(new THREE.SphereGeometry(0.045, 10, 8), basic(0x4fd6ff), tools.J, s * 0.12, 0.23, 0.31);
    mesh(new THREE.BoxGeometry(0.05, 0.06, 0.3), steel, tools.G, s * 0.25, 0.22, -0.33);
    mesh(new THREE.BoxGeometry(0.11, 0.06, 0.05), lambert(0xffd23f), tools.G, s * 0.21, 0.22, -0.49);
  }
  mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.26, 10), steel, tools.Z, -0.23, 0, -0.05).rotation.x = Math.PI / 2;
  mesh(new THREE.SphereGeometry(0.038, 10, 8), basic(0xff4d5e), tools.Z, -0.23, 0, -0.19);
  rig.add(tools.J, tools.G);
  head.add(tools.Z);
  for (const tool of Object.values(tools)) tool.visible = false;

  return { root, rig, head, bulb, wheels, tools };
}

function buildRock() {
  const group = new THREE.Group();
  const stone = lambert(0x8a8f99, { flatShading: true });
  mesh(new THREE.DodecahedronGeometry(0.34), stone, group).scale.set(1, 0.85, 1);
  mesh(new THREE.DodecahedronGeometry(0.17), stone, group, 0.2, -0.14, 0.18);
  return group;
}

function buildCrate() {
  const group = new THREE.Group();
  const geometry = new THREE.BoxGeometry(0.62, 0.5, 0.62);
  const box = mesh(geometry, lambert(0xb07a3c), group);
  box.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: 0xffd089 })));
  for (const y of [-0.15, 0.15]) mesh(new THREE.BoxGeometry(0.635, 0.05, 0.635), lambert(0x7a5228), group, 0, y, 0);
  return group;
}

// Grafikspeicher freigeben, bevor eine Gruppe geleert wird
function clear(group) {
  group.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
  group.clear();
}

const HOLD = new THREE.Vector3(0, 0.4, -0.53);
const HOLD_SCALE = new THREE.Vector3(0.52, 0.52, 0.52);
const PLATE = { gelb: 0xffc93c, blau: 0x3a8bff };

function buildCell() {
  const group = new THREE.Group();
  const core = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.26, 6), lambert(0x3df0b5, { emissive: 0x1a9c74 }), group);
  const halo = mesh(new THREE.TorusGeometry(0.25, 0.015, 8, 32), basic(0x3df0b5), group);
  halo.rotation.x = Math.PI / 2;
  return { group, core, halo };
}

export function createScene(canvas, { onOrbit, onTap } = {}) {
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

  const world = new THREE.Group(); // bleibt während eines Levels gleich
  const props = new THREE.Group(); // Dinge, die sich beim Spielen verändern
  const fx = new THREE.Group();
  scene.add(world, props, fx);
  const bot = buildBot();
  scene.add(bot.root);

  // Gelber Rahmen: "hier tippen"
  const marker = new THREE.Group();
  for (const size of [0.86, 0.78, 0.7]) {
    const frame = new THREE.EdgesGeometry(new THREE.PlaneGeometry(size, size));
    const line = new THREE.LineSegments(frame, new THREE.LineBasicMaterial({ color: 0xffd23f }));
    line.rotation.x = -Math.PI / 2;
    marker.add(line);
  }
  marker.visible = false;
  scene.add(marker);

  const tileGeometry = new THREE.BoxGeometry(0.93, 0.24, 0.93);
  const edgeGeometry = new THREE.EdgesGeometry(tileGeometry);
  const tileMaterial = lambert(0x2a3c52);
  const startMaterial = lambert(0x245b7d);
  const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x5691bb });

  let data = null;
  let cells = new Map();
  let rocks = new Map();
  let crates = new Map();
  let bridges = [];
  let buttons = [];
  let carried = null;
  let corners = [];
  const target = new THREE.Vector3();
  const view = { ...VIEW, dist: 8, zoom: 1 };
  let home = VIEW;
  const tweens = new Set();

  function placeCamera() {
    const d = view.dist * view.zoom;
    camera.position.set(
      target.x + d * Math.cos(view.el) * Math.sin(view.az),
      target.y + d * Math.sin(view.el),
      target.z + d * Math.cos(view.el) * Math.cos(view.az),
    );
    camera.lookAt(target);
    camera.updateMatrixWorld();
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

  const position = (key) => key.split(',').map(Number);

  // Alles Veränderliche neu aufbauen
  function rebuild() {
    carried?.removeFromParent();
    if (carried) clear(carried);
    carried = null;
    clear(props);
    clear(fx);
    cells = new Map();
    rocks = new Map();
    crates = new Map();
    bridges = [];
    buttons = [];
    for (const [x, z] of data.cells) {
      const cell = buildCell();
      cell.group.position.set(x, 0.42, z);
      props.add(cell.group);
      cells.set(`${x},${z}`, cell);
    }
    for (const key of data.rocks) {
      const [x, z] = position(key);
      const rock = buildRock();
      rock.position.set(x, 0.27, z);
      rock.rotation.y = x * 1.7 + z;
      props.add(rock);
      rocks.set(key, rock);
    }
    for (const key of data.crates) {
      const [x, z] = position(key);
      const crate = buildCrate();
      crate.position.set(x, 0.25, z);
      props.add(crate);
      crates.set(key, crate);
    }
    for (const key of data.bridges) {
      const [x, z] = position(key);
      const ghost = new THREE.LineSegments(new THREE.EdgesGeometry(tileGeometry),
        new THREE.LineBasicMaterial({ color: 0x4fd6ff, transparent: true, opacity: 0.45 }));
      ghost.position.set(x, -0.12, z);
      const tile = mesh(tileGeometry.clone(), lambert(0x2f6672), props, x, -0.12, z);
      tile.add(new THREE.LineSegments(new THREE.EdgesGeometry(tileGeometry), new THREE.LineBasicMaterial({ color: 0x4fd6ff })));
      tile.visible = false;
      props.add(ghost);
      bridges.push({ tile, ghost });
    }
    for (const key of data.switches) {
      const [x, z] = position(key);
      mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 24), lambert(0x4a2d6b), props, x, 0.008, z);
      buttons.push(mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.07, 24), lambert(0xb06bff, { emissive: 0x3d1d66 }), props, x, 0.035, z));
    }
  }

  function reset() {
    cancel();
    if (!data) return;
    bot.root.visible = !!data.start;
    if (data.start) {
      bot.root.position.set(data.start[0], 0, data.start[1]);
      bot.root.rotation.set(0, (-data.dir * Math.PI) / 2, 0);
    }
    bot.rig.position.set(0, 0, 0);
    bot.rig.rotation.set(0, 0, 0);
    rebuild();
  }

  // grid > 0: Baumodus mit leerem Raster. keepView: Blickwinkel beibehalten
  function load(level, { grid = 0, keepView = false } = {}) {
    cancel();
    data = parseLevel(level);
    clear(world);
    const xs = [];
    const zs = [];
    for (const key of data.tiles) {
      const [x, z] = position(key);
      xs.push(x);
      zs.push(z);
      const isStart = data.start && x === data.start[0] && z === data.start[1];
      const tile = mesh(tileGeometry.clone(), (isStart ? startMaterial : tileMaterial).clone(), world, x, -0.12, z);
      tile.add(new THREE.LineSegments(edgeGeometry.clone(), edgeMaterial.clone()));
      const color = PLATE[data.plates.get(key)];
      if (color) {
        const plate = mesh(new THREE.PlaneGeometry(0.66, 0.66), basic(color), world, x, 0.006, z);
        plate.rotation.x = -Math.PI / 2;
      }
    }
    for (const key of data.bridges) {
      const [x, z] = position(key);
      xs.push(x);
      zs.push(z);
    }
    if (grid) {
      for (let x = 0; x < grid; x++) {
        for (let z = 0; z < grid; z++) {
          if (data.tiles.has(`${x},${z}`) || data.bridges.has(`${x},${z}`)) continue;
          const frame = new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.9, 0.9));
          const line = new THREE.LineSegments(frame, new THREE.LineBasicMaterial({ color: 0x2b4358 }));
          line.rotation.x = -Math.PI / 2;
          line.position.set(x, -0.01, z);
          world.add(line);
        }
      }
      xs.push(0, grid - 1);
      zs.push(0, grid - 1);
    }
    const x0 = Math.min(...xs) - 0.55;
    const x1 = Math.max(...xs) + 0.55;
    const z0 = Math.min(...zs) - 0.55;
    const z1 = Math.max(...zs) + 0.55;
    corners = [];
    for (const x of [x0, x1]) for (const y of [-0.25, grid ? 0.35 : 0.75]) for (const z of [z0, z1]) corners.push(new THREE.Vector3(x, y, z));
    target.set((x0 + x1) / 2, 0.1, (z0 + z1) / 2);
    if (!keepView) Object.assign(view, grid ? BUILD_VIEW : VIEW, { zoom: 1 });
    home = grid ? BUILD_VIEW : VIEW;
    reset();
    fit();
  }

  const spinWheels = (amount) => bot.wheels.forEach((w) => { w.rotation.x = amount; });

  function move([x, z]) {
    const from = bot.root.position.clone();
    return tween(700, (k) => {
      const e = ease(k);
      bot.root.position.set(from.x + (x - from.x) * e, 0, from.z + (z - from.z) * e);
      bot.rig.position.y = Math.abs(Math.sin(k * Math.PI * 3)) * 0.015;
      spinWheels(-e * 9);
    });
  }

  function turn(direction) {
    const from = bot.root.rotation.y;
    return tween(600, (k) => {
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

  function jump([x, z]) {
    const from = bot.root.position.clone();
    return tween(800, (k) => {
      const e = ease(k);
      bot.root.position.set(from.x + (x - from.x) * e, Math.sin(Math.PI * k) * 0.8, from.z + (z - from.z) * e);
      bot.rig.rotation.x = Math.sin(Math.PI * 2 * k) * 0.14;
    });
  }

  // Gegen ein Hindernis fahren
  function bump([x, z]) {
    const from = bot.root.position.clone();
    return tween(560, (k) => {
      const e = Math.sin(Math.PI * k) * 0.24;
      bot.root.position.set(from.x + (x - from.x) * e, 0, from.z + (z - from.z) * e);
      bot.rig.rotation.z = Math.sin(k * Math.PI * 8) * 0.12 * (1 - k);
    });
  }

  function openBridge() {
    for (const b of buttons) b.position.y = 0.008;
    return tween(600, (k) => {
      const e = ease(k);
      for (const { tile, ghost } of bridges) {
        ghost.visible = false;
        tile.visible = true;
        tile.position.y = -0.12 - (1 - e) * 0.9;
        tile.scale.setScalar(0.4 + 0.6 * e);
      }
    });
  }

  async function laser([x, z], hit) {
    const from = bot.root.position.clone().setY(0.48);
    const to = new THREE.Vector3(x, 0.3, z);
    const way = to.clone().sub(from);
    const beam = mesh(new THREE.CylinderGeometry(0.035, 0.035, way.length(), 8), basic(0xff4d5e), fx);
    beam.position.copy(from).addScaledVector(way, 0.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize());
    const rock = hit ? rocks.get(`${x},${z}`) : null;
    await tween(700, (k) => {
      beam.visible = k < 0.75;
      beam.scale.x = beam.scale.z = 0.7 + Math.sin(k * 60) * 0.3;
      if (rock && k > 0.35) rock.scale.setScalar(Math.max(0.001, 1 - (k - 0.35) / 0.65));
    });
    beam.visible = false;
    if (rock) rock.visible = false;
  }

  async function grab([x, z], got) {
    const key = `${x},${z}`;
    const crate = got ? crates.get(key) : null;
    if (!crate) {
      return tween(400, (k) => { bot.rig.rotation.x = -Math.sin(Math.PI * k) * 0.12; });
    }
    crates.delete(key);
    bot.rig.attach(crate);
    carried = crate;
    const from = crate.position.clone();
    const scale = crate.scale.clone();
    const rotation = crate.quaternion.clone();
    const straight = new THREE.Quaternion();
    return tween(550, (k) => {
      const e = ease(k);
      crate.position.lerpVectors(from, HOLD, e);
      crate.scale.lerpVectors(scale, HOLD_SCALE, e);
      crate.quaternion.slerpQuaternions(rotation, straight, e);
    });
  }

  async function place([x, z], fill) {
    const crate = carried;
    if (!crate) return;
    carried = null;
    props.attach(crate);
    const from = crate.position.clone();
    const scale = crate.scale.clone();
    const rotation = crate.quaternion.clone();
    const to = new THREE.Vector3(x, fill ? -0.25 : 0.25, z);
    const size = fill ? new THREE.Vector3(1.48, 1, 1.48) : new THREE.Vector3(1, 1, 1);
    const straight = new THREE.Quaternion();
    await tween(650, (k) => {
      const e = ease(k);
      crate.position.lerpVectors(from, to, e);
      crate.position.y += Math.sin(Math.PI * k) * 0.25;
      crate.scale.lerpVectors(scale, size, e);
      crate.quaternion.slerpQuaternions(rotation, straight, e);
    });
    if (!fill && crate.parent === props) crates.set(`${x},${z}`, crate);
  }

  // Welches Feld liegt unter dem Finger?
  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function pick(clientX, clientY) {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((clientX - box.left) / box.width) * 2 - 1, -((clientY - box.top) / box.height) * 2 + 1), camera);
    const hit = ray.ray.intersectPlane(ground, new THREE.Vector3());
    return hit ? [Math.round(hit.x), Math.round(hit.z)] : null;
  }

  // Drehen mit einem Finger, Zoomen mit zwei Fingern, Antippen wählt ein Feld
  const pointers = new Map();
  let dragged = 0;
  let pinched = false;
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    if (!pointers.size) {
      dragged = 0;
      pinched = false;
    } else {
      pinched = true;
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (pointers.size === 2) {
      const before = spread();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      view.zoom = THREE.MathUtils.clamp((view.zoom * before) / (spread() || before), 0.55, 1.7);
    } else {
      dragged += Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y);
      // Kleines Zittern beim Antippen dreht die Ansicht nicht
      if (dragged > 12) {
        view.az -= (e.clientX - p.x) * 0.008;
        view.el = THREE.MathUtils.clamp(view.el + (e.clientY - p.y) * 0.006, 0.45, 1.5);
      }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    placeCamera();
  });
  const release = (e) => {
    if (!pointers.delete(e.pointerId) || pointers.size || pinched) return;
    if (e.type === 'pointerup' && dragged <= 12) onTap?.(pick(e.clientX, e.clientY));
    else if (dragged > 50) onOrbit?.();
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
    if (marker.visible) marker.scale.setScalar(1 + Math.sin(s * 6) * 0.07);
    renderer.render(scene, camera);
  });

  return {
    load, reset, move, turn, fall, jump, bump, laser, grab, place, openBridge, collect, celebrate,
    wait: (ms) => tween(ms, () => {}),
    setTools(list) {
      for (const [name, tool] of Object.entries(bot.tools)) tool.visible = list.includes(name);
    },
    point(cell) {
      marker.visible = !!cell;
      if (cell) marker.position.set(cell[0], 0.03, cell[1]);
    },
    resetView() {
      Object.assign(view, home, { zoom: 1 });
      fit();
    },
    // Bildschirmposition eines Feldes (für Tests)
    project([x, z]) {
      const box = canvas.getBoundingClientRect();
      const p = new THREE.Vector3(x, 0, z).project(camera);
      return { x: box.left + ((p.x + 1) / 2) * box.width, y: box.top + ((1 - p.y) / 2) * box.height };
    },
  };
}
