// Prüft, dass jedes Level lösbar ist. Aufruf: node --test test/
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, simulate, size } from '../js/engine.js';
import { MISSIONS, DEBUG } from '../js/levels.js';

for (const [name, levels] of [['Mission', MISSIONS], ['Fehlersuche', DEBUG]]) {
  levels.forEach((level, i) => {
    test(`${name} ${i + 1} ist lösbar`, () => {
      const program = parse(level.loesung);
      assert.equal(simulate(level, program).result, 'win');
      assert.ok(size(program) <= level.max, 'Lösung passt nicht in den Speicher');
      for (const c of level.loesung.replace(/[0-9]\(/g, 'W').replace(/\)/g, '')) assert.ok(level.cmds.includes(c), `Befehl ${c} fehlt`);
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
