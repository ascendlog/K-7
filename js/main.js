// Bedienung: Programme, Regeln und eigene Level, Ausführen, Menü und Tutorials.
import { size, flatten, simulate, simulateRules, parse, newId, canMove, moveNode } from './engine.js';
import { MISSIONS, DEBUG, RULES, WORKSHOP } from './levels.js';
import { GRID, SLOTS, BRUSHES, emptyLevel, paint, check } from './build.js';
import { createScene } from './scene.js';
import { createCoach } from './coach.js';
import { tutorial, LOOP_MISSION } from './tutorials.js';
import { loadSave, persist, play } from './util.js';

const $ = (selector) => document.querySelector(selector);
const NAMES = {
  F: '▲ Vor', L: '↺ Links', R: '↻ Rechts', W: '⟳ Schleife',
  J: '⤴ Sprung', G: '✊ Greifer', Z: '✦ Laser', B: '═ Brücke',
};
const TOOLS = [['J', 'Sprungdüse'], ['G', 'Greifer'], ['Z', 'Laser']];
const CONDITIONS = {
  gelb: '🟨 Auf gelber Platte', blau: '🟦 Auf blauer Platte',
  abgrund: '⚠ Abgrund vorn', sonst: '▶ Sonst',
};
const MODES = {
  mission: { title: 'Missionen', word: 'Mission', levels: MISSIONS },
  debug: { title: 'Fehlersuche', word: 'Fehler', levels: DEBUG },
  build: { title: 'Baumodus', word: 'Mein Level', levels: null },
  rules: { title: 'Schaltzentrale', word: 'Auftrag', levels: RULES },
  shop: { title: 'Werkstatt', word: 'Auftrag', levels: WORKSHOP },
};
const FAILS = {
  fall: 'Abgestürzt!',
  rock: 'Rumms! Da steht ein Felsen.',
  crate: 'Da steht eine Kiste im Weg.',
  jump: 'Direkt vor mir ist etwas zu hoch zum Drüberspringen.',
};
const RESULTS = {
  incomplete: 'Fast! Es fehlt noch mindestens eine Energiezelle.',
  loop: 'Ich drehe mich im Kreis. Ändere eine Regel.',
  idle: 'Ich bleibe stehen: Für diese Lage habe ich keine Regel.',
};

const save = loadSave();
const state = {
  mode: 'mission', index: 0, level: MISSIONS[0],
  program: [], selected: null, inserting: false, openLoop: null,
  rules: {}, tools: '',
  editing: false, scratch: false, draft: null, brush: '#', history: [], best: 0,
  running: false, stepper: null, failed: null, token: 0,
};

let scene = null;
const coach = createCoach({
  box: $('#coach'), text: $('#coach-text'), next: $('#coach-next'), skip: $('#coach-skip'),
  point: (cell) => scene?.point(cell),
});
const sound = (name) => { if (!save.mute) play(name); };
const message = (text) => { $('#msg').textContent = text; };

function gate(action, data) {
  if (coach.allows(action, data)) return true;
  coach.nudge();
  return false;
}

function element(tag, attributes = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
  el.append(...children);
  return el;
}

function button(label, onClick, attributes = {}) {
  const el = element('button', attributes, label);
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
  const box = element('div', { class: `loop${open ? ' open' : ''}` });
  box.append(button(`⟳ ${loop.n}×`, () => count(loop), { class: 'lh', 'aria-label': 'Anzahl ändern' }));
  box.append(...loop.body.map(commandButton));
  box.append(button(open ? '✔' : '＋', () => toggleLoop(loop), { class: 'mini', 'aria-label': open ? 'Schleife fertig' : 'In die Schleife einfügen' }));
  box.append(button('✕', () => removeNode(loop), { class: 'mini', 'aria-label': 'Schleife löschen' }));
  return box;
}

function ruleRow(condition) {
  const actions = ['F', 'L', 'R'];
  if (state.level.map.some((row) => row.includes('='))) actions.push('B');
  const row = element('div', {
    class: `rule${state.failed === condition ? ' failed' : ''}`, 'data-id': condition,
  });
  row.append(element('span', {}, CONDITIONS[condition]));
  row.append(element('div', { class: 'acts' }, ...actions.map((action) => button(
    NAMES[action], () => setRule(condition, action),
    { class: state.rules[condition] === action ? 'on' : '', 'data-rule': `${condition}:${action}` },
  ))));
  return row;
}

const levelCount = (mode) => (mode === 'build' ? SLOTS : MODES[mode].levels.length);

// Kopfzeile: vorheriges Level, Auswahl, nächstes Level
function levelButtons(practice) {
  if (practice) return [];
  const { mode, index } = state;
  const total = levelCount(mode);
  const solved = mode !== 'build' && save.done[mode].includes(index);
  const arrow = (label, to, name) => {
    const el = button(label, () => openLevel(mode, to), { class: 'arrow', 'aria-label': name });
    el.disabled = to < 0 || to >= total;
    return el;
  };
  return [
    arrow('‹', index - 1, 'Zurück'),
    button(`${solved ? '✓ ' : ''}${index + 1} / ${total} ▾`, showPicker, { id: 'btn-pick', class: solved ? 'solved' : '', 'aria-label': 'Level wählen' }),
    arrow('›', index + 1, 'Weiter'),
  ];
}

function showPicker() {
  const { mode, index } = state;
  const build = mode === 'build';
  $('#picker-title').textContent = MODES[mode].title;
  $('#picker-grid').replaceChildren(...Array.from({ length: levelCount(mode) }, (_, i) => {
    const done = build ? !!save.own[i] : save.done[mode].includes(i);
    const note = build ? (done ? 'gebaut' : 'frei') : (done ? '✓' : '');
    const el = button('', () => {
      $('#picker').hidden = true;
      openLevel(mode, i);
    }, { class: `${i === index ? 'on' : ''}${done ? ' solved' : ''}`, 'aria-label': `${MODES[mode].word} ${i + 1}` });
    el.append(element('strong', {}, String(i + 1)), element('small', {}, note));
    return el;
  }));
  $('#picker').hidden = false;
}

function toolButtons() {
  const { mode, level, editing, tools, brush } = state;
  if (mode === 'shop') {
    return [
      element('small', {}, `Steckplätze belegt: ${tools.length} von ${level.steckplaetze}`),
      ...TOOLS.map(([id, name]) => button(name, () => equip(id), { class: tools.includes(id) ? 'on' : '', 'data-tool': id })),
    ];
  }
  if (mode !== 'build') return [];
  if (!editing) return [button('✎ Weiterbauen', backToEditor, { id: 'btn-build' })];
  return BRUSHES.map(([id, name]) => button(name, () => pickBrush(id), { class: brush === id ? 'on' : '', 'data-brush': id }));
}

function task(practice) {
  const { mode, index, level, editing, best } = state;
  if (practice) return level.task;
  if (mode === 'build') {
    if (editing) return 'Wähle unten ein Teil und tippe auf ein Feld. Start noch einmal antippen dreht mich.';
    return `Dein Level! Der kürzeste Weg hat ${best} Schritte. Schaffst du ihn?`;
  }
  return `${MODES[mode].word} ${index + 1}: ${level.task}`;
}

function render() {
  const { level, mode, program, selected, inserting, openLoop, running, editing } = state;
  const rules = mode === 'rules';
  const practice = !!MODES[mode].levels && !MODES[mode].levels.includes(level);

  $('#title').textContent = practice ? 'Training' : MODES[mode].title;
  $('#levels').replaceChildren(...levelButtons(practice));
  $('#task').textContent = task(practice);

  const tools = toolButtons();
  $('#tools').hidden = !tools.length;
  $('#tools').replaceChildren(...tools);

  $('#palette').hidden = rules || editing;
  $('#memory').hidden = rules || editing;
  $('#program').hidden = editing;
  $('#program').classList.toggle('rulebook', rules);

  if (rules) {
    $('#program').replaceChildren(...level.zeilen.map(ruleRow));
  } else if (!editing) {
    const commands = [...level.cmds].filter((c) => !'JGZ'.includes(c) || state.tools.includes(c));
    if (mode === 'shop') commands.push(...state.tools);
    $('#palette').replaceChildren(...commands.map((c) =>
      button(NAMES[c], () => add(c), { class: c === 'W' ? 'lh' : 'cmd', 'data-cmd': c })));
    $('#memory').textContent = `Speicher ${size(program)} / ${level.max}`
      + (openLoop && !selected ? ' · Befehle landen in der Schleife' : '');
    $('#program').replaceChildren(...program.map((node) => (node.c === 'W' ? loopBox(node) : commandButton(node))));
  }

  const edit = $('#edit');
  edit.hidden = !selected;
  if (selected) {
    edit.replaceChildren(
      element('span', {}, inserting
        ? 'Jetzt oben einen Befehl antippen: Er kommt davor.'
        : '◀ ▶ verschiebt. Ein Befehl von oben ersetzt.'),
      moveButton(-1, '◀\uFE0E', 'Nach vorn schieben'),
      moveButton(1, '▶\uFE0E', 'Nach hinten schieben'),
      button('✕ Entfernen', () => removeNode(selected), { id: 'btn-remove' }),
      button('⇤ Davor', toggleInsert, { class: inserting ? 'on' : '', 'aria-label': 'Davor einfügen' }),
      button('Fertig', deselect),
    );
  }
  // Die Leiste unten darf den markierten Befehl nicht verdecken
  $('#panel').style.scrollPaddingBottom = `${$('#footer').offsetHeight}px`;

  $('#btn-run').textContent = editing ? '▶ Testen' : running ? '■ Stopp' : '▶ Start';
  $('#btn-step').hidden = editing;
  $('#btn-undo').hidden = rules;
  $('#btn-reset').textContent = editing ? '↺ Leeren' : '↺ Neu';
  coach.highlight();
}

/* ---------- Programm und Regeln bearbeiten ---------- */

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
  $(`#program [data-id="${node.id}"]`)?.scrollIntoView({ block: 'nearest' });
  coach.did(`cmd:${c}`);
}

function moveButton(step, label, name) {
  const el = button(label, () => shift(step), { class: 'move', 'aria-label': name });
  el.disabled = !canMove(state.program, state.selected, step);
  return el;
}

// Scrollt so, dass der markierte Befehl zu sehen ist
const reveal = () => $('#program .selected')?.scrollIntoView({ block: 'nearest' });

// Markierten Befehl um eine Stelle verschieben
function shift(step) {
  if (state.running || !gate('move')) return;
  if (!moveNode(state.program, state.selected, step)) return;
  changed();
  state.inserting = false;
  render();
  reveal();
}

function select(node) {
  if (state.running || !gate('select', node)) return;
  state.selected = state.selected === node ? null : node;
  state.inserting = false;
  render();
  reveal();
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

function setRule(condition, action) {
  const rule = { cond: condition, act: action };
  if (!gate('rule', rule)) return;
  state.rules[condition] = state.rules[condition] === action ? null : action;
  changed();
  render();
  coach.did('rule', rule);
}

// Werkzeug an- oder abbauen
function equip(id) {
  if (state.running || !gate('tool', id)) return;
  const slots = state.level.steckplaetze;
  if (state.tools.includes(id)) state.tools = state.tools.replace(id, '');
  else if (state.tools.length < slots) state.tools += id;
  else if (slots === 1) state.tools = id;
  else return message('Beide Steckplätze sind belegt. Nimm erst ein Werkzeug ab.');

  // Befehle abgebauter Werkzeuge verschwinden aus dem Programm
  const usable = (n) => !'JGZ'.includes(n.c) || state.tools.includes(n.c);
  state.program = state.program.filter(usable);
  for (const node of state.program) if (node.body) node.body = node.body.filter(usable);
  scene.setTools(state.tools);
  changed();
  state.selected = null;
  state.inserting = false;
  render();
  coach.did('tool', id);
}

function undo() {
  if (state.running || !gate('undo')) return;
  if (state.editing) {
    const previous = state.history.pop();
    if (previous) setDraft(previous);
    return;
  }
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
  if (!state.editing) return load(state.level);
  state.history.push(state.draft);
  setDraft(emptyLevel());
}

/* ---------- Baumodus ---------- */

function resetWork() {
  state.program = [];
  state.selected = null;
  state.inserting = false;
  state.openLoop = null;
  state.rules = {};
  state.token += 1;
  state.running = false;
  state.stepper = null;
  state.failed = null;
  $('#banner').hidden = true;
  message('');
}

function openEditor({ scratch = false, draft } = {}) {
  resetWork();
  state.editing = true;
  state.scratch = scratch;
  state.draft = draft || (!scratch && save.own[state.index]) || emptyLevel();
  state.level = state.draft;
  state.history = [];
  state.brush = '#';
  state.tools = '';
  scene.setTools('');
  scene.load(state.draft, { grid: GRID });
  render();
}

function setDraft(level) {
  state.draft = level;
  state.level = level;
  if (!state.scratch) {
    save.own[state.index] = level;
    persist(save);
  }
  state.token += 1;
  message('');
  scene.load(level, { grid: GRID, keepView: true });
  render();
}

function tapCell(cell) {
  if (!cell || !state.editing || !gate('paint', cell)) return;
  const result = paint(state.draft, cell, state.brush);
  if (!result) return;
  if (result.error) return message(result.error);
  state.history.push(state.draft);
  sound('turn');
  setDraft(result.level);
  coach.did('paint', cell);
}

function pickBrush(id) {
  if (!gate('brush', id)) return;
  state.brush = id;
  render();
  coach.did('brush', id);
}

function testLevel() {
  if (!gate('run')) return;
  const { draft, token } = state;
  message('Ich prüfe dein Level …');
  // Kurz warten, damit der Hinweis zu sehen ist
  setTimeout(() => {
    if (token !== state.token || draft !== state.draft) return;
    const result = check(draft);
    if (result.error) return message(result.error);
    state.editing = false;
    state.best = result.steps;
    load({ ...draft, cmds: 'FLRWJGZ', max: 30 });
    sound('collect');
    coach.did('tested');
  }, 40);
}

function backToEditor() {
  if (!gate('build')) return;
  openEditor({ scratch: state.scratch, draft: state.draft });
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

const ANIMATIONS = {
  turn: (e) => { sound('turn'); return scene.turn(e.turn); },
  move: (e) => { sound('move'); return scene.move(e.to); },
  jump: (e) => { sound('jump'); return scene.jump(e.to); },
  fall: (e) => { sound('fall'); return scene.fall(e.to); },
  bump: (e) => { sound('bump'); return scene.bump(e.to); },
  laser: (e) => { sound('laser'); return scene.laser(e.target, e.hit); },
  grab: (e) => { sound('grab'); return scene.grab(e.target, e.got); },
  place: (e) => { sound('grab'); return scene.place(e.target, e.fill); },
  bridge: (e) => { if (e.already) return null; sound('switch'); return scene.openBridge(); },
};

async function animate(event) {
  const token = state.token;
  mark(event.id);
  await scene.wait(LEAD_MS);
  if (token !== state.token) return; // inzwischen gestoppt
  await ANIMATIONS[event.type](event);
  if (token !== state.token) return;
  if (event.collect) {
    sound('collect');
    scene.collect(event.collect);
  }
  if (event.opens) {
    sound('switch');
    await scene.openBridge();
  }
  if (token === state.token) await scene.wait(REST_MS);
}

function prepare() {
  const rules = state.mode === 'rules';
  const empty = rules ? !Object.values(state.rules).some(Boolean) : !flatten(state.program).length;
  if (empty) {
    message(rules ? 'Gib mir zuerst eine Regel.' : 'Dein Programm ist noch leer.');
    return null;
  }
  changed();
  state.selected = null;
  state.inserting = false;
  state.openLoop = null;
  return rules ? simulateRules(state.level, state.rules) : simulate(state.level, state.program);
}

async function run() {
  if (state.editing) return testLevel();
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
  if (!stepper.events.length) return finish(stepper);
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
    const official = MODES[state.mode].levels?.includes(state.level);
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
  } else if (result === 'fall' || result === 'bump') {
    const last = events.at(-1);
    state.failed = last.id;
    render();
    const where = state.mode === 'rules' ? 'Schau dir die rot markierte Regel an.' : 'Beim rot markierten Befehl ging es schief.';
    message(`${FAILS[last.reason || 'fall']} ${where}`);
    const token = state.token;
    await scene.wait(600);
    if (token !== state.token) return;
    scene.reset();
    coach.did('fell');
  } else {
    render();
    message(RESULTS[result]);
  }
}

function showBanner() {
  const { mode, index } = state;
  let next;
  if (mode === 'build') next = button('Weiterbauen', backToEditor, { class: 'primary' });
  else if (index >= MODES[mode].levels.length - 1) next = button('Zur Zentrale', showHome, { class: 'primary' });
  else next = button('Weiter →', () => openLevel(mode, index + 1), { class: 'primary' });
  $('#banner').replaceChildren(element('strong', {}, 'Geschafft!'), next);
  $('#banner').hidden = false;
}

/* ---------- Level, Menü, Tutorials ---------- */

function load(level) {
  const list = MODES[state.mode].levels;
  if (list?.includes(level)) state.index = list.indexOf(level);
  resetWork();
  state.editing = false;
  state.level = level;
  if (level.programm) state.program = parse(level.programm);
  state.tools = state.mode === 'build' ? 'JGZ' : '';
  scene.setTools(state.tools);
  scene.load(level);
  render();
}

function openLevel(mode, index) {
  coach.stop();
  $('#home').hidden = true;
  state.mode = mode;
  state.index = index;
  if (mode === 'build') {
    openEditor();
    if (!save.tut.build) startTutorial('build');
    return;
  }
  load(MODES[mode].levels[index]);
  const needed = mode === 'mission' ? (state.level.cmds.includes('W') && 'loop') : mode;
  if (needed && !save.tut[needed]) startTutorial(needed);
}

function startTutorial(name) {
  $('#home').hidden = true;
  state.mode = { basic: 'mission', loop: 'mission' }[name] || name;
  const slot = state.index;
  if (name !== 'build') state.index = name === 'loop' ? LOOP_MISSION : 0;
  const prepareLevel = name === 'build' ? () => openEditor({ scratch: true }) : load;

  coach.start(tutorial(name, prepareLevel), (skipped) => {
    save.tut[name] = true;
    persist(save);
    if (name === 'basic') openLevel('mission', 0);
    else if (name === 'build') openLevel('build', slot);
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
    const el = button('', onClick, { class: 'tile' });
    el.append(element('strong', {}, title), element('span', {}, text), element('em', {}, note));
    return el;
  };
  const progress = (mode) => `${save.done[mode].length} von ${MODES[mode].levels.length} geschafft`;
  const open = (mode) => () => openLevel(mode, Math.max(0, MODES[mode].levels.findIndex((_, i) => !save.done[mode].includes(i))));
  const built = save.own.filter(Boolean).length;
  $('#tiles').replaceChildren(
    tile('Missionen', 'Steuere K-7 zur Energie', progress('mission'), open('mission')),
    tile('Fehlersuche', 'Repariere kaputte Programme', progress('debug'), open('debug')),
    tile('Baumodus', 'Bau eigene Level', `${built} von ${SLOTS} Plätzen belegt`, () => openLevel('build', 0)),
    tile('Schaltzentrale', 'Wenn das passiert, dann …', progress('rules'), open('rules')),
    tile('Werkstatt', 'Rüste K-7 aus', progress('shop'), open('shop')),
  );
  $('#home').hidden = false;
}

function help() {
  coach.stop();
  const { mode, level } = state;
  if (mode === 'mission') startTutorial(level.cmds.includes('W') ? 'loop' : 'basic');
  else startTutorial(mode);
}

function updateSound() {
  $('#btn-sound').textContent = save.mute ? '🔇' : '🔊';
}

/* ---------- Start ---------- */

try {
  scene = createScene($('#c'), { onOrbit: () => coach.did('orbit'), onTap: tapCell });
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
$('#btn-close').addEventListener('click', () => { $('#picker').hidden = true; });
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

// Nur für automatische Tests
if (new URLSearchParams(location.search).has('fast')) window.k7 = { scene };

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
