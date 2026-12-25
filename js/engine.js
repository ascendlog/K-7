// Spiellogik ohne Grafik: Level lesen, Programme lesen und ausführen.

// Richtungen: 0 = oben, 1 = rechts, 2 = unten, 3 = links
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const HEADING = { N: 0, O: 1, S: 2, W: 3 };

let nextId = 1;
export const newId = () => nextId++;

// Karte: . = Abgrund, # = Plattform, * = Plattform mit Energiezelle, S = Start
export function parseLevel(level) {
  const tiles = new Set();
  const cells = [];
  let start = null;
  level.map.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      tiles.add(`${x},${y}`);
      if (ch === '*') cells.push([x, y]);
      if (ch === 'S') start = [x, y];
    });
  });
  return { tiles, cells, start, dir: HEADING[level.dir] };
}

// Kurzschreibweise: "FFL3(FFR)" = vor, vor, links, 3x (vor, vor, rechts)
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
    } else if ('FLR'.includes(ch)) {
      (loop ? loop.body : out).push({ c: ch, id: newId() });
    }
  }
  return out;
}

// Speicherbedarf: jede Schleife zählt selbst einen Platz
export const size = (program) =>
  program.reduce((sum, node) => sum + 1 + (node.body ? node.body.length : 0), 0);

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

export function simulate(level, program) {
  const { tiles, cells, start, dir: startDir } = parseLevel(level);
  let [x, y] = start;
  let dir = startDir;
  const open = new Set(cells.map(([cx, cy]) => `${cx},${cy}`));
  const events = [];

  for (const step of flatten(program)) {
    if (step.c === 'F') {
      const nx = x + DIRS[dir][0];
      const ny = y + DIRS[dir][1];
      if (!tiles.has(`${nx},${ny}`)) {
        events.push({ type: 'fall', id: step.id, to: [nx, ny] });
        return { events, result: 'fall' };
      }
      [x, y] = [nx, ny];
      const key = `${x},${y}`;
      events.push({ type: 'move', id: step.id, to: [x, y], collect: open.delete(key) ? key : null });
      if (!open.size) return { events, result: 'win' };
    } else {
      const turn = step.c === 'L' ? -1 : 1;
      dir = (dir + turn + 4) % 4;
      events.push({ type: 'turn', id: step.id, turn });
    }
  }
  return { events, result: 'incomplete' };
}
