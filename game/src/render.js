// Echo Chain rendering: start, play, checklist, chain strip, and summary.

import {
  WORDS_PER_LEVEL,
  comboForStreak,
  describeScore,
  levelForCorrectCount,
  nextTierForScore,
  tierForScore,
  wordsIntoLevel,
} from "./scoring.js";
import { maskedExampleWord } from "./rules.js";

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Each tile carries its own arrow, so a wrapped row never leaves an
// arrow dangling at the end of a line.
export function wordTiles(words, highlightLast) {
  return words
    .map((word, index) => {
      const isLast = highlightLast && index === words.length - 1;
      const arrow = index < words.length - 1
        ? '<span class="tile-arrow" aria-hidden="true">→</span>'
        : "";
      return `<span class="tile-unit"><span class="tile${isLast ? " tile-current" : ""}">${escapeHtml(word)}</span>${arrow}</span>`;
    })
    .join("");
}

export function promptHtml(promptWord) {
  const word = String(promptWord || "");
  if (!word) return "";
  const head = escapeHtml(word.slice(0, -1));
  const tail = escapeHtml(word.slice(-1));
  return `${head}<span class="prompt-tail">${tail}</span>`;
}

export function heartsHtml(hearts) {
  let out = "";
  for (let i = 0; i < 3; i += 1) {
    out += `<span class="heart${i < hearts ? " heart-on" : " heart-off"}" aria-hidden="true">♥</span>`;
  }
  return `<span class="hearts" role="img" aria-label="${hearts} hearts left">${out}</span>`;
}

export function checklistHtml(checks, hasInput = true) {
  const items = checks
    .map((check) => {
      if (!hasInput) {
        return `<li class="check check-idle"><span class="check-mark" aria-hidden="true">–</span><span>${escapeHtml(check.label)}</span></li>`;
      }
      const mark = check.ok ? "✓" : "✗";
      const cls = check.ok ? "check-ok" : "check-no";
      return `<li class="check ${cls}"><span class="check-mark" aria-hidden="true">${mark}</span><span>${escapeHtml(check.label)}</span></li>`;
    })
    .join("");
  return `<ul class="checklist">${items}</ul>`;
}

export function renderStart(root, state) {
  root.innerHTML = `
    <section class="screen start-screen">
      <p class="eyebrow">A last-letter word chain with a twist</p>
      <h1 class="game-title">Echo Chain</h1>
      <p class="tagline">Each new word starts with the last letter of the word before it.</p>
      <div class="mini-chain demo-chain" aria-label="Example chain">${wordTiles(["apple", "elephant", "tiger"], false)}</div>
      <p class="mini-note">apple ends in <strong>E</strong> → <strong>e</strong>lephant ends in <strong>T</strong> → <strong>t</strong>iger. That's the whole game — then rule cards, combos and levels pile on.</p>
      <div class="howto panel">
        <ol class="howto-list howto-short">
          <li><strong>Type a word</strong> starting with the highlighted letter. The live checklist checks you as you type.</li>
          <li><strong>Warm-up first:</strong> two free words with no clock, then the timer and rule cards arrive.</li>
          <li><strong>Streaks multiply</strong> your score up to x4. Level up every 8 words; 3 hearts keep you alive.</li>
        </ol>
      </div>
      <div class="start-buttons">
        <button type="button" class="btn btn-play" data-action="play">Play</button>
        <button type="button" class="btn btn-daily" data-action="daily">Daily Challenge · ${escapeHtml(state.dailyKey)}</button>
      </div>
      <p class="mini-note">The Daily Challenge deals everyone the same chain today — compare scores with friends.</p>
      <p class="best-line">Best score: <strong>${state.bestScore}</strong> · Longest chain: <strong>${state.bestChain} words</strong></p>
    </section>`;
}

function confettiHtml() {
  const colors = ["#ff6b57", "#ffb703", "#2a9d8f", "#4361ee", "#ef476f"];
  let pieces = "";
  for (let i = 0; i < 28; i += 1) {
    const left = (i * 37) % 100;
    const delay = ((i * 53) % 40) / 100;
    const spin = 360 + ((i * 71) % 360);
    pieces += `<span class="confetti-piece" style="left:${left}%;background:${colors[i % colors.length]};animation-delay:${delay}s;--spin:${spin}deg"></span>`;
  }
  return `<div class="confetti-layer" aria-hidden="true">${pieces}</div>`;
}

export function renderPlay(root, state, checks) {
  const timerPct = state.timerTotal > 0 ? Math.max(0, Math.min(100, (state.timeLeft / state.timerTotal) * 100)) : 0;
  const timerClass = timerPct <= 25 ? "timer-low" : timerPct <= 55 ? "timer-mid" : "timer-ok";
  const needed = state.prompt ? state.prompt.slice(-1).toUpperCase() : "?";
  const level = levelForCorrectCount(state.correctCount);
  const intoLevel = wordsIntoLevel(state.correctCount);
  const levelPct = Math.round((intoLevel / WORDS_PER_LEVEL) * 100);
  const combo = comboForStreak(state.streak);
  const hintLabel = state.hintStage === 0 ? "Hint −15" : state.hintStage === 1 ? "Reveal −40" : "Hint used";
  const warmup = state.correctCount < 2;
  root.innerHTML = `
    <section class="screen play-screen">
      ${state.celebrate ? confettiHtml() : ""}
      ${state.mode === "daily" ? `<p class="daily-badge">Daily Challenge · ${escapeHtml(state.dailyKey)}</p>` : ""}
      <header class="topbar">
        <div class="stat"><span class="stat-label">Score</span><span class="stat-value" id="scoreValue">${state.score}</span></div>
        <div class="stat stat-level"><span class="stat-label">Level</span><span class="stat-value">${level}</span></div>
        <div class="stat${combo > 1 ? " stat-hot" : ""}"><span class="stat-label">${combo > 1 ? "Combo" : "Streak"}</span><span class="stat-value">${state.streak >= 5 ? '<span class="flame" aria-hidden="true">🔥</span> ' : ""}${combo > 1 ? `x${combo}` : `×${state.streak}`}</span></div>
        <div class="stat stat-hearts"><span class="stat-label">Hearts</span>${heartsHtml(state.hearts)}</div>
        <button type="button" class="btn btn-small" data-action="mute" aria-label="Toggle sound">${state.muted ? "Sound: Off" : "Sound: On"}</button>
      </header>
      <div class="level-wrap" aria-hidden="true"><div class="level-bar" style="width:${levelPct}%"></div></div>
      <p class="level-text">Level ${level} · ${intoLevel}/${WORDS_PER_LEVEL} words to Level ${level + 1}${state.streak >= 3 ? ` · streak ×${state.streak}` : ""}</p>
      ${warmup
        ? `<p class="warmup-banner">Warm-up ${state.correctCount + 1} of 2 — no timer, no rule card. Just chain the letters!</p>`
        : `<div class="timer-wrap" aria-hidden="true"><div class="timer-bar ${timerClass}" id="timerBar" style="width:${timerPct}%"></div></div>
      <p class="timer-text"><span id="timerText">${state.timeLeft.toFixed(1)}</span>s left · next word starts with <strong>${needed}</strong></p>`}
      <div class="play-grid">
        <div class="prompt-card panel">
          <p class="card-label">Prompt word</p>
          <p class="prompt-word">${promptHtml(state.prompt)}</p>
          <p class="prompt-hint">Your word must start with <strong class="needed-letter">${needed}</strong></p>
          <div class="input-row${state.shaking ? " shake" : ""}">
            <label class="sr-only" for="wordInput">Your next word</label>
            <input id="wordInput" class="word-input" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Type a word starting with ${needed}…" value="${escapeHtml(state.input)}" />
          </div>
          <div class="button-row">
            <button type="button" class="btn btn-submit" data-action="submit">Submit</button>
            <button type="button" class="btn btn-hint" data-action="hint" ${state.hintStage >= 2 ? "disabled" : ""}>${hintLabel}</button>
            <button type="button" class="btn btn-skip" data-action="skip">Skip ♥</button>
          </div>
          ${state.levelUpText ? `<p class="level-up">${escapeHtml(state.levelUpText)}</p>` : ""}
          <p class="message" role="status">${escapeHtml(state.message)}</p>
          ${state.scoreLine ? `<p class="score-line">${escapeHtml(state.scoreLine)}</p>` : ""}
          ${state.floatText ? `<p class="float-score">${escapeHtml(state.floatText)}</p>` : ""}
        </div>
        <aside class="side-column">
          <div class="rule-card panel">
            <p class="card-label">Rule card · Level ${level} deck</p>
            <h2 class="rule-name">${escapeHtml(state.rule.name)}</h2>
            <p class="rule-desc">${escapeHtml(state.rule.description)}</p>
            <p class="rule-example">One answer looks like: <strong>${escapeHtml(state.exampleWord ? maskedExampleWord(state.exampleWord) : state.rule.example)}</strong></p>
            <p class="rule-count">About <strong>${state.solutionsCount}</strong> dictionary words fit right now</p>
            <p class="rule-next">New card in ${state.wordsUntilRuleChange} correct word${state.wordsUntilRuleChange === 1 ? "" : "s"}</p>
          </div>
          <div class="check-panel panel">
            <p class="card-label">Live checklist</p>
            ${checklistHtml(checks, state.input.trim().length > 0)}
          </div>
        </aside>
      </div>
      <div class="chain-strip panel">
        <p class="card-label">Your chain (${state.chain.length} words)</p>
        <div class="chain-tiles">${wordTiles(state.chain, true)}</div>
      </div>
    </section>`;
}

export function renderEnd(root, state) {
  const longest = state.chain.reduce((best, word) => (word.length > best.length ? word : best), "");
  const tier = tierForScore(state.score);
  const nextTier = nextTierForScore(state.score);
  const level = levelForCorrectCount(state.correctCount);
  const records = [
    state.newBestScore ? "New best score!" : "",
    state.newBestChain ? "Longest chain yet!" : "",
  ].filter(Boolean).join(" ");
  root.innerHTML = `
    <section class="screen end-screen">
      <p class="eyebrow">The echo fades…</p>
      <h1 class="end-title">Game Over</h1>
      <p class="tier-line">Your title: <strong class="tier-name">${escapeHtml(tier)}</strong>${records ? ` <span class="record-badge">${escapeHtml(records)}</span>` : ""}</p>
      ${nextTier ? `<div class="tier-progress panel"><p class="tier-next">Next title: <strong>${escapeHtml(nextTier.name)}</strong> — ${nextTier.needed} points away</p><div class="tier-wrap" aria-hidden="true"><div class="tier-bar" style="width:${Math.round(nextTier.progress * 100)}%"></div></div></div>` : `<p class="tier-next">You hold the highest title in the game.</p>`}
      <div class="summary-grid">
        <div class="summary-card panel"><span class="stat-label">Final score</span><span class="summary-value">${state.score}</span></div>
        <div class="summary-card panel"><span class="stat-label">Words chained</span><span class="summary-value">${Math.max(0, state.chain.length - 1)}</span></div>
        <div class="summary-card panel"><span class="stat-label">Level reached</span><span class="summary-value">${level}</span></div>
        <div class="summary-card panel"><span class="stat-label">Best streak</span><span class="summary-value">×${state.bestStreak}</span></div>
      </div>
      <p class="longest-line">Longest word: <strong>${escapeHtml(longest || "—")}</strong>${state.lastSaveWord ? ` · One word that would have saved you: <strong>${escapeHtml(state.lastSaveWord)}</strong>` : ""}</p>
      <div class="chain-strip panel end-chain">
        <p class="card-label">Your full chain</p>
        <div class="chain-tiles">${wordTiles(state.chain, false)}</div>
      </div>
      <p class="best-line">Best score: <strong>${state.bestScore}</strong> · Longest chain: <strong>${state.bestChain} words</strong></p>
      ${state.shareLine ? `<div class="share-card panel"><p class="card-label">${state.mode === "daily" ? `Daily Challenge · ${escapeHtml(state.dailyKey)}` : "Share your run"}</p><input id="shareText" class="share-text" type="text" readonly value="${escapeHtml(state.shareLine)}" /><button type="button" class="btn btn-daily" data-action="copy">${state.copied ? "Copied!" : "Copy result"}</button></div>` : ""}
      <div class="start-buttons">
        <button type="button" class="btn btn-play" data-action="play">Play Again</button>
        <button type="button" class="btn btn-daily" data-action="daily">Daily Challenge</button>
      </div>
    </section>`;
}

export function updateTimerDom(state) {
  const bar = document.getElementById("timerBar");
  const text = document.getElementById("timerText");
  if (bar) {
    const pct = state.timerTotal > 0 ? Math.max(0, Math.min(100, (state.timeLeft / state.timerTotal) * 100)) : 0;
    bar.style.width = `${pct}%`;
    bar.className = `timer-bar ${pct <= 25 ? "timer-low" : pct <= 55 ? "timer-mid" : "timer-ok"}`;
  }
  if (text) text.textContent = state.timeLeft.toFixed(1);
}

export function scoreLineFor(breakdown) {
  return describeScore(breakdown);
}
