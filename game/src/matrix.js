// Steering matrix: which dictionary words carry the chain from one
// letter to another. Built once at load from the shipped dictionary.
//
// A word "steers" from letter A to letter B when it starts with A and
// ends with B. The game asks this module three questions:
//   - which unused words steer from the current letter to the target?
//   - which unused words are legal at all from the current letter?
//   - which seed words end on a given letter (to open a spell)?

import { WORDS } from "./dictionary.js";

const byStart = new Map(); // letter -> [words]
const byStartEnd = new Map(); // "ab" -> [words]
const byEnd = new Map(); // letter -> [words]

function push(map, key, word) {
  const list = map.get(key);
  if (list) list.push(word);
  else map.set(key, [word]);
}

for (const word of WORDS) {
  const first = word[0];
  const last = word[word.length - 1];
  push(byStart, first, word);
  push(byStartEnd, first + last, word);
  push(byEnd, last, word);
}

function fresh(list, used) {
  if (!list) return [];
  if (!used || used.size === 0) return list.slice();
  return list.filter((w) => !used.has(w));
}

// Unused words that start on `from` and land on `to`.
export function steeringWords(from, to, used) {
  return fresh(byStartEnd.get(from + to), used);
}

export function steeringCount(from, to, used) {
  return steeringWords(from, to, used).length;
}

// Every unused word that may legally follow a chain sitting on `from`.
export function legalWords(from, used) {
  return fresh(byStart.get(from), used);
}

export function openerCount(from, used) {
  return legalWords(from, used).length;
}

// Words that end on `letter`, used to seed a spell whose first slot is
// that letter. Prefer mid-length everyday words so the opening prompt
// reads naturally; fall back to the full list when the shelf is thin.
export function seedWordsFor(letter) {
  const all = byEnd.get(letter) || [];
  const friendly = all.filter((w) => w.length >= 4 && w.length <= 7);
  return friendly.length >= 4 ? friendly : all.slice();
}

// Letters whose opener shelf is thin enough to deserve a warning when
// the chain lands on them.
export const TRICKY_LETTERS = new Set(["x", "z", "q", "j", "k"]);

export function isTrickyLetter(letter, used) {
  return TRICKY_LETTERS.has(letter) || openerCount(letter, used) <= 30;
}
