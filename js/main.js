// Bedienung: Programm bauen, ausführen, Menü und Tutorials.
import { size, flatten, simulate, parse, newId } from './engine.js';
import { MISSIONS, DEBUG } from './levels.js';
import { createScene } from './scene.js';
import { createCoach } from './coach.js';
import { tutorial, LOOP_MISSION } from './tutorials.js';
import { loadSave, persist, play } from './util.js';

const $ = (selector) => document.querySelector(selector);
const NAMES = { F: '▲ Vor', L: '↺ Links', R: '↻ Rechts', W: '⟳ Schleife' };
const MODES = {
  mission: { title: 'Missionen', word: 'Mission', levels: MISSIONS },
  debug: { title: 'Fehlersuche', word: 'Fehler', levels: DEBUG },
};
const LATER = [
  ['Baumodus', 'Eigene Level bauen', 2],
  ['Schaltzentrale', 'Wenn das passiert, dann …', 3],
  ['Werkstatt', 'K-7 ausrüsten', 4],
];

const save = loadSave();
const state = {
  mode: 'mission', index: 0, level: MISSIONS[0],
  program: [], selected: null, inserting: false, openLoop: null,
  running: false, stepper: null, failed: null, token: 0,
};

let scene = null;
const coach = createCoach({ box: $('#coach'), text: $('#coach-text'), next: $('#coach-next'), skip: $('#coach-skip') });
const sound = (name) => { if (!save.mute) play(name); };
const message = (text) => { $('#msg').textContent = text; };

function gate(action, data) {
  if (coach.allows(action, data)) return true;
  coach.nudge();
  return false;
}

function button(label, onClick, attributes = {}) {
  const el = document.createElement('button');
  el.textContent = label;
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
  el.addEventListener('click', onClick);
  return el;
}

/* ---------- Anzeige ---------- */

function commandButton(node) {
  const classes = ['cmd'];
  if (state.selected === node) classes.push('selected');
  if (state.failed === node.id) classes.push('failed');
  return button(NAMES[node.c], () => select(node), { class: classes.join(' '), 'data-id': node.id, 'data-c': node.c });
}

function loopBox(loop) {
  const open = state.openLoop === loop;
  const box = document.createElement('div');
  box.className = `loop${open ? ' open' : ''}`;
  box.append(button(`⟳ ${loop.n}×`, () => count(loop), { class: 'lh', 'aria-label': 'Anzahl ändern' }));
  box.append(...loop.body.map(commandButton));
  box.append(button(open ? '✔' : '＋', () => toggleLoop(loop), { class: 'mini', 'aria-label': open ? 'Schleife fertig' : 'In die Schleife einfügen' }));
  box.append(button('✕', () => removeNode(loop), { class: 'mini', 'aria-label': 'Schleife löschen' }));
  return box;
}

function render() {
  const { level, mode, index, program, selected, inserting, openLoop, running } = state;
  const info = MODES[mode];
  const practice = !info.levels.includes(level);

  $('#title').textContent = practice ? 'Training' : info.title;
  $('#levels').replaceChildren(...(practice ? [] : info.levels.map((_, i) => {
    const solved = save.done[mode].includes(i);
    return button(solved ? '✓' : String(i + 1), () => openLevel(mode, i), {
      class: `${i === index ? 'on' : ''}${solved ? ' solved' : ''}`, 'aria-label': `${info.word} ${i + 1}`,
    });
  })));
  $('#task').textContent = practice ? level.task : `${info.word} ${index + 1}: ${level.task}`;

  $('#palette').replaceChildren(...[...level.cmds].map((c) =>
    button(NAMES[c], () => add(c), { class: c === 'W' ? 'lh' : 'cmd', 'data-cmd': c })));

  $('#memory').textContent = `Speicher ${size(program)} / ${level.max}`
    + (openLoop && !selected ? ' · Befehle landen in der Schleife' : '');
  $('#program').replaceChildren(...program.map((node) => (node.c === 'W' ? loopBox(node) : commandButton(node))));

  const edit = $('#edit');
  edit.hidden = !selected;
  if (selected) {
    const hint = document.createElement('span');
    hint.textContent = inserting ? 'Befehl antippen: wird davor eingefügt' : 'Befehl antippen: ersetzt den markierten';
    edit.replaceChildren(
      hint,
      button('✕ Entfernen', () => removeNode(selected, true), { id: 'btn-remove' }),
      button('⇤ Davor einfügen', toggleInsert, { class: inserting ? 'on' : '' }),
      button('Fertig', deselect),
    );
  }

  $('#btn-run').textContent = running ? '■ Stopp' : '▶ Start';
  coach.highlight();
}

/* ---------- Programm bearbeiten ---------- */

// Nach jeder Änderung steht K-7 wieder am Start
function changed() {
  state.token += 1;
  state.running = false;
  state.stepper = null;
  state.failed = null;
  scene.reset();
  $('#banner').hidden = true;
  message('');
}

const listOf = (node) => (state.program.includes(node)
  ? state.program
  : state.program.find((n) => n.body?.includes(node)).body);

function add(c) {
  if (state.running || !gate(`cmd:${c}`)) return;
  const { program, selected, inserting, level } = state;
  const node = c === 'W' ? { c, n: 2, body: [], id: newId() } : { c, id: newId() };
  const full = size(program) >= level.max;

  if (selected) {
    const list = listOf(selected);
    const at = list.indexOf(selected);
    if (c === 'W' && (!inserting || list !== program)) return message('Eine Schleife kannst du hier nicht einsetzen.');
    if (inserting) {
      if (full) return message('Speicher voll. Geht es kürzer?');
      list.splice(at, 0, node);
    } else {
      list[at] = node;
    }
  } else {
    if (full) return message('Speicher voll. Geht es kürzer?');
    if (c === 'W' && state.openLoop) return message('Mach die Schleife erst mit ✔ fertig.');
    (state.openLoop ? state.openLoop.body : program).push(node);
  }
  changed();
  if (c === 'W') state.openLoop = node;
  state.selected = null;
  state.inserting = false;
  render();
  coach.did(`cmd:${c}`);
}

function select(node) {
  if (state.running || !gate('select', node)) return;
  state.selected = state.selected === node ? null : node;
  state.inserting = false;
  render();
  coach.did('select', node);
}

function deselect() {
  if (!gate('deselect')) return;
  state.selected = null;
  state.inserting = false;
  render();
}

function toggleInsert() {
  if (!gate('insert')) return;
  state.inserting = !state.inserting;
  render();
}

function removeNode(node) {
  if (state.running || !gate('remove')) return;
  const list = listOf(node);
  list.splice(list.indexOf(node), 1);
  if (state.openLoop === node) state.openLoop = null;
  changed();
  state.selected = null;
  state.inserting = false;
  render();
  coach.did('remove');
}

function count(loop) {
  if (state.running || !gate('count')) return;
  loop.n = loop.n >= 6 ? 2 : loop.n + 1;
  changed();
  render();
  coach.did('count', loop.n);
}

function toggleLoop(loop) {
  if (state.running || !gate('loop')) return;
  state.openLoop = state.openLoop === loop ? null : loop;
  state.selected = null;
  render();
}

function undo() {
  if (state.running || !gate('undo')) return;
  const { program, openLoop } = state;
  if (openLoop?.body.length) openLoop.body.pop();
  else if (program.length) {
    if (program.pop() === openLoop) state.openLoop = null;
  }
  changed();
  state.selected = null;
  render();
}

function restart() {
  if (!gate('restart')) return;
  load(state.level);
}

/* ---------- Ausführen ---------- */

function mark(id) {
  document.querySelectorAll('#program .act').forEach((el) => el.classList.remove('act'));
  const el = $(`#program [data-id="${id}"]`);
  if (el) {
    void el.offsetWidth; // Aufleuchten auch beim selben Befehl neu starten
    el.classList.add('act');
  }
  el?.scrollIntoView({ block: 'nearest' });
}

// Erst leuchtet der Befehl auf, dann bewegt sich K-7, dann eine kurze Pause
const LEAD_MS = 200;
const REST_MS = 150;

async function animate(event) {
  const token = state.token;
  mark(event.id);
  await scene.wait(LEAD_MS);
  if (token !== state.token) return; // inzwischen gestoppt
  if (event.type === 'turn') {
    sound('turn');
    await scene.turn(event.turn);
  } else if (event.type === 'move') {
    sound('move');
    await scene.move(event.to);
    if (event.collect && token === state.token) {
      sound('collect');
      scene.collect(event.collect);
    }
  } else {
    sound('fall');
    await scene.fall(event.to);
  }
  if (token === state.token) await scene.wait(REST_MS);
}

function prepare() {
  if (!flatten(state.program).length) {
    message('Dein Programm ist noch leer.');
    return null;
  }
  changed();
  state.selected = null;
  state.inserting = false;
  state.openLoop = null;
  return simulate(state.level, state.program);
}

async function run() {
  if (state.running) {
    if (!gate('stop')) return;
    changed();
    render();
    return;
  }
  if (!gate('run')) return;
  const outcome = prepare();
  if (!outcome) return;
  const token = state.token;
  state.running = true;
  render();
  await scene.wait(150);
  for (const event of outcome.events) {
    if (token !== state.token) return;
    await animate(event);
  }
  if (token !== state.token) return;
  finish(outcome);
}

async function step() {
  if (state.running || !gate('step')) return;
  if (!state.stepper) {
    const outcome = prepare();
    if (!outcome) return;
    state.stepper = { ...outcome, at: 0 };
    render();
  }
  const { stepper, token } = state;
  state.running = true;
  await animate(stepper.events[stepper.at]);
  if (token !== state.token) return;
  state.running = false;
  stepper.at += 1;
  if (stepper.at >= stepper.events.length) finish(stepper);
}

async function finish({ result, events }) {
  state.running = false;
  state.stepper = null;
  if (result === 'win') {
    const solved = save.done[state.mode];
    const official = MODES[state.mode].levels.includes(state.level);
    if (official && !solved.includes(state.index)) {
      solved.push(state.index);
      persist(save);
    }
    render();
    sound('win');
    const token = state.token;
    await scene.celebrate();
    if (token !== state.token) return;
    if (coach.active) coach.did('won');
    else showBanner();
  } else if (result === 'fall') {
    state.failed = events.at(-1).id;
    render();
    message('Abgestürzt! Beim rot markierten Befehl ging es schief.');
    const token = state.token;
    await scene.wait(500);
    if (token !== state.token) return;
    scene.reset();
    coach.did('fell');
  } else {
    render();
    message('Fast! Es fehlt noch mindestens eine Energiezelle.');
  }
}

function showBanner() {
  const { mode, index } = state;
  const last = index >= MODES[mode].levels.length - 1;
  const title = document.createElement('strong');
  title.textContent = 'Geschafft!';
  $('#banner').replaceChildren(title, last
    ? button('Zur Zentrale', showHome, { class: 'primary' })
    : button('Weiter →', () => openLevel(mode, index + 1), { class: 'primary' }));
  $('#banner').hidden = false;
}

/* ---------- Level, Menü, Tutorials ---------- */

function load(level) {
  state.level = level;
  state.program = level.programm ? parse(level.programm) : [];
  state.selected = null;
  state.inserting = false;
  state.openLoop = null;
  state.token += 1;
  state.running = false;
  state.stepper = null;
  state.failed = null;
  scene.load(level);
  $('#banner').hidden = true;
  message('');
  render();
}

function openLevel(mode, index) {
  coach.stop();
  $('#home').hidden = true;
  state.mode = mode;
  state.index = index;
  load(MODES[mode].levels[index]);
  if (mode === 'mission' && state.level.cmds.includes('W') && !save.tut.loop) startTutorial('loop');
  else if (mode === 'debug' && !save.tut.debug) startTutorial('debug');
}

function startTutorial(name) {
  $('#home').hidden = true;
  if (name !== 'basic') {
    state.mode = name === 'loop' ? 'mission' : 'debug';
    state.index = name === 'loop' ? LOOP_MISSION : 0;
  } else {
    state.mode = 'mission';
    state.index = 0;
  }
  coach.start(tutorial(name, load), (skipped) => {
    save.tut[name] = true;
    persist(save);
    if (name === 'basic') openLevel('mission', 0);
    else if (skipped) load(MODES[state.mode].levels[state.index]);
    else {
      render();
      showBanner();
    }
  });
}

function showHome() {
  coach.stop();
  changed();
  render();
  const tile = (title, text, note, onClick) => {
    const el = button('', onClick || (() => {}), { class: 'tile' });
    el.disabled = !onClick;
    for (const [tag, content] of [['strong', title], ['span', text], ['em', note]]) {
      const part = document.createElement(tag);
      part.textContent = content;
      el.append(part);
    }
    return el;
  };
  const progress = (mode) => `${save.done[mode].length} von ${MODES[mode].levels.length} geschafft`;
  const next = (mode) => Math.max(0, MODES[mode].levels.findIndex((_, i) => !save.done[mode].includes(i)));
  $('#tiles').replaceChildren(
    tile('Missionen', 'Steuere K-7 zur Energie', progress('mission'), () => openLevel('mission', next('mission'))),
    tile('Fehlersuche', 'Repariere kaputte Programme', progress('debug'), () => openLevel('debug', next('debug'))),
    ...LATER.map(([title, text, stage]) => tile(title, text, `🔒 kommt in Stufe ${stage}`)),
  );
  $('#home').hidden = false;
}

function help() {
  coach.stop();
  if (state.mode === 'debug') startTutorial('debug');
  else if (state.level.cmds.includes('W')) startTutorial('loop');
  else startTutorial('basic');
}

function updateSound() {
  $('#btn-sound').textContent = save.mute ? '🔇' : '🔊';
}

/* ---------- Start ---------- */

try {
  scene = createScene($('#c'), { onOrbit: () => coach.did('orbit') });
} catch (error) {
  console.error(error);
  document.body.textContent = 'Dieses Gerät kann die 3D-Ansicht leider nicht darstellen.';
  throw error;
}

$('#btn-run').addEventListener('click', run);
$('#btn-step').addEventListener('click', step);
$('#btn-undo').addEventListener('click', undo);
$('#btn-reset').addEventListener('click', restart);
$('#btn-home').addEventListener('click', showHome);
$('#btn-help').addEventListener('click', help);
$('#btn-intro').addEventListener('click', () => startTutorial('basic'));
$('#btn-cam').addEventListener('click', () => scene.resetView());
$('#btn-sound').addEventListener('click', () => {
  save.mute = !save.mute;
  persist(save);
  updateSound();
});

updateSound();
load(MISSIONS[0]);
if (save.tut.basic) showHome();
else startTutorial('basic');

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
