// Steering matrix for Spellchain.
//
// For every ordered pair of letters we precompute the dictionary words that
// start with the first letter and end with the second. A word "steers" the
// chain when its last letter equals the glowing spell slot, so these lists
// answer the game's central question instantly: from the letter the chain
// is on, which words land on the letter we need?

import { WORDS } from "./dictionary.js";

const byStart = new Map(); // letter -> words starting with it
const byPair = new Map(); // "a>b" -> words starting a, ending b

for (const word of WORDS) {
  const first = word[0];
  const last = word[word.length - 1];
  if (!byStart.has(first)) byStart.set(first, []);
  byStart.get(first).push(word);
  const key = first + ">" + last;
  if (!byPair.has(key)) byPair.set(key, []);
  byPair.get(key).push(word);
}

// Words that start with `from` and land exactly on `to`.
export function steeringWords(from, to, used) {
  const list = byPair.get(from + ">" + to) || [];
  if (!used) return [...list];
  return list.filter((word) => !used.has(word));
}

// How many dictionary words steer from one letter to another, ignoring the
// words already played. Used to prove the curated spell list is solvable.
export function steeringCount(from, to) {
  return (byPair.get(from + ">" + to) || []).length;
}

// Any unused word that may legally continue the chain from `from`.
export function legalWords(from, used) {
  const list = byStart.get(from) || [];
  if (!used) return [...list];
  return list.filter((word) => !used.has(word));
}

// A friendly steering suggestion: prefer short words a player can actually
// recall and type, breaking ties alphabetically so hints are stable.
export function suggestSteeringWord(from, to, used) {
  const options = steeringWords(from, to, used);
  if (options.length === 0) return null;
  options.sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
  return options[0];
}

// How many unused steering words remain from one letter to another. The UI
// uses this to tell the player how open the next slot still is.
export function steeringOptionCount(from, to, used) {
  return steeringWords(from, to, used).length;
}

// Fallback suggestion when no steering word exists: the shortest legal word.
export function suggestLegalWord(from, used) {
  const options = legalWords(from, used);
  if (options.length === 0) return null;
  options.sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
  return options[0];
}
