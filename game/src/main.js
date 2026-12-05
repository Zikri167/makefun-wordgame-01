// Spellchain v4 entry point: screens, input, clock, and effects.
// Rules live in state.js, painting in render.js, tones in sound.js.

import { hashSeed } from "./spells.js";
import {
  continueAfterCast,
  createRun,
  evaluateDraft,
  shareText,
  skipPrompt,
  submitWord,
  timeoutPrompt,
  useHint,
} from "./state.js";
import { titleFor } from "./scoring.js";
import {
  renderCast,
  renderDraft,
  renderEnd,
  renderPlay,
  renderTimer,
  setHintText,
  setMessage,
  showScreen,
} from "./render.js";
import {
  playCast,
  playDrift,
  playHeartLost,
  playInvalid,
  playSteer,
  playVictory,
  playWild,
  setSoundEnabled,
  soundEnabled,
} from "./sound.js";

const el = (id) => document.getElementById(id);
const input = el("word-input");

const BEST_KEY = "spellchain-best";
const DAILY_KEY = "spellchain-daily";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let state = null;
let clockTimer = null;

function todayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Best-score persistence is a nicety; play continues without it.
  }
}

function refreshTitleLines() {
  const best = readJson(BEST_KEY);
  el("best-line").textContent = best
    ? `Best run: ${best.score} points · chain of ${best.chain} · ${best.title} (${best.date})`
    : "No finished run yet — your best score will be kept here.";
  const daily = readJson(DAILY_KEY);
  el("daily-line").textContent =
    daily && daily.date === todayKey()
      ? `Today's Daily Spell (${todayKey()}) is done: ${daily.score} points. Play it again or open a fresh run.`
      : `Daily Spell for ${todayKey()}: the same three spells for everyone today.`;
}

function draft() {
  return evaluateDraft(state, input.value);
}

function paint(justLitIndex = -1) {
  renderPlay(state, draft(), justLitIndex);
}

function stopClock() {
  if (clockTimer) {
    clearInterval(clockTimer);
    clockTimer = null;
  }
}

function startClock() {
  stopClock();
  clockTimer = setInterval(() => {
    if (!state || state.phase !== "play" || state.warmupPending) return;
    state.secondsLeft -= 0.1;
    if (state.secondsLeft <= 0) {
      state.secondsLeft = 0;
      onTimeout();
      return;
    }
    renderTimer(state);
  }, 100);
}

function finishRun() {
  stopClock();
  const victory = state.phase === "victory";
  const rankTitle = titleFor({
    score: state.score,
    steeringHits: state.stats.steeringHits,
    wordsPlayed: state.stats.wordsPlayed,
    victory,
  });
  renderEnd(state, rankTitle, shareText(state));
  const best = readJson(BEST_KEY);
  if (!best || state.score > best.score) {
    writeJson(BEST_KEY, {
      score: state.score,
      chain: state.chain.length,
      title: rankTitle,
      date: todayKey(),
    });
    el("end-best").textContent = "A new best run — saved to this spellbook.";
  } else {
    el("end-best").textContent =
      `Best run so far: ${best.score} points · chain of ${best.chain} · ${best.title} (${best.date})`;
  }
  if (state.mode === "daily") {
    writeJson(DAILY_KEY, { date: todayKey(), score: state.score, victory });
  }
  showScreen("end");
  if (victory) playVictory();
  el("again-button").focus({ preventScroll: true });
}

function onTimeout() {
  const result = timeoutPrompt(state);
  playHeartLost();
  if (result.gameover) {
    setMessage("");
    finishRun();
    return;
  }
  input.value = "";
  setHintText("");
  setMessage(
    `Time! The chain resparks on “${state.promptWord}” — ${state.hearts} ${state.hearts === 1 ? "heart" : "hearts"} left.`,
  );
  paint();
  input.focus();
}

function startRun(seed, mode) {
  state = createRun(seed, mode);
  if (mode === "daily") state.dailyDate = todayKey();
  input.value = "";
  setMessage("");
  setHintText("");
  showScreen("play");
  paint();
  startClock();
  input.focus();
}

function submit() {
  if (!state || state.phase !== "play") return;
  const litBefore = state.slotIndex;
  const result = submitWord(state, input.value);
  if (!result.ok) {
    playInvalid();
    setMessage(result.message);
    if (result.nudge) setHintText(result.nudge);
    paint();
    input.select();
    return;
  }
  input.value = "";
  setHintText("");
  if (result.kind === "steer") playSteer(state.streak);
  else if (result.kind === "wild") playWild();
  else playDrift();
  if (result.resparked) {
    setMessage(
      `That letter's shelf is empty — the chain resparks on “${state.promptWord}” at no cost.`,
      true,
    );
  } else {
    setMessage("", true);
  }
  if (result.cast) {
    playCast();
    if (state.phase === "victory") {
      paint();
      finishRun();
      return;
    }
    renderCast(state);
    showScreen("cast");
    burstConfetti();
    el("cast-continue").focus({ preventScroll: true });
    return;
  }
  paint(result.kind === "drift" ? -1 : litBefore);
  input.focus();
}

// --- Confetti (cast celebration) ---

let confettiFrame = null;

function burstConfetti() {
  if (reducedMotion.matches) return;
  const canvas = el("confetti");
  const panel = canvas.parentElement;
  const rect = panel.getBoundingClientRect();
  canvas.width = Math.max(1, Math.floor(rect.width));
  canvas.height = Math.max(1, Math.floor(rect.height));
  const ctx = canvas.getContext("2d");
  const colors = ["#ffd35c", "#e8a91c", "#57489b", "#c3cede", "#fff3c9"];
  const parts = Array.from({ length: 90 }, () => ({
    x: canvas.width / 2 + (Math.random() - 0.5) * canvas.width * 0.5,
    y: canvas.height * 0.32,
    vx: (Math.random() - 0.5) * 7,
    vy: -Math.random() * 7 - 3,
    size: 4 + Math.random() * 6,
    color: colors[Math.floor(Math.random() * colors.length)],
    spin: Math.random() * Math.PI,
    vspin: (Math.random() - 0.5) * 0.3,
  }));
  const started = performance.now();
  const step = (now) => {
    const t = (now - started) / 1000;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of parts) {
      p.vy += 0.22;
      p.x += p.vx;
      p.y += p.vy;
      p.spin += p.vspin;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.globalAlpha = Math.max(0, 1 - t / 2.4);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
      ctx.restore();
    }
    if (t < 2.4) confettiFrame = requestAnimationFrame(step);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
  if (confettiFrame) cancelAnimationFrame(confettiFrame);
  confettiFrame = requestAnimationFrame(step);
}

// --- Wiring ---

function seedFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("seed");
  if (raw === null || raw === "") return null;
  const numeric = Number(raw);
  return Number.isFinite(numeric) ? numeric >>> 0 : hashSeed(raw);
}

function randomSeed() {
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}

function dailySeed() {
  return hashSeed(`spellchain-daily-${todayKey()}`);
}

el("start-button").addEventListener("click", () => {
  startRun(seedFromUrl() ?? randomSeed(), "normal");
});
el("daily-button").addEventListener("click", () => startRun(dailySeed(), "daily"));
el("end-daily-button").addEventListener("click", () => startRun(dailySeed(), "daily"));
el("again-button").addEventListener("click", () => startRun(randomSeed(), "normal"));

el("submit-button").addEventListener("click", submit);
input.addEventListener("input", () => {
  if (state && state.phase === "play") renderDraft(state, draft());
});
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    submit();
  } else if (event.key === "Escape") {
    event.preventDefault();
    input.value = "";
    if (state && state.phase === "play") renderDraft(state, draft());
  }
});

document.addEventListener("keydown", (event) => {
  if (!state || state.phase !== "play") return;
  const tag = document.activeElement?.tagName;
  if (tag === "TEXTAREA" || tag === "INPUT") return;
  if (event.key.length === 1 && /[a-zA-Z]/.test(event.key)) input.focus();
});

el("hint-button").addEventListener("click", () => {
  if (!state) return;
  const result = useHint(state);
  if (result.ok) {
    setHintText(result.text);
    setMessage("");
    paint();
  }
  input.focus();
});

el("skip-button").addEventListener("click", () => {
  if (!state || state.phase !== "play") return;
  const result = skipPrompt(state);
  playHeartLost();
  if (result.gameover) {
    finishRun();
    return;
  }
  input.value = "";
  setHintText("");
  setMessage(
    `Skipped — the chain resparks on “${state.promptWord}”. ${state.hearts} ${state.hearts === 1 ? "heart" : "hearts"} left.`,
  );
  paint();
  input.focus();
});

el("cast-continue").addEventListener("click", () => {
  if (!state) return;
  continueAfterCast(state);
  input.value = "";
  setMessage("");
  setHintText("");
  showScreen("play");
  paint();
  input.focus();
});

el("copy-button").addEventListener("click", async () => {
  const area = el("share-text");
  const note = el("copy-note");
  try {
    await navigator.clipboard.writeText(area.value);
    note.textContent = "Copied — paste it anywhere.";
  } catch {
    area.select();
    document.execCommand("copy");
    note.textContent = "Copied — paste it anywhere.";
  }
});

const soundButton = el("sound-button");
function paintSoundButton() {
  const on = soundEnabled();
  soundButton.textContent = on ? "Sound: on" : "Sound: off";
  soundButton.setAttribute("aria-pressed", String(on));
}
soundButton.addEventListener("click", () => {
  setSoundEnabled(!soundEnabled());
  paintSoundButton();
  if (soundEnabled()) playSteer(3);
});
paintSoundButton();
refreshTitleLines();
showScreen("title");
