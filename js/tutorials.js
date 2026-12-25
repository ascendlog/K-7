// Die Tutorials: Grundlagen, Schleife, Fehlersuche, Schaltzentrale, Werkstatt, Baumodus.
import { PRACTICE, MISSIONS, DEBUG, RULES, WORKSHOP } from './levels.js';

export const LOOP_MISSION = MISSIONS.findIndex((level) => level.cmds.includes('W'));

const cmd = (c, text) => ({ text, allow: `cmd:${c}`, until: `cmd:${c}`, hl: `[data-cmd="${c}"]` });
const start = (text) => ({ text, allow: 'run', until: 'won', hl: '#btn-run' });
const info = (text, button = 'Weiter') => ({ text, button });

const rule = (cond, act, text) => ({
  text, allow: 'rule', until: 'rule', when: (r) => r.cond === cond && r.act === act, hl: `[data-rule="${cond}:${act}"]`,
});
const tap = (x, y, text) => ({ text, allow: 'paint', until: 'paint', when: (cell) => cell[0] === x && cell[1] === y, mark: [x, y] });

export function tutorial(name, load) {
  if (name === 'rules') {
    return [
      { ...info('Hier fahre ich selbst. Du gibst mir Regeln, und ich halte mich daran.'), enter: () => load(RULES[0]) },
      rule('sonst', 'F', '„Sonst“ ist das, was ich normalerweise tue. Tippe dort auf „Vor“.'),
      start('Eine einzige Regel. Tippe auf „Start“.'),
      info('Siehst du? Ich bin von allein bis zum Ziel gefahren. Jetzt kommt eine Ecke.'),
      { ...rule('sonst', 'F', 'Gib mir wieder „Vor“ bei „Sonst“.'), enter: () => load(RULES[1]) },
      rule('abgrund', 'R', 'Und wenn vor mir ein Abgrund ist? Die Zelle liegt rechts: Tippe dort auf „Rechts“.'),
      start('Los: „Start“!'),
      info('Wenn das passiert, dann mach das. Genau so arbeiten echte Roboter!', 'Fertig'),
    ];
  }

  if (name === 'shop') {
    return [
      { ...info('Willkommen in der Werkstatt! Hier kannst du mich ausrüsten.'), enter: () => load(WORKSHOP[0]) },
      { text: 'Im Weg ist eine Lücke. Tippe auf „Sprungdüse“.', allow: 'tool', until: 'tool', when: (id) => id === 'J', hl: '[data-tool="J"]' },
      cmd('F', 'Jetzt programmieren: erst ein Feld „Vor“.'),
      cmd('J', 'Nun „Sprung“. Damit fliege ich über ein Feld.'),
      cmd('F', 'Und noch einmal „Vor“.'),
      start('Los: „Start“!'),
      info('Es gibt auch Greifer und Laser. Was du wann brauchst, findest du selbst heraus!', 'Fertig'),
    ];
  }

  if (name === 'build') {
    return [
      { ...info('Jetzt bist du der Erfinder: Hier baust du eigene Level.'), enter: load },
      tap(1, 3, '„Platte“ ist schon gewählt. Tippe auf das gelb markierte Feld.'),
      tap(2, 3, 'Noch eine Platte daneben.'),
      { text: 'Wähle jetzt „Energie“.', allow: 'brush', until: 'brush', when: (id) => id === '*', hl: '[data-brush="*"]' },
      tap(3, 3, 'Setz die Energiezelle auf das markierte Feld.'),
      { text: 'Tippe auf „Testen“. Ich prüfe, ob man dein Level schaffen kann.', allow: 'run', until: 'tested', hl: '#btn-run' },
      info('Es ist schaffbar! Jetzt bist du dran: Bau dein eigenes Level.', 'Los geht’s'),
    ];
  }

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
