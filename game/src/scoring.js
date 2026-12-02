// Echo Chain scoring: length, rule bonus, time bonus, and streak bonus.

export function scoreWord(word, secondsLeft, streakAfterWord) {
  const clean = String(word || "").trim().toLowerCase();
  const base = clean.length * 10;
  const ruleBonus = 20;
  const timeBonus = Math.max(0, Math.floor(secondsLeft)) * 2;
  const streakBonus = streakAfterWord > 0 && streakAfterWord % 5 === 0 ? 50 : 0;
  const total = base + ruleBonus + timeBonus + streakBonus;
  return { base, ruleBonus, timeBonus, streakBonus, total };
}

export function describeScore(breakdown) {
  const parts = [
    `${breakdown.base} length`,
    `+${breakdown.ruleBonus} rule`,
    `+${breakdown.timeBonus} time`,
  ];
  if (breakdown.streakBonus > 0) {
    parts.push(`+${breakdown.streakBonus} streak`);
  }
  return `${parts.join("  ")}  =  +${breakdown.total}`;
}

export function tierForScore(score) {
  if (score >= 1200) return "Grand Lexicon";
  if (score >= 800) return "Echo Master";
  if (score >= 500) return "Chain Builder";
  if (score >= 250) return "Word Weaver";
  if (score >= 100) return "Word Sprout";
  return "First Echo";
}

export function timerForCorrectCount(correctCount) {
  const seconds = Math.max(7, 15 - correctCount * 0.3);
  return Math.round(seconds * 10) / 10;
}
