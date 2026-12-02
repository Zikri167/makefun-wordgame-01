// Echo Chain main: game state, screen flow, timer, and sound.

import { isDictionaryWord, pickStartWord } from "./dictionary.js";
import { checkWord, findExampleWord, isRuleSolvable, pickRule, ruleById } from "./rules.js";
import { scoreWord, timerForCorrectCount } from "./scoring.js";
import { checklistHtml, renderEnd, renderPlay, renderStart, scoreLineFor, updateTimerDom } from "./render.js";
import { bindGameInput, focusWordInput } from "./input.js";
import { readShotName, sceneForShot, seededRandom } from "./shots.js";

const root = document.getElementById("game");
const liveRegion = document.getElementById("liveRegion");
const shotName = readShotName(window.location.search);
const random = shotName ? seededRandom(`echo-${shotName}`) : Math.random;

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
  timeLeft: 15,
  timerTotal: 15,
  hintUsed: false,
  hintText: "",
  message: "",
  scoreLine: "",
  floatText: "",
  shaking: false,
  muted: false,
  bestScore: Number(window.localStorage.getItem("echoChainBest") || 0),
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
    const notes = {
      correct: [660, 880],
      wrong: [220, 180],
      click: [520],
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

function resetTimer() {
  state.timerTotal = timerForCorrectCount(state.correctCount);
  state.timeLeft = state.timerTotal;
  state.hintUsed = false;
  state.hintText = "";
  startTimer();
}

function neededLetter() {
  return state.prompt ? state.prompt.slice(-1).toLowerCase() : "a";
}

function chooseRuleForPrompt() {
  state.rule = pickRule(neededLetter(), state.used, random());
  state.wordsUntilRuleChange = 3;
}

function freshPromptWord() {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const word = pickStartWord(random());
    if (!state.used.has(word)) return word;
  }
  return pickStartWord(random());
}

function startGame() {
  playTone("click");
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
  state.message = "Type a word that starts with the highlighted letter.";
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
  state.streak = 0;
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
    window.localStorage.setItem("echoChainBest", String(state.bestScore));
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
  if (check.id === "dictionary") return "That word is not in the built-in dictionary.";
  if (check.id === "rule") return `That word breaks the rule card: ${state.rule.name}.`;
  if (check.id === "fresh") return "That word was already used in this chain.";
  return "That word does not fit yet. Check the checklist.";
}

function submitWord() {
  if (state.screen !== "play") return;
  const result = checkWord(state.input, state.prompt, state.rule, state.used, isDictionaryWord);
  if (!result.allOk) {
    const failed = firstFailedCheck(result.checks);
    state.message = failureMessage(failed, result.clean);
    state.scoreLine = "";
    state.floatText = "";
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
  state.shaking = false;
  playTone("correct");

  state.wordsUntilRuleChange -= 1;
  if (state.wordsUntilRuleChange <= 0) {
    chooseRuleForPrompt();
    state.message = `Yes! ${word} joins the chain. A new rule card is on the table.`;
  } else if (!isRuleSolvable(neededLetter(), state.rule, state.used)) {
    // The new prompt letter may leave the current card with too few answers.
    chooseRuleForPrompt();
    state.message = `Yes! ${word} joins the chain. The rule card changed to keep the chain solvable.`;
  }
  resetTimer();
  announce(state.message);
  draw();
}

function useHint() {
  if (state.screen !== "play" || state.hintUsed) return;
  const example = findExampleWord(neededLetter(), state.rule, state.used);
  if (!example) {
    state.message = "No hint is available for this prompt.";
    draw();
    return;
  }
  state.hintUsed = true;
  state.score = Math.max(0, state.score - 15);
  state.hintText = example.slice(0, 2);
  state.message = `Hint: a valid word starts with ${state.hintText.toUpperCase()}… (−15 points)`;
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
    state.wordsUntilRuleChange = 2;
    state.hintUsed = false;
  }
  if (scene.screen === "end" && scene.score > state.bestScore) {
    state.bestScore = scene.score;
  }
  draw();
  return true;
}

bindGameInput({
  onPlay: startGame,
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
