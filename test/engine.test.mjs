// Prüft, dass jedes Level lösbar ist. Aufruf: node --test test/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, simulate, simulateRules, solve, size, canMove, moveNode } from '../js/engine.js';
import { MISSIONS, DEBUG, RULES, WORKSHOP } from '../js/levels.js';
import { emptyLevel, paint, check } from '../js/build.js';

const commands = (text) => text.replace(/[0-9]\(/g, 'W').replace(/\)/g, '');

for (const [name, levels] of [['Mission', MISSIONS], ['Fehlersuche', DEBUG]]) {
  levels.forEach((level, i) => {
    test(`${name} ${i + 1} ist lösbar`, () => {
      const program = parse(level.loesung);
      assert.equal(simulate(level, program).result, 'win');
      assert.ok(size(program) <= level.max, 'Lösung passt nicht in den Speicher');
      for (const c of commands(level.loesung)) assert.ok(level.cmds.includes(c), `Befehl ${c} fehlt`);
    });
    if (level.programm) {
      test(`${name} ${i + 1} ist vorher wirklich kaputt`, () => {
        const program = parse(level.programm);
        assert.notEqual(simulate(level, program).result, 'win');
        assert.ok(size(program) <= level.max);
      });
    }
  });
}

RULES.forEach((level, i) => {
  test(`Schaltzentrale ${i + 1} ist lösbar`, () => {
    assert.equal(simulateRules(level, level.loesung).result, 'win');
    assert.deepEqual(Object.keys(level.loesung).sort(), [...level.zeilen].sort());
  });
  test(`Schaltzentrale ${i + 1}: jede Regel wird gebraucht`, () => {
    for (const condition of level.zeilen) {
      assert.notEqual(simulateRules(level, { ...level.loesung, [condition]: null }).result, 'win', condition);
    }
  });
});

test('Ohne Regel wartet K-7', () => {
  assert.equal(simulateRules(RULES[0], {}).result, 'idle');
});
test('Falsche Regeln enden nicht endlos', () => {
  assert.equal(simulateRules(RULES[1], { abgrund: 'B', sonst: 'F' }).result, 'loop');
});

WORKSHOP.forEach((level, i) => {
  test(`Werkstatt ${i + 1} ist lösbar und braucht das Werkzeug`, () => {
    const program = parse(level.loesung);
    assert.equal(simulate(level, program).result, 'win');
    assert.ok(size(program) <= level.max);
    const used = [...new Set(commands(level.loesung))].filter((c) => 'JGZ'.includes(c));
    assert.ok(used.length <= level.steckplaetze);
    assert.equal(solve(level), null, 'geht auch ohne Werkzeug');
    for (const tool of used) assert.equal(solve(level, used.filter((t) => t !== tool).join('')), null, `geht ohne ${tool}`);
  });
});

test('Prüfer für eigene Level', () => {
  assert.equal(solve({ dir: 'O', map: ['So=#*'] }), 4);
  assert.equal(solve({ dir: 'O', map: ['S#=#*'] }), null);
  assert.equal(solve({ dir: 'O', map: ['S#.*'] }), null);
  assert.equal(solve({ dir: 'W', map: ['S*'] }), 3);
  assert.equal(solve({ dir: 'O', map: ['S##'] }), null);
});
test('Prüfer kennt Werkzeuge', () => {
  assert.equal(solve({ dir: 'O', map: ['S#.*'] }, 'J'), 2);
  assert.equal(solve({ dir: 'O', map: ['S#X*'] }, 'Z'), 4);
  assert.equal(solve({ dir: 'O', map: ['S#K.#*'] }, 'G'), 7);
  assert.equal(solve({ dir: 'O', map: ['S...*'] }, 'JGZ'), null);
});

test('Baumodus: Felder setzen und prüfen', () => {
  let level = emptyLevel();
  for (const [x, brush] of [[1, '#'], [2, '#'], [3, '*']]) level = paint(level, [x, 3], brush).level;
  assert.deepEqual(check(level), { steps: 2 }); // vor und Sprung
  assert.equal(paint(level, [3, 3], '*'), null);
  assert.equal(paint(level, [9, 0], '#'), null);
  assert.equal(paint(level, [0, 3], 'S').level.dir, 'S');
  const moved = paint(level, [2, 3], 'S').level;
  assert.equal(moved.map[3], '##S*...');
  assert.ok(check(paint(level, [0, 3], '.').level).error);
  assert.ok(check(paint(level, [2, 3], '.').level).steps, 'mit Sprungdüse über die Lücke');
  for (const x of [0, 1]) level = paint(level, [x, 0], 'K').level;
  assert.ok(paint(level, [2, 0], 'K').error);
});

test('Großes leeres Feld wird schnell geprüft', () => {
  const full = { dir: 'O', map: ['S######', '#######', '##K####', '###X###', '####K##', '#######', '######*'] };
  const start = Date.now();
  assert.ok(solve(full, 'JGZ') > 0);
  assert.ok(Date.now() - start < 8000);
});

const text = (program) => program.map((n) => (n.body ? `${n.n}(${text(n.body)})` : n.c)).join('');

test('Befehle lassen sich durch eine Schleife hindurch verschieben', () => {
  const program = parse('F2(LR)J');
  const jump = program[2];
  const seen = [];
  while (moveNode(program, jump, -1)) seen.push(text(program));
  assert.deepEqual(seen, ['F2(LRJ)', 'F2(LJR)', 'F2(JLR)', 'FJ2(LR)', 'JF2(LR)']);
  assert.equal(canMove(program, jump, -1), false);
  while (moveNode(program, jump, 1));
  assert.equal(text(program), 'F2(LR)J');
  assert.equal(size(program), 5);
});
