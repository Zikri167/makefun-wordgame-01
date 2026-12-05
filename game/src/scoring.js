// Scoring for Spellchain v4.
//
// Three kinds of accepted word, three pay bands:
//   steer  lands on the glowing slot: base 40 + 6 per letter, scaled by
//          the combo multiplier earned from consecutive steering hits.
//   wild   fills a wild-echo slot in silver: base 20 + 3 per letter,
//          no multiplier, combo streak preserved but not extended.
//   drift  lands anywhere else: base 8 + 2 per letter, combo resets.
// Every band adds a time bonus of one point per full five seconds left
// on the clock, capped at eight. The warm-up word has no clock and so
// earns no time bonus. Casting a spell pays a flat bonus, and winning
// with hearts to spare pays a small bonus per heart. Every award is
// returned with the arithmetic spelled out so the on-screen numbers
// always reconcile.

export const CAST_BONUS = 75;
export const HEART_BONUS = 20;
export const HINT_COSTS = [15, 40];

export function multiplierForStreak(streak) {
  if (streak <= 1) return 1;
  return 1 + Math.min(streak - 1, 3);
}

export function timeBonusFor(secondsLeft, warmup) {
  if (warmup) return 0;
  const whole = Math.floor(Math.max(0, secondsLeft) / 5);
  return Math.min(8, whole);
}

// Score one accepted word. `streakBefore` is the steering streak going
// into the word; the returned `streakAfter` is the streak leaving it.
export function scoreWord({ kind, word, secondsLeft, warmup, streakBefore }) {
  const len = word.length;
  const timeBonus = timeBonusFor(secondsLeft, warmup);
  let base;
  let multiplier;
  let streakAfter;
  let formula;
  if (kind === "steer") {
    streakAfter = streakBefore + 1;
    multiplier = multiplierForStreak(streakAfter);
    base = 40 + 6 * len;
    formula = `(40 + 6×${len}) ×${multiplier}`;
  } else if (kind === "wild") {
    streakAfter = streakBefore;
    multiplier = 1;
    base = 20 + 3 * len;
    formula = `(20 + 3×${len})`;
  } else {
    streakAfter = 0;
    multiplier = 1;
    base = 8 + 2 * len;
    formula = `(8 + 2×${len})`;
  }
  const total = base * multiplier + timeBonus;
  const timePart = warmup
    ? " + 0 time (warm-up)"
    : ` + ${timeBonus} time`;
  return {
    base,
    multiplier,
    timeBonus,
    total,
    streakAfter,
    line: `${formula}${timePart} = ${total}`,
  };
}

// Earned titles for the recap screen, keyed on steering accuracy first
// and score second so a careful run outranks a lucky one.
export function titleFor({ score, steeringHits, wordsPlayed, victory }) {
  if (!victory) return "Apprentice Scribe";
  const accuracy = wordsPlayed > 0 ? steeringHits / wordsPlayed : 0;
  if (accuracy >= 0.85 && score >= 1400) return "Grand Spellbinder";
  if (accuracy >= 0.7) return "Master of the Chain";
  if (accuracy >= 0.5) return "Runecaller";
  if (accuracy >= 0.3) return "Chain Adept";
  return "Novice Scribe";
}
