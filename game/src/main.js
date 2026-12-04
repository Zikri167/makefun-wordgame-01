// Spellchain bootstrap: wires state, rendering, input, timer and sound.
//
// A run flows title -> play -> cast celebration -> play ... -> victory or
// game over. The timer ticks here and calls into the state engine when it
// expires. Best score and longest chain persist in localStorage.
//
// Screenshot mode (?shots=1) freezes the timer and exposes a small driver
// API on window.__sc so the four dossier scenes can be staged from real
// game states. Normal play never touches it.

import { legalWords, steeringWords } from "./matrix.js";
import {
  applyHint, applySkip, applyTimeout, continueAfterCast, createRun,
  evaluateInput, submitWord,
} from "./state.js";
import {
  collectElements, renderBest, renderCast, renderEnd, renderPlay,
  renderTimer, showScreen,
} from "./render.js";
import { bindInput, clearInput, focusInput, shakeInput } from "./input.js";
import {
  playCast, playClick, playDrift, playError, playGameOver, playSteer,
  playTick, playVictory, playWild, setSoundEnabled, soundEnabled,
} from "./sound.js";

const params = new URLSearchParams(location.search);
const SHOTS = params.has("shots");
if (SHOTS) document.body.classList.add("shots-mode");

const els = collectElements();
let state = null;
let castTimer = null;

const BEST_KEY = "spellchain-best";
const SOUND_KEY = "spellchain-sound";

function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveBest() {
  if (!state) return;
  const best = loadBest() || { score: 0, chain: 0 };
  best.score = Math.max(best.score, state.score);
  best.chain = Math.max(best.chain, state.chain.length);
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(best));
  } catch {
    // Storage may be unavailable; the run still counts on screen.
  }
  return best;
}

function refresh() {
  if (!state) return;
  const info = evaluateInput(state, els.input.value);
  renderPlay(els, state, info);
}

function showPhase() {
  if (!state) return;
  if (state.phase === "play") {
    showScreen(els, "play");
    refresh();
    focusInput(els);
  } else if (state.phase === "cast") {
    showScreen(els, "cast");
    renderCast(els, state);
    if (!SHOTS) {
      clearTimeout(castTimer);
      castTimer = setTimeout(advanceCast, 3000);
    }
  } else {
    showScreen(els, "end");
    const best = saveBest();
    renderEnd(els, state, best);
    renderBest(els, best);
  }
}

function advanceCast() {
  if (!state || state.phase !== "cast") return;
  continueAfterCast(state);
  clearInput(els);
  showPhase();
}

function startRun(seed) {
  clearTimeout(castTimer);
  state = createRun(seed);
  clearInput(els);
  showPhase();
}

function handleSubmit() {
  if (!state || state.phase !== "play") return;
  const result = submitWord(state, els.input.value);
  if (!result.ok) {
    playError();
    shakeInput(els);
    refresh();
    return;
  }
  clearInput(els);
  if (result.kind === "steer") playSteer(state.combo);
  else if (result.kind === "wild") playWild();
  else playDrift();
  if (result.cast) {
    if (state.phase === "victory") playVictory();
    else playCast();
  }
  showPhase();
}

function handleHint() {
  if (!state || state.phase !== "play") return;
  const result = applyHint(state);
  if (result.ok) {
    playClick();
    if (result.stage === 2) {
      els.input.value = result.word;
    }
  }
  refresh();
  focusInput(els);
}

function handleSkip() {
  if (!state || state.phase !== "play") return;
  const result = applySkip(state);
  if (result.ok) {
    playDrift();
    clearInput(els);
    if (state.phase === "gameover") playGameOver();
    if (result.cast && state.phase === "cast") playCast();
    showPhase();
  }
}

function handleTimeout() {
  const result = applyTimeout(state);
  if (!result.ok) return;
  playError();
  clearInput(els);
  if (result.gameOver) playGameOver();
  showPhase();
}

function toggleSound() {
  setSoundEnabled(!soundEnabled());
  try {
    localStorage.setItem(SOUND_KEY, soundEnabled() ? "on" : "off");
  } catch {
    // ignore storage failures
  }
  document.getElementById("sound-button").textContent = soundEnabled() ? "Sound: on" : "Sound: off";
  if (soundEnabled()) playClick();
}

bindInput(els, {
  onType: () => refresh(),
  onSubmit: handleSubmit,
  onHint: handleHint,
  onSkip: handleSkip,
  onStart: () => { playClick(); startRun((Date.now() % 2147483647) >>> 0); },
  onContinue: advanceCast,
  onToggleSound: toggleSound,
  isPlaying: () => Boolean(state && state.phase === "play"),
});

// Per-word countdown. Frozen in screenshot mode so scenes stay consistent.
// The step is clamped so a backgrounded tab cannot drain the timer in one
// jump, and the last five seconds tick softly.
let lastTick = performance.now();
let lastWholeSecond = -1;
setInterval(() => {
  const now = performance.now();
  const dt = Math.min((now - lastTick) / 1000, 0.25);
  lastTick = now;
  if (SHOTS || !state || state.phase !== "play") return;
  state.timerLeft -= dt;
  if (state.timerLeft <= 0) {
    state.timerLeft = 0;
    lastWholeSecond = -1;
    handleTimeout();
    return;
  }
  const whole = Math.ceil(state.timerLeft);
  if (whole <= 5 && whole !== lastWholeSecond) {
    lastWholeSecond = whole;
    playTick();
  }
  renderTimer(els, state);
}, 100);

// Restore the sound preference and show the title screen.
try {
  if (localStorage.getItem(SOUND_KEY) === "off") setSoundEnabled(false);
} catch {
  // ignore storage failures
}
document.getElementById("sound-button").textContent = soundEnabled() ? "Sound: on" : "Sound: off";
renderBest(els, loadBest());
showScreen(els, "title");

// Screenshot driver: stage real game states for the dossier scenes.
if (SHOTS) {
  window.__sc = {
    start(seed) { startRun(seed); return this.snapshot(); },
    snapshot() {
      return {
        phase: state.phase,
        spell: state.spell,
        spellIndex: state.spellIndex,
        slotIndex: state.slotIndex,
        score: state.score,
        combo: state.combo,
        hearts: state.hearts,
        currentLetter: state.currentLetter,
        chain: state.chain.map((c) => c.word),
        spellsCast: [...state.spellsCast],
      };
    },
    steeringPick() {
      const target = state.slots[state.slotIndex].letter;
      const options = steeringWords(state.currentLetter, target, state.used);
      options.sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
      return options[0] || null;
    },
    legalPick() {
      const options = legalWords(state.currentLetter, state.used);
      options.sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
      return options[0] || null;
    },
    play(word) {
      els.input.value = word;
      handleSubmit();
      return this.snapshot();
    },
    setInput(word) {
      els.input.value = word;
      refresh();
      return this.snapshot();
    },
    setTimer(seconds) {
      state.timerLeft = seconds;
      renderTimer(els, state);
    },
    timeout() { handleTimeout(); return this.snapshot(); },
    continueCast() { advanceCast(); return this.snapshot(); },
    showTitle() { showScreen(els, "title"); },
  };
}
