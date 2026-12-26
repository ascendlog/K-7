// Baumodus: Level als 7×7-Raster bearbeiten und prüfen.
import { solve } from './engine.js';

export const GRID = 7;
export const SLOTS = 6; // Speicherplätze für eigene Level
export const BRUSHES = [
  ['#', '■ Platte'], ['*', '⚡ Energie'], ['S', '◎ Start'], ['X', '⬟ Felsen'],
  ['K', '▣ Kiste'], ['=', '═ Brücke'], ['o', '● Schalter'], ['.', '✕ Löschen'],
];
const LIMITS = {
  '*': [4, 'Mehr als 4 Energiezellen gehen nicht.'],
  X: [6, 'Mehr als 6 Felsen gehen nicht.'],
  K: [2, 'Mehr als 2 Kisten gehen nicht.'],
};
const TURN = { N: 'O', O: 'S', S: 'W', W: 'N' };

export const emptyLevel = () => ({
  dir: 'O',
  map: Array.from({ length: GRID }, (_, y) => (y === 3 ? 'S......' : '.......')),
});

// Setzt ein Feld. null = nichts zu tun, { error } = nicht erlaubt, { level } = neues Level
export function paint(level, [x, y], brush) {
  if (x < 0 || y < 0 || x >= GRID || y >= GRID) return null;
  const rows = level.map.map((row) => [...row]);
  const old = rows[y][x];
  let { dir } = level;
  if (brush === 'S') {
    if (old === 'S') {
      dir = TURN[dir]; // noch einmal antippen dreht K-7
    } else {
      for (const row of rows) row.forEach((c, i) => { if (c === 'S') row[i] = '#'; });
      rows[y][x] = 'S';
    }
  } else {
    if (old === brush) return null;
    const limit = LIMITS[brush];
    if (limit && rows.flat().filter((c) => c === brush).length >= limit[0]) return { error: limit[1] };
    rows[y][x] = brush;
  }
  return { level: { dir, map: rows.map((row) => row.join('')) } };
}

// { steps } wenn lösbar, sonst { error }
export function check(level) {
  const text = level.map.join('');
  if (!text.includes('S')) return { error: 'Es fehlt der Start. Wähle „Start“ und tippe auf ein Feld.' };
  if (!text.includes('*')) return { error: 'Es fehlt eine Energiezelle.' };
  const steps = solve(level, 'JGZ');
  if (steps === null) return { error: 'So komme ich nicht zu allen Energiezellen. Bau noch etwas um!' };
  if (steps === undefined) return { error: 'Das ist zu knifflig zum Prüfen. Mach es etwas einfacher.' };
  return { steps };
}
