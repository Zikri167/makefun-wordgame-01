// Run state and rules for Spellchain v4.
//
// The chain sits on a prompt word; the player answers with a word that
// starts with the prompt's last letter. Where the answer lands decides
// everything: land on the glowing spell slot and it ignites gold, land
// elsewhere and the chain drifts on from the new letter with the slot
// still dark. When no unused word can steer to the glowing slot, the
// slot turns into a wild echo that any landing fills in silver, so the
// chain can never lock. A second safety net, the respark, restarts the
// prompt from the last lit slot if a letter's whole opener shelf has
// been used up.
//
// This module is pure logic: no DOM, no timers. The clock lives in
// main.js, which calls timeoutPrompt when a word's time runs out.

import { isDictionaryWord, suggestWords } from "./dictionary.js";
import {
  legalWords,
  openerCount,
  seedWordsFor,
  steeringWords,
} from "./matrix.js";
import {
  CAST_BONUS,
  HEART_BONUS,
  HINT_COSTS,
  multiplierForStreak,
  scoreWord,
} from "./scoring.js";
import { STAGES, drawSpells, mulberry32 } from "./spells.js";

export const MAX_HEARTS = 3;

function normalize(raw) {
  return String(raw || "").trim().toLowerCase();
}

function openSpell(state, spellWord) {
  state.spell = spellWord;
  state.slots = [...spellWord].map((letter, i) => ({
    letter,
    fill: i === 0 ? "gold" : null,
  }));
  state.slotIndex = 1;
  state.currentLetter = spellWord[0];
  const seeds = seedWordsFor(spellWord[0]).filter((w) => !state.used.has(w));
  const shelf = seeds.length > 0 ? seeds : seedWordsFor(spellWord[0]);
  state.promptWord = shelf[Math.floor(state.rng() * shelf.length)];
  state.used.add(state.promptWord);
  state.chain.push({ word: state.promptWord, kind: "seed" });
  resetPrompt(state);
  refreshWild(state);
}

function resetPrompt(state) {
  state.failsOnPrompt = 0;
  state.hintStage = 0;
  state.hintWord = null;
  state.nudgeShown = false;
  state.secondsLeft = STAGES[state.spellIndex].secondsPerWord;
}

function refreshWild(state) {
  const target = state.slots[state.slotIndex]?.letter;
  state.wildActive =
    target !== undefined &&
    steeringWords(state.currentLetter, target, state.used).length === 0;
}

// If the current letter has no unused legal word at all, respark: a
// fresh seed word ending on the last lit slot letter becomes the new
// prompt, so play always continues. Returns true when a respark fired.
function maybeRespark(state) {
  if (legalWords(state.currentLetter, state.used).length > 0) return false;
  const anchor = state.slots[state.slotIndex - 1].letter;
  const seeds = seedWordsFor(anchor).filter((w) => !state.used.has(w));
  const shelf = seeds.length > 0 ? seeds : seedWordsFor(anchor);
  state.promptWord = shelf[Math.floor(state.rng() * shelf.length)];
  state.used.add(state.promptWord);
  state.currentLetter = anchor;
  state.chain.push({ word: state.promptWord, kind: "respark" });
  resetPrompt(state);
  refreshWild(state);
  return true;
}

export function createRun(seed, mode = "normal") {
  const rng = mulberry32(seed);
  const state = {
    seed,
    mode,
    rng,
    phase: "play",
    spellIndex: 0,
    spells: drawSpells(rng),
    spell: "",
    slots: [],
    slotIndex: 1,
    currentLetter: "",
    promptWord: "",
    chain: [],
    used: new Set(),
    hearts: MAX_HEARTS,
    score: 0,
    streak: 0,
    bestStreak: 0,
    warmupPending: true,
    wildActive: false,
    failsOnPrompt: 0,
    hintStage: 0,
    hintWord: null,
    nudgeShown: false,
    secondsLeft: STAGES[0].secondsPerWord,
    lastLine: "",
    lastKind: null,
    stats: {
      wordsPlayed: 0,
      steeringHits: 0,
      drifts: 0,
      wilds: 0,
      longestWord: "",
      casts: [],
    },
  };
  openSpell(state, state.spells[0]);
  return state;
}

export function targetLetter(state) {
  return state.slots[state.slotIndex]?.letter ?? null;
}

// Rank near-miss spellings so the suggestion is the most useful one:
// a word that starts on the chain letter beats one that does not, a
// steering landing beats a drift, then the closest length wins.
function bestSuggestion(state, word) {
  const near = suggestWords(word, 12).filter((w) => !state.used.has(w));
  if (near.length === 0) return null;
  const target = targetLetter(state);
  const rank = (w) => {
    let score = Math.abs(w.length - word.length) * 10;
    if (w[0] !== state.currentLetter) score += 1000;
    if (!state.wildActive && w[w.length - 1] !== target) score += 100;
    return score;
  };
  return near.slice().sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))[0];
}

// Live reading of a draft word for the preview chip and checklist.
export function evaluateDraft(state, raw) {
  const word = normalize(raw);
  const target = targetLetter(state);
  const result = {
    word,
    landing: word.length > 0 ? word[word.length - 1] : null,
    startsOk: false,
    inDict: false,
    fresh: false,
    steering: null,
    suggestion: null,
  };
  if (word.length === 0) return result;
  result.startsOk = word[0] === state.currentLetter;
  result.inDict = /^[a-z]+$/.test(word) && isDictionaryWord(word);
  result.fresh = !state.used.has(word);
  if (!result.inDict && /^[a-z]+$/.test(word)) {
    result.suggestion = bestSuggestion(state, word);
  }
  if (result.startsOk && result.inDict && result.fresh) {
    if (state.wildActive) result.steering = "wild";
    else result.steering = result.landing === target ? "steer" : "drift";
  }
  return result;
}

// Pick the word a hint or nudge will point at: a steering word when one
// exists, otherwise (wild echo) the legal word that leaves the richest
// shelf for the slot after this one.
function pickHintWord(state) {
  const target = targetLetter(state);
  const nextTarget = state.slots[state.slotIndex + 1]?.letter;
  const rank = (w) => {
    const onward = nextTarget
      ? steeringWords(w[w.length - 1], nextTarget, state.used).length
      : 0;
    return -onward * 1000 + w.length * 10 + w.charCodeAt(0) / 1000;
  };
  const steering = steeringWords(state.currentLetter, target, state.used);
  const pool = steering.length > 0 ? steering : legalWords(state.currentLetter, state.used);
  if (pool.length === 0) return null;
  return pool.slice().sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))[0];
}

function openingOf(word) {
  return word.slice(0, Math.min(2, word.length));
}

// Two failed submits on one prompt earn a free nudge: the opening
// letters of a steering word, announced once per prompt.
function maybeNudge(state) {
  if (state.failsOnPrompt < 2 || state.nudgeShown) return null;
  state.nudgeShown = true;
  const word = pickHintWord(state);
  if (!word) return null;
  state.hintWord = word;
  if (state.hintStage < 1) state.hintStage = 1;
  return `Free nudge: a steering word starts with “${openingOf(word)}…”.`;
}

export function submitWord(state, raw) {
  if (state.phase !== "play") return { ok: false, reason: "not-playing" };
  const word = normalize(raw);
  const fail = (reason, message, suggestion = null) => {
    state.failsOnPrompt += 1;
    const nudge = maybeNudge(state);
    return { ok: false, reason, message, suggestion, nudge };
  };
  if (word.length === 0) {
    return fail("empty", "Type a word first — the chain is waiting.");
  }
  if (!/^[a-z]+$/.test(word)) {
    return fail("letters", "Letters only, no spaces or symbols.");
  }
  if (word[0] !== state.currentLetter) {
    return fail(
      "start",
      `Your word must start with ${state.currentLetter.toUpperCase()} — the chain sits on “${state.promptWord}”.`,
    );
  }
  if (!isDictionaryWord(word)) {
    const suggestion = bestSuggestion(state, word);
    return fail(
      "dictionary",
      suggestion
        ? `“${word}” is not in the spellbook. Did you mean “${suggestion}”?`
        : `“${word}” is not in the spellbook dictionary.`,
      suggestion,
    );
  }
  if (state.used.has(word)) {
    return fail("used", `“${word}” already appears in this chain — find a fresh word.`);
  }

  const target = targetLetter(state);
  const landing = word[word.length - 1];
  let kind;
  if (state.wildActive) kind = "wild";
  else kind = landing === target ? "steer" : "drift";

  const scored = scoreWord({
    kind,
    word,
    secondsLeft: state.secondsLeft,
    warmup: state.warmupPending,
    streakBefore: state.streak,
  });
  state.score += scored.total;
  state.streak = scored.streakAfter;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.warmupPending = false;
  state.used.add(word);
  state.chain.push({ word, kind });
  state.promptWord = word;
  state.currentLetter = landing;
  state.stats.wordsPlayed += 1;
  if (word.length > state.stats.longestWord.length) {
    state.stats.longestWord = word;
  }
  if (kind === "steer") state.stats.steeringHits += 1;
  if (kind === "wild") state.stats.wilds += 1;
  if (kind === "drift") state.stats.drifts += 1;

  const kindWord =
    kind === "steer"
      ? `lands on ${landing.toUpperCase()} — slot ignited`
      : kind === "wild"
        ? `wild echo — slot filled in silver`
        : `lands on ${landing.toUpperCase()} — drift, slot stays dark`;
  state.lastLine = `${word} ${kindWord}: ${scored.line} → score ${state.score}`;
  state.lastKind = kind;

  let cast = false;
  if (kind === "steer" || kind === "wild") {
    state.slots[state.slotIndex].fill = kind === "steer" ? "gold" : "silver";
    state.slotIndex += 1;
    if (state.slotIndex >= state.slots.length) {
      cast = true;
      state.score += CAST_BONUS;
      state.stats.casts.push(state.spell);
      state.lastLine += ` · Spell cast bonus +${CAST_BONUS} → score ${state.score}`;
      state.phase = state.spellIndex >= 2 ? "victory-pending" : "cast";
      if (state.phase === "victory-pending") {
        const heartBonus = state.hearts * HEART_BONUS;
        state.score += heartBonus;
        state.lastLine += ` · ${state.hearts} hearts × ${HEART_BONUS} = +${heartBonus} → final score ${state.score}`;
        state.phase = "victory";
      }
    }
  }

  resetPrompt(state);
  let resparked = false;
  if (state.phase === "play") {
    refreshWild(state);
    resparked = maybeRespark(state);
  }
  return { ok: true, kind, word, landing, scored, cast, resparked };
}

// Move from the cast celebration into the next spell.
export function continueAfterCast(state) {
  if (state.phase !== "cast") return false;
  state.spellIndex += 1;
  state.phase = "play";
  openSpell(state, state.spells[state.spellIndex]);
  return true;
}

function loseHeartAndRespark(state, cause) {
  state.hearts -= 1;
  state.streak = 0;
  if (state.hearts <= 0) {
    state.phase = "gameover";
    return { gameover: true, cause };
  }
  const anchor = state.slots[state.slotIndex - 1].letter;
  const seeds = seedWordsFor(anchor).filter((w) => !state.used.has(w));
  const shelf = seeds.length > 0 ? seeds : seedWordsFor(anchor);
  state.promptWord = shelf[Math.floor(state.rng() * shelf.length)];
  state.used.add(state.promptWord);
  state.currentLetter = anchor;
  state.chain.push({ word: state.promptWord, kind: "respark" });
  resetPrompt(state);
  refreshWild(state);
  return { gameover: false, cause };
}

export function skipPrompt(state) {
  if (state.phase !== "play") return { gameover: false, cause: "skip" };
  return loseHeartAndRespark(state, "skip");
}

export function timeoutPrompt(state) {
  if (state.phase !== "play" || state.warmupPending) {
    return { gameover: false, cause: "timeout" };
  }
  return loseHeartAndRespark(state, "timeout");
}

// Two-stage hint: opening letters, then the full word. The cost is
// deducted immediately and reported so the score always reconciles.
export function useHint(state) {
  if (state.phase !== "play") return { ok: false, reason: "not-playing" };
  if (state.hintStage >= 2) return { ok: false, reason: "spent" };
  const word = state.hintWord || pickHintWord(state);
  if (!word) return { ok: false, reason: "none" };
  state.hintWord = word;
  const cost = HINT_COSTS[state.hintStage];
  state.score -= cost;
  state.hintStage += 1;
  const text =
    state.hintStage === 1
      ? `Hint (−${cost}): a steering word starts with “${openingOf(word)}…” → score ${state.score}`
      : `Hint (−${cost}): try “${word}” → score ${state.score}`;
  return { ok: true, cost, stage: state.hintStage, word, text };
}

export function hintButtonLabel(state) {
  if (state.hintStage === 0) return `Hint: opening letters (−${HINT_COSTS[0]})`;
  if (state.hintStage === 1) return `Hint: full word (−${HINT_COSTS[1]})`;
  return "Hint used";
}

export function trickyWarning(state) {
  const count = openerCount(state.currentLetter, state.used);
  const letter = state.currentLetter.toUpperCase();
  if (count <= 30) {
    return `Tricky letter: only ${count} unused spellbook words start with ${letter}. Choose your landing with care.`;
  }
  return "";
}

export function shareText(state) {
  const spells = state.stats.casts
    .map((s) => s.toUpperCase())
    .join(" · ");
  const outcome =
    state.phase === "victory"
      ? `I cast all three spells (${spells})`
      : `I cast ${state.stats.casts.length} of 3 spells`;
  return (
    `Spellchain — ${outcome} with ${state.score} points. ` +
    `Best combo ×${multiplierForStreak(state.bestStreak)}, ` +
    `longest word “${state.stats.longestWord || "—"}”, ` +
    `${state.stats.steeringHits} steering hits in a chain of ${state.chain.length} words. ` +
    `Steer the chain, cast the spell!`
  );
}
