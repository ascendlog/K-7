// Die drei Tutorials: Grundlagen, Schleife, Fehlersuche.
import { PRACTICE, MISSIONS, DEBUG } from './levels.js';

export const LOOP_MISSION = MISSIONS.findIndex((level) => level.cmds.includes('W'));

const cmd = (c, text) => ({ text, allow: `cmd:${c}`, until: `cmd:${c}`, hl: `[data-cmd="${c}"]` });
const start = (text) => ({ text, allow: 'run', until: 'won', hl: '#btn-run' });
const info = (text, button = 'Weiter') => ({ text, button });

export function tutorial(name, load) {
  if (name === 'loop') {
    return [
      { ...info('Sechs Felder, aber nur 2 Speicherplätze. Dafür gibt es die Schleife.'), enter: () => load(MISSIONS[LOOP_MISSION]) },
      cmd('W', 'Tippe auf „Schleife“.'),
      cmd('F', 'Alles in der Schleife wird wiederholt. Tippe auf „Vor“.'),
      { text: 'Tippe auf die Zahl, bis dort 6× steht.', allow: 'count', until: 'count', done: (n) => n === 6, hl: '.lh' },
      start('Jetzt auf „Start“!'),
      info('Ein Befehl, sechs Schritte. So arbeiten Programmierer!', 'Fertig'),
    ];
  }

  if (name === 'debug') {
    return [
      { ...start('In diesem Programm steckt ein Fehler. Tippe auf „Start“ und schau genau hin.'), until: 'fell', enter: () => load(DEBUG[0]) },
      { text: 'Abgestürzt! Nach zwei Feldern muss ich links abbiegen. Tippe im Programm auf „Rechts“.', allow: 'select', until: 'select', when: (node) => node.c === 'R', hl: '#program [data-c="R"]' },
      cmd('L', 'Tippe jetzt oben auf „Links“. So tauschst du den Befehl aus.'),
      start('Repariert? Probier es mit „Start“.'),
      info('Fehler gefunden und behoben. Gut gemacht!', 'Fertig'),
    ];
  }

  return [
    { ...info('Hallo! Ich bin K-7. Ich mache genau das, was du mir sagst.'), enter: () => load(PRACTICE.straight) },
    info('Siehst du die grüne Energiezelle? Sie ist zwei Felder weit weg.'),
    cmd('F', 'Tippe auf „Vor“.'),
    cmd('F', 'Noch ein Feld. Tippe noch einmal auf „Vor“.'),
    start('Das ist dein Programm. Tippe auf „Start“.'),
    info('Stark! Dein erstes Programm.'),
    { ...cmd('F', 'Jetzt geht es um die Ecke. Erst ein Feld „Vor“.'), enter: () => load(PRACTICE.corner) },
    cmd('L', 'Die Zelle liegt von mir aus links. Tippe auf „Links“.'),
    cmd('F', 'Ich habe mich nur gedreht. Also noch einmal „Vor“.'),
    start('Los: „Start“!'),
    { text: 'Wische mit dem Finger über die Welt. So kannst du sie drehen.', allow: 'orbit', until: 'orbit', button: 'Weiter' },
    { text: 'Falsch getippt? Tippe in deinem Programm auf „Links“.', allow: 'select', until: 'select', when: (node) => node.c === 'L', hl: '#program [data-c="L"]' },
    { text: 'Jetzt auf „Entfernen“.', allow: 'remove', until: 'remove', hl: '#btn-remove' },
    info('Alles klar. Du bist bereit für echte Missionen!', 'Los geht’s'),
  ];
}
