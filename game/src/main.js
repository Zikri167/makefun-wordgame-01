// Echo Chain main: game state, screen flow, timer, and sound.

import { countStartingWith, isDictionaryWord, pickStartWord, suggestWords } from "./dictionary.js";
import {
  checkWord,
  findExampleWord,
  findRandomExampleWord,
  isRuleSolvable,
  pickRuleForLevel,
  ruleById,
  solutionsFor,
} from "./rules.js";
import { levelForCorrectCount, scoreWord, timerForCorrectCount } from "./scoring.js";
import { checklistHtml, renderEnd, renderPlay, renderStart, scoreLineFor, updateTimerDom } from "./render.js";
import { bindGameInput, focusWordInput } from "./input.js";
import { readShotName, sceneForShot, seededRandom } from "./shots.js";

const root = document.getElementById("game");
const liveRegion = document.getElementById("liveRegion");
const shotName = readShotName(window.location.search);
const random = shotName ? seededRandom(`echo-${shotName}`) : Math.random;

// Daily Challenge: one seeded chain per calendar day, same for everyone.
// The seed comes from the local date, so friends can compare results.
function todayKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

let rng = random;

const state = {
  screen: "start",
  prompt: "",
  chain: [],
  used: new Set(),
  rule: ruleById("any"),
  wordsUntilRuleChange: 3,
  input: "",
  score: 0,
  streak: 0,
  bestStreak: 0,
  hearts: 3,
  correctCount: 0,
  level: 1,
  timeLeft: 15,
  timerTotal: 15,
  hintStage: 0,
  hintText: "",
  failedAttempts: 0,
  exampleWord: "",
  solutionsCount: 0,
  lastSaveWord: "",
  levelUpText: "",
  message: "",
  scoreLine: "",
  floatText: "",
  shaking: false,
  muted: false,
  bestScore: Number(window.localStorage.getItem("echoChainBest") || 0),
  bestChain: Number(window.localStorage.getItem("echoChainBestChain") || 0),
  newBestScore: false,
  newBestChain: false,
  mode: "endless",
  dailyKey: todayKey(),
  celebrate: false,
  copied: false,
  shareLine: "",
  timerId: null,
  lastTick: 0,
  staged: Boolean(shotName),
};

let audioContext = null;

function announce(text) {
  if (liveRegion) liveRegion.textContent = text;
}

function playTone(kind) {
  if (state.muted) return;
  try {
    if (!audioContext) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      audioContext = new AudioCtor();
    }
    // Correct answers climb a pentatonic ladder as the streak grows, so a
    // long chain literally sounds better and better.
    const ladder = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
    const step = ladder[Math.min(state.streak, ladder.length - 1)];
    const notes = {
      correct: [step, Math.round(step * 1.335)],
      wrong: [220, 180],
      click: [520],
      levelup: [523, 659, 784, 1047],
      over: [392, 330, 262],
      tick: [740],
    }[kind] || [440];
    notes.forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.frequency.value = frequency;
      oscillator.type = "sine";
      gain.gain.value = 0.06;
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      const startAt = audioContext.currentTime + index * 0.09;
      oscillator.start(startAt);
      oscillator.stop(startAt + 0.12);
    });
  } catch {
    // Sound is a garnish; a blocked audio context must never stop the game.
  }
}

function currentChecks() {
  return checkWord(state.input, state.prompt, state.rule, state.used, isDictionaryWord).checks;
}

function draw() {
  if (state.screen === "start") {
    renderStart(root, state);
  } else if (state.screen === "end") {
    renderEnd(root, state);
  } else {
    renderPlay(root, state, currentChecks());
    if (!state.staged) focusWordInput();
    else {
      const input = document.getElementById("wordInput");
      if (input) input.blur();
    }
  }
}

function stopTimer() {
  if (state.timerId !== null) {
    window.clearInterval(state.timerId);
    state.timerId = null;
  }
}

function startTimer() {
  stopTimer();
  if (state.staged) return;
  state.lastTick = performance.now();
  state.timerId = window.setInterval(() => {
    const now = performance.now();
    const elapsed = (now - state.lastTick) / 1000;
    state.lastTick = now;
    state.timeLeft = Math.max(0, state.timeLeft - elapsed);
    updateTimerDom(state);
    if (state.timeLeft <= 0) {
      handleTimeout();
    }
  }, 100);
}

// Warm-up: the first two words carry no clock and no rule card, so a new
// player learns the chain itself before the pressure arrives.
const WARMUP_WORDS = 2;

function inWarmup() {
  return state.correctCount < WARMUP_WORDS;
}

function resetTimer() {
  state.timerTotal = timerForCorrectCount(state.correctCount);
  state.timeLeft = state.timerTotal;
  state.hintStage = 0;
  state.hintText = "";
  state.failedAttempts = 0;
  if (inWarmup()) {
    stopTimer();
    return;
  }
  startTimer();
}

function neededLetter() {
  return state.prompt ? state.prompt.slice(-1).toLowerCase() : "a";
}

// Keep the rule card honest: how many words fit right now, and the masked
// shape of one real answer for the current letter.
function refreshExample() {
  const solutions = solutionsFor(neededLetter(), state.rule, state.used);
  state.solutionsCount = solutions.length;
  state.exampleWord = solutions.length > 0
    ? solutions[Math.floor(rng() * solutions.length) % solutions.length]
    : "";
}

function chooseRuleForPrompt() {
  state.level = levelForCorrectCount(state.correctCount);
  state.rule = inWarmup()
    ? ruleById("any")
    : pickRuleForLevel(neededLetter(), state.used, rng(), state.level);
  state.wordsUntilRuleChange = 3;
  refreshExample();
}

function freshPromptWord() {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const word = pickStartWord(rng());
    if (!state.used.has(word)) return word;
  }
  return pickStartWord(rng());
}

function startGame(mode = "endless") {
  playTone("click");
  state.mode = mode;
  state.dailyKey = todayKey();
  state.celebrate = false;
  state.copied = false;
  rng = mode === "daily" ? seededRandom(`echo-daily-${state.dailyKey}`) : random;
  state.screen = "play";
  state.prompt = freshPromptWord();
  state.chain = [state.prompt];
  state.used = new Set([state.prompt]);
  state.input = "";
  state.score = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.hearts = 3;
  state.correctCount = 0;
  state.level = 1;
  state.lastSaveWord = "";
  state.levelUpText = "";
  state.newBestScore = false;
  state.newBestChain = false;
  state.message = mode === "daily"
    ? `Daily Challenge ${state.dailyKey}. Warm-up first: two free words, no clock.`
    : "Warm-up: type a word that starts with the highlighted letter. No clock yet — take your time.";
  state.scoreLine = "";
  state.floatText = "";
  state.shaking = false;
  chooseRuleForPrompt();
  resetTimer();
  announce(`Game started. Prompt word ${state.prompt}.`);
  draw();
}

function endGame() {
  stopTimer();
  state.screen = "end";
  state.celebrate = false;
  state.shareLine = shareText();
  state.streak = 0;
  state.newBestScore = state.score > state.bestScore;
  if (state.newBestScore) {
    state.bestScore = state.score;
    window.localStorage.setItem("echoChainBest", String(state.bestScore));
  }
  const chained = Math.max(0, state.chain.length - 1);
  state.newBestChain = chained > state.bestChain;
  if (state.newBestChain) {
    state.bestChain = chained;
    window.localStorage.setItem("echoChainBestChain", String(state.bestChain));
  }
  playTone("over");
  announce(`Game over. Final score ${state.score}.`);
  draw();
}

function loseHeart(reason, exampleWord) {
  state.hearts -= 1;
  state.streak = 0;
  state.input = "";
  state.floatText = "";
  state.levelUpText = "";
  if (exampleWord) state.lastSaveWord = exampleWord;
  if (state.hearts <= 0) {
    state.message = reason;
    endGame();
    return;
  }
  const nextPrompt = freshPromptWord();
  state.prompt = nextPrompt;
  state.chain.push(nextPrompt);
  state.used.add(nextPrompt);
  chooseRuleForPrompt();
  state.message = exampleWord
    ? `${reason} One word that worked: ${exampleWord}. New prompt: ${nextPrompt}.`
    : `${reason} New prompt: ${nextPrompt}.`;
  state.scoreLine = "";
  resetTimer();
  announce(state.message);
  draw();
}

function handleTimeout() {
  if (state.screen !== "play") return;
  const example = findExampleWord(neededLetter(), state.rule, state.used);
  playTone("wrong");
  loseHeart("Time ran out. You lose a heart.", example);
}

function firstFailedCheck(checks) {
  return checks.find((check) => !check.ok) || null;
}

function failureMessage(check, clean) {
  if (!clean) return "Type a word first, then press Submit.";
  if (check.id === "start") return `That word must start with ${neededLetter().toUpperCase()}.`;
  if (check.id === "dictionary") {
    // Forgiving dictionary: a near-miss spelling gets a helpful nudge.
    const suggestion = suggestWords(clean).find(
      (word) => word[0] === neededLetter() && state.rule.test(word) && !state.used.has(word),
    );
    if (suggestion) return `Close! Did you mean "${suggestion}"?`;
    return "That word is not in the built-in dictionary.";
  }
  if (check.id === "rule") return `That word breaks the rule card: ${state.rule.name}.`;
  if (check.id === "fresh") return "That word was already used in this chain.";
  return "That word does not fit yet. Check the checklist.";
}

function submitWord() {
  if (state.screen !== "play") return;
  const result = checkWord(state.input, state.prompt, state.rule, state.used, isDictionaryWord);
  if (!result.allOk) {
    const failed = firstFailedCheck(result.checks);
    state.failedAttempts += 1;
    state.message = failureMessage(failed, result.clean);
    if (state.failedAttempts >= 2 && state.exampleWord) {
      state.message += ` Psst: ${state.solutionsCount} words fit — one starts with ${state.exampleWord.slice(0, 2).toUpperCase()}…`;
    }
    state.scoreLine = "";
    state.floatText = "";
    state.levelUpText = "";
    state.shaking = true;
    playTone("wrong");
    announce(state.message);
    draw();
    window.setTimeout(() => {
      state.shaking = false;
      const row = document.querySelector(".input-row");
      if (row) row.classList.remove("shake");
    }, 450);
    return;
  }

  const word = result.clean;
  const levelBefore = levelForCorrectCount(state.correctCount);
  const nextStreak = state.streak + 1;
  const breakdown = scoreWord(word, state.timeLeft, nextStreak);
  state.score += breakdown.total;
  state.streak = nextStreak;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.correctCount += 1;
  state.chain.push(word);
  state.used.add(word);
  state.prompt = word;
  state.input = "";
  state.message = `Yes! ${word} joins the chain.`;
  state.scoreLine = scoreLineFor(breakdown);
  state.floatText = `+${breakdown.total}`;
  state.levelUpText = "";
  state.shaking = false;
  playTone("correct");

  const levelAfter = levelForCorrectCount(state.correctCount);
  state.celebrate = false;
  if (levelAfter > levelBefore) {
    if (state.hearts < 3) {
      state.hearts += 1;
      state.levelUpText = `LEVEL ${levelAfter}! +1 heart`;
    } else {
      state.score += 100;
      state.levelUpText = `LEVEL ${levelAfter}! Hearts full: +100 points`;
    }
    state.celebrate = true;
    playTone("levelup");
  }
  const milestones = { 5: "Five in a row — you're on fire!", 10: "Ten straight! Unstoppable.", 15: "Fifteen! The chain sings.", 20: "Twenty in a row — legendary echo!" };
  if (milestones[state.streak]) {
    state.message = `Yes! ${word} joins the chain. ${milestones[state.streak]}`;
    state.celebrate = true;
  }
  if (state.correctCount === WARMUP_WORDS) {
    state.message = `Yes! ${word} joins the chain. Warm-up over — the timer and rule cards start now.`;
  }

  state.wordsUntilRuleChange -= 1;
  if (state.wordsUntilRuleChange <= 0) {
    chooseRuleForPrompt();
    state.message = `Yes! ${word} joins the chain. A new rule card is on the table.`;
  } else if (!isRuleSolvable(neededLetter(), state.rule, state.used)) {
    // The new prompt letter may leave the current card with too few answers.
    chooseRuleForPrompt();
    state.message = `Yes! ${word} joins the chain. The rule card changed to keep the chain solvable.`;
  } else {
    refreshExample();
  }

  const starts = countStartingWith(neededLetter());
  if (starts < 80) {
    state.message += ` Tough letter: only ${starts} dictionary words start with ${neededLetter().toUpperCase()}.`;
  }
  resetTimer();
  announce(state.message);
  draw();
}

// Two-stage hints: first the shape of an answer, then the answer itself.
function useHint() {
  if (state.screen !== "play" || state.hintStage >= 2) return;
  const example = findRandomExampleWord(neededLetter(), state.rule, state.used, rng());
  if (!example) {
    state.message = "No hint is available for this prompt.";
    draw();
    return;
  }
  if (state.hintStage === 0) {
    state.hintStage = 1;
    state.score = Math.max(0, state.score - 15);
    state.hintText = example.slice(0, 2);
    state.message = `Hint: ${state.solutionsCount} words fit. One starts with ${state.hintText.toUpperCase()}… (−15 points)`;
  } else {
    state.hintStage = 2;
    state.score = Math.max(0, state.score - 40);
    state.hintText = example;
    state.message = `Reveal: "${example}" works. Type it before the bar runs out! (−40 points)`;
  }
  playTone("click");
  announce(state.message);
  draw();
}

function skipWord() {
  if (state.screen !== "play") return;
  const example = findExampleWord(neededLetter(), state.rule, state.used);
  playTone("wrong");
  loseHeart("Skipped. You lose a heart.", example);
}

function applyShotScene() {
  const scene = sceneForShot(shotName);
  if (!scene) return false;
  state.screen = scene.screen;
  if (scene.bestScore !== undefined) state.bestScore = scene.bestScore;
  if (scene.bestChain !== undefined) state.bestChain = scene.bestChain;
  if (scene.chain) {
    state.chain = [...scene.chain];
    state.used = new Set(scene.chain);
    state.prompt = scene.prompt;
    state.rule = ruleById(scene.ruleId);
    state.input = scene.input || "";
    state.score = scene.score || 0;
    state.streak = scene.streak || 0;
    state.bestStreak = scene.bestStreak || 0;
    state.hearts = scene.hearts ?? 3;
    state.correctCount = scene.correctCount || 0;
    state.timeLeft = scene.timeLeft ?? 12;
    state.timerTotal = scene.timerTotal ?? 12;
    state.message = scene.message || "";
    state.scoreLine = scene.scoreLine || "";
    state.floatText = scene.floatText || "";
    state.levelUpText = scene.levelUpText || "";
    state.wordsUntilRuleChange = 2;
    state.hintStage = 0;
    state.hintText = "";
    state.failedAttempts = 0;
    state.level = levelForCorrectCount(state.correctCount);
    state.exampleWord = scene.exampleWord || "";
    state.solutionsCount = solutionsFor(neededLetter(), state.rule, state.used).length;
    state.lastSaveWord = scene.lastSaveWord || "";
    state.mode = scene.mode || "endless";
    state.dailyKey = scene.dailyKey || state.dailyKey;
    state.celebrate = Boolean(scene.celebrate);
    state.shareLine = scene.shareLine || "";
    if (scene.bestChain !== undefined) state.bestChain = scene.bestChain;
    state.newBestScore = Boolean(scene.newBestScore);
    state.newBestChain = Boolean(scene.newBestChain);
  }
  if (scene.screen === "end" && scene.score > state.bestScore) {
    state.bestScore = scene.score;
  }
  draw();
  return true;
}

function shareText() {
  const chained = Math.max(0, state.chain.length - 1);
  const level = levelForCorrectCount(state.correctCount);
  const label = state.mode === "daily" ? `Echo Chain Daily ${state.dailyKey}` : "Echo Chain";
  return `${label} — Score ${state.score} · ${chained} words · Level ${level} · Best streak ×${state.bestStreak}. Can you beat my chain?`;
}

async function copyResult() {
  const text = shareText();
  try {
    await navigator.clipboard.writeText(text);
    state.copied = true;
  } catch {
    const box = document.getElementById("shareText");
    if (box) {
      box.select();
      document.execCommand("copy");
      state.copied = true;
    }
  }
  announce("Result copied.");
  draw();
}

bindGameInput({
  onPlay: () => startGame("endless"),
  onDaily: () => startGame("daily"),
  onCopy: copyResult,
  onSubmit: submitWord,
  onHint: useHint,
  onSkip: skipWord,
  onMute: () => {
    state.muted = !state.muted;
    draw();
  },
  onType: (value) => {
    if (state.screen !== "play") return;
    state.input = value;
    const panel = document.querySelector(".check-panel");
    if (panel) {
      panel.innerHTML = `<p class="card-label">Live checklist</p>${checklistHtml(currentChecks(), value.trim().length > 0)}`;
    }
  },
  onClear: () => {
    state.input = "";
    draw();
  },
});

if (!applyShotScene()) {
  draw();
}
