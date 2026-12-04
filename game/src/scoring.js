// Scoring for Spellchain.
//
// Steering hits are the heart of the game, so they pay far more than drift
// plays. Consecutive steering hits build a combo multiplier in steps, and
// answering quickly adds a time bonus. Every award returns its arithmetic so
// the score line can show exactly why points were earned.

export const HINT_COSTS = { opening: 15, full: 40 };

// Combo multiplier steps: first steering hit x1, then x2, x3, capped at x4.
export function comboMultiplier(combo) {
  if (combo <= 1) return 1;
  if (combo === 2) return 2;
  if (combo === 3) return 3;
  return 4;
}

// What the next steering hit would raise the multiplier to, so the HUD can
// promise "one more steer -> x3". Returns null at the cap.
export function nextMultiplier(combo) {
  const current = comboMultiplier(combo);
  const next = comboMultiplier(combo + 1);
  return next > current ? next : null;
}

function timeBonus(timerLeft, timerTotal, scale) {
  if (timerTotal <= 0) return 0;
  return Math.round(scale * Math.max(0, Math.min(1, timerLeft / timerTotal)));
}

// Points for an accepted word. `kind` is "steer", "wild" or "drift".
// Returns the full breakdown: base, multiplier, time bonus and total.
export function scoreWord(kind, word, comboAfter, timerLeft, timerTotal) {
  const len = word.length;
  if (kind === "steer") {
    const base = 40 + 8 * len;
    const mult = comboMultiplier(comboAfter);
    const time = timeBonus(timerLeft, timerTotal, 20);
    return { base, mult, time, total: base * mult + time };
  }
  if (kind === "wild") {
    const base = 20 + 4 * len;
    const time = timeBonus(timerLeft, timerTotal, 10);
    return { base, mult: 1, time, total: base + time };
  }
  const base = 8 + 2 * len;
  const time = timeBonus(timerLeft, timerTotal, 5);
  return { base, mult: 1, time, total: base + time };
}

// Bonus for completing a spell. A heart refill is handled by the caller;
// when hearts are already full the refill converts to these extra points.
export function castBonus(spellWord, heartsFull) {
  return 150 + 25 * spellWord.length + (heartsFull ? 50 : 0);
}

// The title earned on the victory screen, by final score.
export function titleForScore(score) {
  if (score >= 4500) return "Grand Spellbinder";
  if (score >= 3000) return "Spellweaver";
  if (score >= 1500) return "Rune Reader";
  return "Novice Scribe";
}
