// Echo Chain scoring: length, rule bonus, time bonus, and combo multiplier.
// Levels rise every 8 correct words; each level trims the per-word timer
// and unlocks harder rule cards (see rules.js).

export const WORDS_PER_LEVEL = 8;

export function levelForCorrectCount(correctCount) {
  return Math.floor(Math.max(0, correctCount) / WORDS_PER_LEVEL) + 1;
}

export function wordsIntoLevel(correctCount) {
  return Math.max(0, correctCount) % WORDS_PER_LEVEL;
}

// Streaks multiply the whole word: x2 from a streak of 3, x3 from 6, x4 from 10.
export function comboForStreak(streakAfterWord) {
  if (streakAfterWord >= 10) return 4;
  if (streakAfterWord >= 6) return 3;
  if (streakAfterWord >= 3) return 2;
  return 1;
}

export function scoreWord(word, secondsLeft, streakAfterWord) {
  const clean = String(word || "").trim().toLowerCase();
  const base = clean.length * 10;
  const ruleBonus = 20;
  const timeBonus = Math.max(0, Math.floor(secondsLeft)) * 2;
  const combo = comboForStreak(streakAfterWord);
  const subtotal = base + ruleBonus + timeBonus;
  const total = subtotal * combo;
  return { base, ruleBonus, timeBonus, combo, subtotal, total };
}

export function describeScore(breakdown) {
  const parts = `${breakdown.base} length  +${breakdown.ruleBonus} rule  +${breakdown.timeBonus} time`;
  if (breakdown.combo > 1) {
    return `(${parts})  x${breakdown.combo} combo  =  +${breakdown.total}`;
  }
  return `${parts}  =  +${breakdown.total}`;
}

const TIERS = [
  { at: 6500, name: "Living Dictionary" },
  { at: 4000, name: "Grand Lexicon" },
  { at: 2500, name: "Echo Master" },
  { at: 1500, name: "Chain Builder" },
  { at: 800, name: "Word Weaver" },
  { at: 300, name: "Word Sprout" },
  { at: 0, name: "First Echo" },
];

export function tierForScore(score) {
  const tier = TIERS.find((entry) => score >= entry.at) || TIERS[TIERS.length - 1];
  return tier.name;
}

// The next title above this score, for the game-over progress bar.
export function nextTierForScore(score) {
  const above = [...TIERS].reverse().find((entry) => entry.at > score);
  if (!above) return null;
  const current = TIERS.find((entry) => score >= entry.at) || TIERS[TIERS.length - 1];
  const span = above.at - current.at;
  const progress = span > 0 ? Math.min(1, Math.max(0, (score - current.at) / span)) : 1;
  return { name: above.name, at: above.at, needed: above.at - score, progress };
}

// Timer: 15s at level 1, minus 0.9s per level, minus a little inside the
// level, never below 6.5s. Level-ups feel faster without turning unfair.
export function timerForCorrectCount(correctCount) {
  const level = levelForCorrectCount(correctCount);
  const into = wordsIntoLevel(correctCount);
  const seconds = Math.max(6.5, 15 - (level - 1) * 0.9 - into * 0.15);
  return Math.round(seconds * 10) / 10;
}
