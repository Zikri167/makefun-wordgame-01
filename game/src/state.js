// Spellchain game state: the pure rules engine.
//
// This module knows nothing about the DOM. It owns the run state (spell
// slots, chain, hearts, combo, timer budget, score) and every legal
// transition: submitting a word, timing out, skipping, asking for a hint.
// Rendering and input layers read this state and call these functions.
//
// The solvability contract lives here too. Spells are curated so a steering
// word exists at every slot, but drift plays can still steer the chain onto
// a letter with no unused steering word left. In that case the glowing slot
// becomes a "wild echo": the next accepted word fills it in silver for
// reduced points. And if the chain ever lands on a letter with no legal
// word at all, a rescue seed word restarts the chain. Play can never lock.

import { isDictionaryWord, suggestWords } from "./dictionary.js";
import {
  legalWords, steeringOptionCount, steeringWords, suggestLegalWord, suggestSteeringWord,
} from "./matrix.js";
import { SEED_WORDS, SPELL_POOLS, SPELL_TIMERS } from "./spells.js";
import { HINT_COSTS, castBonus, scoreWord } from "./scoring.js";

// Small deterministic RNG so tests and screenshots can replay exact runs.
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

function pick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

export function createRun(seed) {
  const rng = mulberry32(seed);
  const state = {
    rng,
    phase: "play", // play | cast | victory | gameover
    spellIndex: 0,
    spell: "",
    slots: [], // { letter, status: filled|gold|silver|glow|dark }
    slotIndex: 1,
    chain: [], // { word, kind: seed|steer|drift|wild|assist|rescue }
    used: new Set(),
    currentLetter: "",
    promptWord: "",
    score: 0,
    combo: 0,
    bestCombo: 0,
    hearts: 3,
    timerTotal: SPELL_TIMERS[0],
    timerLeft: SPELL_TIMERS[0],
    failsOnPrompt: 0,
    hintStage: 0, // 0 none, 1 opening letters shown, 2 full word shown
    hintText: "",
    nudgeShown: false,
    wildActive: false,
    message: "",
    lastAward: null, // { word, kind, base, mult, time, total }
    lastCast: null, // { spell, bonus, heartRefilled }
    spellsCast: [],
    longestWord: "",
    wordsPlayed: 0,
  };
  beginSpell(state, 0);
  return state;
}

function beginSpell(state, index) {
  state.spellIndex = index;
  state.spell = pick(state.rng, SPELL_POOLS[index]);
  state.slots = [...state.spell].map((letter, i) => ({
    letter,
    status: i === 0 ? "filled" : i === 1 ? "glow" : "dark",
  }));
  state.slotIndex = 1;
  state.timerTotal = SPELL_TIMERS[index];
  state.timerLeft = state.timerTotal;
  state.failsOnPrompt = 0;
  state.hintStage = 0;
  state.hintText = "";
  state.nudgeShown = false;
  state.lastAward = null;

  const firstLetter = state.spell[0];
  const seeds = (SEED_WORDS[firstLetter] || []).filter((w) => !state.used.has(w));
  const seedWord = seeds.length > 0 ? pick(state.rng, seeds) : suggestLegalWord(firstLetter, state.used);
  if (seedWord) {
    state.used.add(seedWord);
    state.chain.push({ word: seedWord, kind: "seed" });
    state.promptWord = seedWord;
    state.currentLetter = seedWord[seedWord.length - 1];
  }
  refreshWild(state);
  state.message = `Spell ${index + 1} of 3: steer the chain onto each glowing letter.`;
}

export function targetLetter(state) {
  return state.slots[state.slotIndex] ? state.slots[state.slotIndex].letter : "";
}

// Recompute whether the glowing slot is a wild echo, and rescue the chain
// if it somehow has no legal continuation at all.
function refreshWild(state) {
  if (legalWords(state.currentLetter, state.used).length === 0) {
    rescueChain(state);
  }
  const target = targetLetter(state);
  state.wildActive = steeringWords(state.currentLetter, target, state.used).length === 0;
}

function rescueChain(state) {
  // Restart from a seed ending on the last filled slot letter, where the
  // curated spell guarantees steering words exist.
  const anchor = state.slots[state.slotIndex - 1]
    ? state.slots[state.slotIndex - 1].letter
    : state.spell[0];
  const seeds = (SEED_WORDS[anchor] || []).filter((w) => !state.used.has(w));
  const word = seeds.length > 0 ? pick(state.rng, seeds) : suggestLegalWord(anchor, state.used);
  if (!word) return;
  state.used.add(word);
  state.chain.push({ word, kind: "rescue" });
  state.promptWord = word;
  state.currentLetter = word[word.length - 1];
  state.combo = 0;
  state.message = "The chain faded, so a fresh seed word takes its place.";
}

// Live checklist data for the word currently being typed.
export function evaluateInput(state, raw) {
  const word = String(raw || "").trim().toLowerCase();
  const landing = word.length > 0 ? word[word.length - 1] : "";
  const target = targetLetter(state);
  return {
    word,
    startsOk: word.length > 0 && word[0] === state.currentLetter,
    dictOk: word.length >= 3 && isDictionaryWord(word),
    freshOk: word.length > 0 && !state.used.has(word),
    landing,
    steers: landing !== "" && landing === target,
    wild: state.wildActive,
    target,
  };
}

function rejectReason(state, info) {
  if (info.word.length < 3) return "Words need at least three letters.";
  if (!info.startsOk) return `Your word must start with ${state.currentLetter.toUpperCase()}.`;
  if (!info.freshOk) return `"${info.word}" is already in the chain.`;
  if (!info.dictOk) {
    const near = suggestWords(info.word, 1);
    return near.length > 0
      ? `That word is not in the spellbook. Did you mean "${near[0]}"?`
      : "That word is not in the spellbook.";
  }
  return "";
}

// Submit a typed word. Returns a result describing what happened so the UI
// can animate and announce it.
export function submitWord(state, raw) {
  if (state.phase !== "play") return { ok: false, reason: "The run is not in play." };
  const info = evaluateInput(state, raw);
  const reason = rejectReason(state, info);
  if (reason) {
    state.failsOnPrompt += 1;
    state.message = reason;
    if (state.failsOnPrompt >= 2 && !state.nudgeShown) {
      const help = suggestSteeringWord(state.currentLetter, targetLetter(state), state.used)
        || suggestLegalWord(state.currentLetter, state.used);
      if (help) {
        state.nudgeShown = true;
        state.hintText = `Free nudge: a steering word begins "${help.slice(0, 2)}…"`;
      }
    }
    return { ok: false, reason };
  }

  const word = info.word;
  const kind = info.steers ? "steer" : state.wildActive ? "wild" : "drift";
  if (kind === "steer") {
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
  } else if (kind === "drift") {
    state.combo = 0;
  }
  const award = scoreWord(kind, word, state.combo, state.timerLeft, state.timerTotal);
  state.score += award.total;
  state.lastAward = { word, kind, ...award };
  state.used.add(word);
  state.chain.push({ word, kind });
  state.wordsPlayed += 1;
  if (word.length > state.longestWord.length) state.longestWord = word;
  state.promptWord = word;
  state.currentLetter = info.landing;
  state.failsOnPrompt = 0;
  state.hintStage = 0;
  state.hintText = "";
  state.nudgeShown = false;
  state.timerLeft = state.timerTotal;

  let cast = null;
  if (kind === "steer" || kind === "wild") {
    state.slots[state.slotIndex].status = kind === "steer" ? "gold" : "silver";
    state.slotIndex += 1;
    if (state.slotIndex >= state.slots.length) {
      cast = completeSpell(state);
    } else {
      state.slots[state.slotIndex].status = "glow";
    }
  }
  if (!cast) {
    refreshWild(state);
    if (kind === "steer") {
      state.message = `Steering hit! "${word}" ignites the ${info.landing.toUpperCase()} slot.`;
    } else if (kind === "wild") {
      state.message = `Wild echo: "${word}" fills the slot in silver.`;
    } else if (state.wildActive) {
      state.message = `"${word}" drifts to ${info.landing.toUpperCase()}. No steering word remains from here, so the next slot is a wild echo.`;
    } else {
      const open = steeringOptionCount(state.currentLetter, targetLetter(state), state.used);
      state.message = `"${word}" drifts to ${info.landing.toUpperCase()}. The slot stays dark — ${open} word${open === 1 ? "" : "s"} can still steer to ${targetLetter(state).toUpperCase()}.`;
    }
  }
  return { ok: true, kind, award, cast };
}

function completeSpell(state) {
  const heartsFull = state.hearts >= 3;
  const bonus = castBonus(state.spell, heartsFull);
  state.score += bonus;
  if (!heartsFull) state.hearts += 1;
  state.spellsCast.push(state.spell);
  state.lastCast = { spell: state.spell, bonus, heartRefilled: !heartsFull };
  state.phase = state.spellsCast.length >= 3 ? "victory" : "cast";
  state.message = `Spell cast: ${state.spell.toUpperCase()}!`;
  return state.lastCast;
}

// Advance from the celebration into the next spell.
export function continueAfterCast(state) {
  if (state.phase !== "cast") return;
  state.phase = "play";
  beginSpell(state, state.spellIndex + 1);
}

// The per-word timer ran out: lose a heart, keep the same prompt, and get a
// free opening-letters nudge as consolation.
export function applyTimeout(state) {
  if (state.phase !== "play") return { ok: false };
  state.hearts -= 1;
  state.combo = 0;
  state.timerLeft = state.timerTotal;
  state.failsOnPrompt = 0;
  state.hintStage = 0;
  const help = suggestSteeringWord(state.currentLetter, targetLetter(state), state.used)
    || suggestLegalWord(state.currentLetter, state.used);
  state.hintText = help ? `Time! A word that works begins "${help.slice(0, 2)}…"` : "";
  state.nudgeShown = true;
  if (state.hearts <= 0) {
    state.phase = "gameover";
    state.message = "The last heart fades. The spellbook closes.";
  } else {
    state.message = "Out of time — a heart fades, but the chain holds.";
  }
  return { ok: true, gameOver: state.phase === "gameover" };
}

// Deliberate skip: lose a heart and let the spellbook play a word for you.
// A steering word fills the slot in silver; otherwise the chain drifts.
export function applySkip(state) {
  if (state.phase !== "play") return { ok: false };
  state.hearts -= 1;
  state.combo = 0;
  const steering = suggestSteeringWord(state.currentLetter, targetLetter(state), state.used);
  const played = steering || suggestLegalWord(state.currentLetter, state.used);
  if (played) {
    state.used.add(played);
    state.chain.push({ word: played, kind: "assist" });
    state.promptWord = played;
    state.currentLetter = played[played.length - 1];
    state.wordsPlayed += 1;
    if (steering) {
      state.slots[state.slotIndex].status = "silver";
      state.slotIndex += 1;
      if (state.slotIndex >= state.slots.length) {
        completeSpell(state);
        return { ok: true, played, cast: true };
      }
      state.slots[state.slotIndex].status = "glow";
    }
  }
  state.timerLeft = state.timerTotal;
  state.failsOnPrompt = 0;
  state.hintStage = 0;
  state.hintText = "";
  state.nudgeShown = false;
  state.lastAward = null;
  if (state.hearts <= 0) {
    state.phase = "gameover";
    state.message = "The last heart fades. The spellbook closes.";
  } else {
    refreshWild(state);
    state.message = played
      ? `Skipped: the spellbook plays "${played}" for you.`
      : "Skipped.";
  }
  return { ok: true, played, gameOver: state.phase === "gameover" };
}

// Two hint stages: opening letters, then the full steering word. Each shows
// its cost on the button and deducts it from the score.
export function applyHint(state) {
  if (state.phase !== "play" || state.hintStage >= 2) return { ok: false };
  const help = suggestSteeringWord(state.currentLetter, targetLetter(state), state.used)
    || suggestLegalWord(state.currentLetter, state.used);
  if (!help) return { ok: false };
  state.hintStage += 1;
  const cost = state.hintStage === 1 ? HINT_COSTS.opening : HINT_COSTS.full;
  state.score = Math.max(0, state.score - cost);
  state.hintText = state.hintStage === 1
    ? `Hint (−${cost}): a steering word begins "${help.slice(0, 2)}…"`
    : `Hint (−${cost}): play "${help}".`;
  state.message = state.hintText;
  return { ok: true, stage: state.hintStage, cost, word: help };
}
