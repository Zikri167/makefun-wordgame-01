// Echo Chain rule cards: each card is a small test a word must pass.

import { WORDS } from "./dictionary.js";

const VOWELS = new Set(["a", "e", "i", "o", "u"]);
const RARE = new Set(["j", "q", "x", "z", "v", "k"]);

function isVowel(letter) {
  return VOWELS.has(letter);
}

function vowelCount(word) {
  let count = 0;
  for (const letter of word) {
    if (isVowel(letter)) count += 1;
  }
  return count;
}

function hasDoubleLetter(word) {
  for (let i = 1; i < word.length; i += 1) {
    if (word[i] === word[i - 1]) return true;
  }
  return false;
}

function allLettersDifferent(word) {
  return new Set(word).size === word.length;
}

function containsAny(word, letters) {
  for (const letter of word) {
    if (letters.has(letter)) return true;
  }
  return false;
}

// Each card has a difficulty tier: level 1 deals tier 1, level 2 adds
// tier 2, and level 3 onward can deal every card in the deck.
function makeRule(id, name, description, example, test, tier = 1) {
  return { id, name, description, example, test, tier };
}

export const RULES = [
  makeRule("any", "Open Chain", "Any dictionary word that fits the chain.", "river", () => true, 1),
  makeRule("double", "Double Trouble", "The word must contain a double letter.", "balloon", hasDoubleLetter, 2),
  makeRule("exact5", "Exactly Five", "The word must be exactly 5 letters long.", "tiger", (w) => w.length === 5, 2),
  makeRule("exact6", "Exactly Six", "The word must be exactly 6 letters long.", "turtle", (w) => w.length === 6, 2),
  makeRule("exact7", "Exactly Seven", "The word must be exactly 7 letters long.", "lantern", (w) => w.length === 7, 3),
  makeRule("exact4", "Short Snap", "The word must be exactly 4 letters long.", "lion", (w) => w.length === 4, 1),
  makeRule("long7", "Long Haul", "The word must be at least 7 letters long.", "elephant", (w) => w.length >= 7, 3),
  makeRule("short5", "Keep It Short", "The word must be at most 5 letters long.", "ocean", (w) => w.length <= 5, 1),
  makeRule("noE", "No E Allowed", "The word must not contain the letter E.", "guitar", (w) => !w.includes("e"), 3),
  makeRule("noA", "No A Allowed", "The word must not contain the letter A.", "tiger", (w) => !w.includes("a"), 2),
  makeRule("endsVowel", "Vowel Landing", "The word must end with a vowel.", "banana", (w) => isVowel(w[w.length - 1]), 1),
  makeRule("endsConsonant", "Firm Finish", "The word must end with a consonant.", "tiger", (w) => !isVowel(w[w.length - 1]), 1),
  makeRule("twoVowels", "Two Vowels", "The word must contain at least 2 vowels.", "ocean", (w) => vowelCount(w) >= 2, 1),
  makeRule("threeVowels", "Vowel Rich", "The word must contain at least 3 vowels.", "banana", (w) => vowelCount(w) >= 3, 2),
  makeRule("rare", "Rare Letter", "The word must contain J, Q, X, Z, V, or K.", "zebra", (w) => containsAny(w, RARE), 3),
  makeRule("hasR", "Find the R", "The word must contain the letter R.", "river", (w) => w.includes("r"), 1),
  makeRule("hasS", "Find the S", "The word must contain the letter S.", "sunset", (w) => w.includes("s"), 1),
  makeRule("hasT", "Find the T", "The word must contain the letter T.", "turtle", (w) => w.includes("t"), 1),
  makeRule("hasN", "Find the N", "The word must contain the letter N.", "banana", (w) => w.includes("n"), 1),
  makeRule("hasL", "Find the L", "The word must contain the letter L.", "lemon", (w) => w.includes("l"), 1),
  makeRule("hasM", "Find the M", "The word must contain the letter M.", "monkey", (w) => w.includes("m"), 1),
  makeRule("hasP", "Find the P", "The word must contain the letter P.", "apple", (w) => w.includes("p"), 1),
  makeRule("hasC", "Find the C", "The word must contain the letter C.", "ocean", (w) => w.includes("c"), 1),
  makeRule("allDifferent", "All Different", "Every letter in the word must be different.", "planet", allLettersDifferent, 2),
  makeRule("consonantBookends", "Consonant Bookends", "The first and last letters must both be consonants.", "tiger", (w) => !isVowel(w[0]) && !isVowel(w[w.length - 1]), 2),
  makeRule("vowelBookends", "Vowel Bookends", "The first and last letters must both be vowels.", "avocado", (w) => isVowel(w[0]) && isVowel(w[w.length - 1]), 3),
];

export function ruleById(id) {
  return RULES.find((rule) => rule.id === id) || RULES[0];
}

export function wordPassesRule(word, rule) {
  const clean = String(word || "").trim().toLowerCase();
  if (!clean) return false;
  return rule.test(clean);
}

export function countSolutions(startLetter, rule, usedWords) {
  const first = String(startLetter || "").toLowerCase();
  let count = 0;
  for (const word of WORDS) {
    if (!word.startsWith(first)) continue;
    if (usedWords && usedWords.has(word)) continue;
    if (rule.test(word)) count += 1;
  }
  return count;
}

export function isRuleSolvable(startLetter, rule, usedWords) {
  return countSolutions(startLetter, rule, usedWords) >= 3;
}

export function solvableRules(startLetter, usedWords) {
  return RULES.filter((rule) => rule.id !== "any" && isRuleSolvable(startLetter, rule, usedWords));
}

export function pickRule(startLetter, usedWords, randomValue) {
  const pool = solvableRules(startLetter, usedWords);
  if (pool.length === 0) return RULES[0];
  const index = Math.floor(Math.abs(randomValue) * pool.length) % pool.length;
  return pool[index];
}

// Level-aware dealing: early levels only draw from the gentler tiers.
export function pickRuleForLevel(startLetter, usedWords, randomValue, level) {
  const maxTier = Math.min(3, Math.max(1, level || 1));
  const pool = solvableRules(startLetter, usedWords).filter((rule) => rule.tier <= maxTier);
  if (pool.length === 0) return pickRule(startLetter, usedWords, randomValue);
  const index = Math.floor(Math.abs(randomValue) * pool.length) % pool.length;
  return pool[index];
}

export function solutionsFor(startLetter, rule, usedWords) {
  const first = String(startLetter || "").toLowerCase();
  return WORDS.filter(
    (word) => word.startsWith(first) && !(usedWords && usedWords.has(word)) && rule.test(word),
  );
}

export function findExampleWord(startLetter, rule, usedWords) {
  const first = String(startLetter || "").toLowerCase();
  for (const word of WORDS) {
    if (!word.startsWith(first)) continue;
    if (usedWords && usedWords.has(word)) continue;
    if (rule.test(word)) return word;
  }
  for (const word of WORDS) {
    if (word.startsWith(first) && !(usedWords && usedWords.has(word))) return word;
  }
  return "";
}

// A random valid word, so hints do not always point at the same answer.
export function findRandomExampleWord(startLetter, rule, usedWords, randomValue) {
  const solutions = solutionsFor(startLetter, rule, usedWords);
  if (solutions.length === 0) return findExampleWord(startLetter, rule, usedWords);
  const index = Math.floor(Math.abs(randomValue) * solutions.length) % solutions.length;
  return solutions[index];
}

// "turtle" -> "t•••e": the shape of a real answer, without giving it away.
export function maskedExampleWord(word) {
  const clean = String(word || "").trim().toLowerCase();
  if (clean.length < 3) return clean;
  if (clean.length === 3) return `${clean[0]}•${clean[2]}`;
  return `${clean[0]}${"•".repeat(clean.length - 2)}${clean[clean.length - 1]}`;
}

export function checkWord(word, promptWord, rule, usedWords, isWord) {
  const clean = String(word || "").trim().toLowerCase();
  const needed = String(promptWord || "").slice(-1).toLowerCase();
  const checks = [
    {
      id: "start",
      label: `Starts with ${needed.toUpperCase()}`,
      ok: clean.length > 0 && clean[0] === needed,
    },
    {
      id: "dictionary",
      label: "In the dictionary",
      ok: clean.length > 0 && isWord(clean),
    },
    {
      id: "rule",
      label: `Fits: ${rule.name}`,
      ok: clean.length > 0 && rule.test(clean),
    },
    {
      id: "fresh",
      label: "Not used yet",
      ok: clean.length > 0 && !(usedWords && usedWords.has(clean)),
    },
  ];
  return { clean, checks, allOk: checks.every((check) => check.ok) };
}
