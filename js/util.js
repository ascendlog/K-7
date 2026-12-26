// Spielstand (bleibt nur auf diesem Gerät) und Töne.
import { SLOTS } from './build.js';

const KEY = 'k7.save.v1';

export function loadSave() {
  const empty = { done: { mission: [], debug: [], rules: [], shop: [] }, own: Array(SLOTS).fill(null), tut: {}, mute: false };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved) {
      return {
        ...empty, ...saved,
        done: { ...empty.done, ...saved.done },
        own: empty.own.map((_, i) => saved.own?.[i] ?? null),
        tut: { ...saved.tut },
      };
    }
  } catch { /* ohne Speicher weiterspielen */ }
  return empty;
}

export function persist(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch { /* ohne Speicher weiterspielen */ }
}

const TONES = {
  move: [[220, 0.07]],
  turn: [[330, 0.06]],
  collect: [[660, 0.08], [990, 0.12]],
  fall: [[300, 0.12], [200, 0.14], [120, 0.22]],
  win: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25]],
  jump: [[262, 0.07], [392, 0.07], [523, 0.1]],
  bump: [[140, 0.09], [95, 0.16]],
  laser: [[1400, 0.06], [1000, 0.06], [600, 0.12]],
  grab: [[440, 0.06], [587, 0.08]],
  switch: [[392, 0.08], [587, 0.08], [784, 0.14]],
};

let audio;
export function play(name) {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    let time = audio.currentTime;
    for (const [frequency, duration] of TONES[name]) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'triangle';
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.09, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
      osc.connect(gain).connect(audio.destination);
      osc.start(time);
      osc.stop(time + duration);
      time += duration * 0.9;
    }
  } catch { /* Ton ist nicht nötig */ }
}
