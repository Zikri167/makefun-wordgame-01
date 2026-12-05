// Spellchain v4 spell catalogue.
//
// A spell is a word shown as a row of rune slots. The first slot starts
// lit; the player steers the chain so each played word lands on the next
// slot letter. Every spell below was audited against the steering matrix
// derived from the shipped dictionary: each adjacent pair of letters in
// the spell has at least four dictionary words that start with the first
// letter of the pair and end with the second, so a steering word always
// exists on a fresh chain. The audit lives in the work-dir test script
// and is re-run before every release.
//
// Stage 1 spells run five to six letters with a generous clock, stage 2
// seven to eight, and stage 3 nine to ten against the shortest clock.

export const STAGES = [
  {
    label: "Spell 1 of 3",
    secondsPerWord: 45,
    spells: [
      "serene", "gentle", "tender", "pledge", "ashen",
      "seeds", "hedge", "sparks", "nettle", "stones",
    ],
  },
  {
    label: "Spell 2 of 3",
    secondsPerWord: 35,
    spells: [
      "mystery", "amethyst", "strength", "blessed", "stormed",
      "serenest", "gentlest", "sweetest", "freshest", "restless",
    ],
  },
  {
    label: "Spell 3 of 3",
    secondsPerWord: 28,
    spells: [
      "strengthen", "sereneness", "gentleness", "tenderness",
      "strengths", "speedster", "sweeteners", "fresheners",
    ],
  },
];

// Small deterministic PRNG (mulberry32) so seeded and daily runs replay
// identically on every machine.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fold an arbitrary string (a date, a shared seed) into a 32-bit seed.
export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  const s = String(text);
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Draw one spell per stage from the seeded stream. The three spells in a
// run are always distinct words.
export function drawSpells(rng) {
  const chosen = [];
  for (const stage of STAGES) {
    let pick = stage.spells[Math.floor(rng() * stage.spells.length)];
    let guard = 0;
    while (chosen.includes(pick) && guard < 40) {
      pick = stage.spells[Math.floor(rng() * stage.spells.length)];
      guard += 1;
    }
    chosen.push(pick);
  }
  return chosen;
}
