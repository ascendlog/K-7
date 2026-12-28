// Spiellogik ohne Grafik: Level lesen, Befehle und Regeln ausführen, Level prüfen.

// Richtungen: 0 = oben, 1 = rechts, 2 = unten, 3 = links
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const HEADING = { N: 0, O: 1, S: 2, W: 3 };
const MAX_RULE_STEPS = 150;

let nextId = 1;
export const newId = () => nextId++;

/*
 * Kartenzeichen
 *  .  Abgrund            #  Platte              *  Platte mit Energiezelle
 *  S  Start              =  Brücke (eingefahren) o  Schalter (fährt Brücken aus)
 *  g  gelbe Platte       b  blaue Platte        X  Felsen      K  Kiste
 */
export function parseLevel(level) {
  const data = {
    tiles: new Set(), cells: [], start: null, dir: HEADING[level.dir],
    bridges: new Set(), switches: new Set(), plates: new Map(), rocks: new Set(), crates: new Set(),
  };
  level.map.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const key = `${x},${y}`;
      if (ch === '=') { data.bridges.add(key); return; }
      data.tiles.add(key);
      if (ch === '*') data.cells.push([x, y]);
      else if (ch === 'S') data.start = [x, y];
      else if (ch === 'o') data.switches.add(key);
      else if (ch === 'g') data.plates.set(key, 'gelb');
      else if (ch === 'b') data.plates.set(key, 'blau');
      else if (ch === 'X') data.rocks.add(key);
      else if (ch === 'K') data.crates.add(key);
    });
  });
  return data;
}

// Kurzschreibweise: "FFL3(FFR)" = vor, vor, links, 3x (vor, vor, rechts). J Sprung, Z Laser, G Greifer
export function parse(text) {
  const out = [];
  let loop = null;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch >= '2' && ch <= '9' && text[i + 1] === '(') {
      loop = { c: 'W', n: Number(ch), body: [], id: newId() };
      out.push(loop);
      i++;
    } else if (ch === ')') {
      loop = null;
    } else if ('FLRJZG'.includes(ch)) {
      (loop ? loop.body : out).push({ c: ch, id: newId() });
    }
  }
  return out;
}

// Speicherbedarf: jede Schleife zählt selbst einen Platz
export const size = (program) =>
  program.reduce((sum, node) => sum + 1 + (node.body ? node.body.length : 0), 0);

const listWith = (program, node) => {
  const loop = program.find((n) => n.body?.includes(node));
  return { loop, list: loop ? loop.body : program };
};

export function canMove(program, node, step) {
  const { loop, list } = listWith(program, node);
  return Boolean(loop || list[list.indexOf(node) + step]);
}

// Verschiebt einen Befehl um eine Stelle (step: -1 oder 1), auch in eine Schleife hinein und heraus
export function moveNode(program, node, step) {
  const { loop, list } = listWith(program, node);
  const at = list.indexOf(node);
  const next = list[at + step];
  if (next?.body) {
    list.splice(at, 1);
    next.body.splice(step < 0 ? next.body.length : 0, 0, node);
  } else if (next) {
    list[at] = next;
    list[at + step] = node;
  } else if (loop) {
    list.splice(at, 1);
    program.splice(program.indexOf(loop) + (step > 0 ? 1 : 0), 0, node);
  } else return false;
  return true;
}

export function flatten(program) {
  const steps = [];
  for (const node of program) {
    if (node.c !== 'W') steps.push({ c: node.c, id: node.id });
    else for (let i = 0; i < node.n; i++) {
      for (const inner of node.body) steps.push({ c: inner.c, id: inner.id });
    }
  }
  return steps;
}

export function createWorld(level) {
  const data = parseLevel(level);
  return {
    x: data.start[0], y: data.start[1], dir: data.dir,
    floor: new Set(data.tiles), bridges: data.bridges, switches: data.switches, plates: data.plates,
    rocks: new Set(data.rocks), crates: new Set(data.crates),
    open: new Set(data.cells.map(([x, y]) => `${x},${y}`)),
    bridgeOn: false, carrying: false, filled: [],
  };
}

const isFloor = (world, key) => world.floor.has(key) || (world.bridgeOn && world.bridges.has(key));
const ahead = (world, distance = 1) => [world.x + DIRS[world.dir][0] * distance, world.y + DIRS[world.dir][1] * distance];

function arrive(world, [x, y], event) {
  world.x = x;
  world.y = y;
  const key = `${x},${y}`;
  if (world.open.delete(key)) event.collect = key;
  if (world.switches.has(key) && !world.bridgeOn) {
    world.bridgeOn = true;
    event.opens = true;
  }
}

// Führt genau einen Befehl aus und beschreibt, was zu sehen sein soll
export function perform(world, c) {
  if (c === 'L' || c === 'R') {
    const turn = c === 'L' ? -1 : 1;
    world.dir = (world.dir + turn + 4) % 4;
    return { type: 'turn', turn };
  }
  if (c === 'B') {
    const already = world.bridgeOn;
    world.bridgeOn = true;
    return { type: 'bridge', already };
  }

  const front = ahead(world);
  const frontKey = front.join(',');

  if (c === 'F' || c === 'J') {
    const to = c === 'F' ? front : ahead(world, 2);
    const key = to.join(',');
    if (c === 'J' && (world.rocks.has(frontKey) || world.crates.has(frontKey))) {
      return { type: 'bump', fail: 'bump', reason: 'jump', to: front };
    }
    if (!isFloor(world, key)) return { type: 'fall', fail: 'fall', to };
    if (world.rocks.has(key)) return { type: 'bump', fail: 'bump', reason: 'rock', to };
    if (world.crates.has(key)) return { type: 'bump', fail: 'bump', reason: 'crate', to };
    const event = { type: c === 'F' ? 'move' : 'jump', to };
    arrive(world, to, event);
    return event;
  }

  if (c === 'Z') return { type: 'laser', target: front, hit: world.rocks.delete(frontKey) };

  // Greifer: Kiste aufnehmen, in eine Lücke setzen oder wieder abstellen
  if (!world.carrying) {
    const got = world.crates.delete(frontKey);
    world.carrying = got;
    return { type: 'grab', target: front, got };
  }
  if (world.rocks.has(frontKey) || world.crates.has(frontKey)) return { type: 'grab', target: front, got: false };
  const fill = !isFloor(world, frontKey);
  if (fill) {
    world.floor.add(frontKey);
    world.filled.push(frontKey);
  } else {
    world.crates.add(frontKey);
  }
  world.carrying = false;
  return { type: 'place', target: front, fill };
}

export function simulate(level, program) {
  const world = createWorld(level);
  const events = [];
  for (const step of flatten(program)) {
    const event = { ...perform(world, step.c), id: step.id };
    events.push(event);
    if (event.fail) return { events, result: event.fail };
    if (!world.open.size) return { events, result: 'win' };
  }
  return { events, result: 'incomplete' };
}

/*
 * Schaltzentrale: K-7 fährt selbst. Regeln: { gelb, blau, abgrund, sonst } -> 'F' | 'L' | 'R' | 'B'
 * Eine Platten-Regel gilt einmal beim Drauffahren, danach "Abgrund vorn", sonst "Sonst".
 */
export function simulateRules(level, rules) {
  const world = createWorld(level);
  const events = [];
  const seen = new Set();
  let arrived = false;

  for (let i = 0; i < MAX_RULE_STEPS; i++) {
    const color = arrived && world.plates.get(`${world.x},${world.y}`);
    let rule = null;
    if (color && rules[color]) {
      rule = color;
    } else {
      const situation = [world.x, world.y, world.dir, world.bridgeOn, world.open.size].join(',');
      if (seen.has(situation)) return { events, result: 'loop' };
      seen.add(situation);
      if (rules.abgrund && !isFloor(world, ahead(world).join(','))) rule = 'abgrund';
      else if (rules.sonst) rule = 'sonst';
    }
    if (!rule) return { events, result: 'idle' };

    const event = { ...perform(world, rules[rule]), id: rule };
    events.push(event);
    arrived = event.type === 'move';
    if (event.fail) return { events, result: event.fail };
    if (!world.open.size) return { events, result: 'win' };
  }
  return { events, result: 'loop' };
}

/*
 * Baumodus: Sucht den kürzesten Weg zu allen Zellen, auch mit Werkzeugen ("JGZ").
 * Ergebnis: Anzahl Befehle, null = unlösbar, undefined = zu groß zum Prüfen.
 */
export function solve(level, tools = '', limit = 150000) {
  const text = level.map.join('');
  if (!text.includes('S') || !text.includes('*')) return null;
  // Nur das kopieren, was der jeweilige Befehl verändern kann
  const clone = (w, c) => ({
    ...w,
    open: c === 'F' || c === 'J' ? new Set(w.open) : w.open,
    rocks: c === 'Z' ? new Set(w.rocks) : w.rocks,
    crates: c === 'G' ? new Set(w.crates) : w.crates,
    floor: c === 'G' ? new Set(w.floor) : w.floor,
    filled: c === 'G' ? [...w.filled] : w.filled,
  });
  const id = (w) => [w.x, w.y, w.dir, +w.bridgeOn, +w.carrying,
    ...w.open, '|', ...w.rocks, '|', ...[...w.crates].sort(), '|', ...[...w.filled].sort()].join();

  let frontier = [createWorld(level)];
  const seen = new Set([id(frontier[0])]);
  for (let depth = 1; frontier.length; depth++) {
    const next = [];
    for (const world of frontier) {
      for (const c of `FLR${tools}`) {
        const after = clone(world, c);
        if (perform(after, c).fail) continue;
        if (!after.open.size) return depth;
        const key = id(after);
        if (seen.has(key)) continue;
        if (seen.size >= limit) return undefined;
        seen.add(key);
        next.push(after);
      }
    }
    frontier = next;
  }
  return null;
}
