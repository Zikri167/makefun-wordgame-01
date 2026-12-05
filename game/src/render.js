// DOM rendering for Spellchain v4. Pure view code: every function takes
// state (and the live draft reading) and paints it. No rules live here.

import { STAGES } from "./spells.js";
import { hintButtonLabel, targetLetter, trickyWarning } from "./state.js";
import { multiplierForStreak } from "./scoring.js";

const el = (id) => document.getElementById(id);

function slotClass(slot, index, state) {
  if (slot.fill === "gold") return "slot slot-gold";
  if (slot.fill === "silver") return "slot slot-silver";
  if (index === state.slotIndex) return state.wildActive ? "slot slot-wild" : "slot slot-glow";
  return "slot slot-dark";
}

export function renderSlots(state, justLitIndex = -1) {
  const wrap = el("slots");
  wrap.innerHTML = "";
  state.slots.forEach((slot, i) => {
    const span = document.createElement("span");
    span.className = slotClass(slot, i, state) + (i === justLitIndex ? " just-lit" : "");
    span.textContent = slot.letter.toUpperCase();
    wrap.appendChild(span);
  });
}

function tileHtml(entry) {
  const word = entry.word;
  const head = word.slice(0, -1);
  const tail = word[word.length - 1];
  return `${head}<span class="tail">${tail}</span>`;
}

// Each chain link is one wrap unit: the arrow travels with the tile it
// points to, so an arrow can never dangle at the end of a line.
export function renderChainInto(container, chain) {
  container.innerHTML = "";
  chain.forEach((entry, i) => {
    const link = document.createElement("span");
    link.className = "link";
    if (i > 0) {
      const arrow = document.createElement("span");
      arrow.className = "arrow";
      arrow.textContent = "→";
      arrow.setAttribute("aria-hidden", "true");
      link.appendChild(arrow);
    }
    const tile = document.createElement("span");
    tile.className = `tile tile-${entry.kind}`;
    tile.innerHTML = tileHtml(entry);
    link.appendChild(tile);
    container.appendChild(link);
  });
}

export function renderHud(state) {
  el("spell-label").textContent =
    `${STAGES[state.spellIndex].label} · ${state.spell.toUpperCase()}`;
  const hearts = el("hearts");
  hearts.textContent = "♥".repeat(state.hearts) + "♡".repeat(3 - state.hearts);
  hearts.setAttribute("aria-label", `${state.hearts} of 3 hearts`);
  el("score").textContent = String(state.score);
  const combo = el("combo");
  if (state.streak >= 2) {
    combo.textContent = `Combo ×${multiplierForStreak(state.streak)} · streak ${state.streak}`;
    combo.classList.add("hot");
  } else if (state.streak === 1) {
    combo.textContent = "Combo ×1 · streak 1";
    combo.classList.remove("hot");
  } else {
    combo.textContent = "Combo —";
    combo.classList.remove("hot");
  }
  const badge = el("mode-badge");
  if (state.mode === "daily") {
    badge.hidden = false;
    badge.textContent = `Daily Spell · ${state.dailyDate}`;
  } else {
    badge.hidden = true;
  }
}

export function renderPrompt(state) {
  const word = state.promptWord;
  el("prompt-word").innerHTML =
    `${word.slice(0, -1)}<span class="tail">${word[word.length - 1]}</span>`;
  const target = targetLetter(state);
  el("prompt-need").innerHTML = state.wildActive
    ? `— start with <strong>${state.currentLetter.toUpperCase()}</strong>; the slot is a wild echo, any landing fills it`
    : `— start with <strong>${state.currentLetter.toUpperCase()}</strong>, land on <strong>${(target || "").toUpperCase()}</strong> to ignite`;
  const tricky = trickyWarning(state);
  const line = el("tricky-line");
  line.hidden = tricky === "";
  line.textContent = tricky;
}

export function renderTimer(state) {
  const bar = el("timer-bar");
  const text = el("timer-text");
  const note = el("timer-note");
  const total = STAGES[state.spellIndex].secondsPerWord;
  if (state.warmupPending) {
    bar.style.width = "100%";
    bar.className = "timer-bar warmup";
    text.textContent = "Warm-up";
    note.textContent = "— your first word has no clock. Take your time and aim.";
    return;
  }
  const left = Math.max(0, state.secondsLeft);
  bar.style.width = `${(left / total) * 100}%`;
  bar.className = left <= 10 ? "timer-bar low" : "timer-bar";
  text.textContent = `${Math.ceil(left)}s`;
  note.textContent = "for this word";
}

function checkItem(stateClass, mark, text) {
  const li = document.createElement("li");
  li.className = stateClass;
  const m = document.createElement("span");
  m.className = "mark";
  m.textContent = mark;
  li.appendChild(m);
  li.appendChild(document.createTextNode(text));
  return li;
}

export function renderDraft(state, draft) {
  const chip = el("landing-chip");
  const list = el("checklist");
  list.innerHTML = "";
  const target = (targetLetter(state) || "").toUpperCase();
  const startLetter = state.currentLetter.toUpperCase();

  if (draft.word.length === 0) {
    chip.className = "landing-chip chip-idle";
    chip.textContent = state.wildActive
      ? `Wild echo: the ${target} slot accepts any landing in silver. Type a word to see where it lands.`
      : `Type a word starting with ${startLetter} — land on ${target} to ignite the slot.`;
    list.appendChild(checkItem("check-idle", "·", `Starts with ${startLetter}`));
    list.appendChild(checkItem("check-idle", "·", "In the spellbook dictionary"));
    list.appendChild(checkItem(
      state.wildActive ? "check-wild" : "check-idle",
      "·",
      state.wildActive
        ? `Wild echo active — any landing fills the ${target} slot in silver`
        : `Lands on ${target} to ignite the slot`,
    ));
    list.appendChild(checkItem("check-idle", "·", "Not used yet in this chain"));
    return;
  }

  const landing = draft.landing.toUpperCase();
  if (draft.steering === "steer") {
    chip.className = "landing-chip chip-steer";
    chip.textContent = `“${draft.word}” lands on ${landing} — the slot ignites gold!`;
  } else if (draft.steering === "wild") {
    chip.className = "landing-chip chip-wild";
    chip.textContent = `“${draft.word}” lands on ${landing} — wild echo fills the ${target} slot in silver.`;
  } else if (draft.steering === "drift") {
    chip.className = "landing-chip chip-drift";
    chip.textContent = `“${draft.word}” lands on ${landing} — drift: the chain continues from ${landing}, the ${target} slot stays dark.`;
  } else {
    chip.className = "landing-chip chip-bad";
    chip.textContent = `“${draft.word}” would land on ${landing}, but it cannot be played yet — see the checklist.`;
  }

  list.appendChild(checkItem(
    draft.startsOk ? "check-ok" : "check-bad",
    draft.startsOk ? "✓" : "✗",
    draft.startsOk
      ? `Starts with ${startLetter}`
      : `Must start with ${startLetter} (chain sits on “${state.promptWord}”)`,
  ));
  list.appendChild(checkItem(
    draft.inDict ? "check-ok" : "check-bad",
    draft.inDict ? "✓" : "✗",
    draft.inDict
      ? "In the spellbook dictionary"
      : draft.suggestion
        ? `Not in the spellbook — did you mean “${draft.suggestion}”?`
        : "Not in the spellbook dictionary",
  ));
  if (state.wildActive) {
    list.appendChild(checkItem(
      draft.steering === "wild" ? "check-wild" : "check-idle",
      draft.steering === "wild" ? "✓" : "·",
      `Wild echo active — this landing fills the ${target} slot in silver`,
    ));
  } else if (draft.steering === "steer") {
    list.appendChild(checkItem("check-ok", "✓", `Lands on ${landing} — ignites the ${target} slot`));
  } else if (draft.steering === "drift") {
    list.appendChild(checkItem("check-wild", "→", `Lands on ${landing} — drift, the ${target} slot stays dark`));
  } else {
    list.appendChild(checkItem("check-idle", "·", `Lands on ${landing} — aim for ${target} to ignite`));
  }
  list.appendChild(checkItem(
    draft.fresh ? "check-ok" : "check-bad",
    draft.fresh ? "✓" : "✗",
    draft.fresh ? "Not used yet in this chain" : "Already used in this chain",
  ));
}

export function renderPlay(state, draft, justLitIndex = -1) {
  renderHud(state);
  renderSlots(state, justLitIndex);
  renderPrompt(state);
  renderTimer(state);
  renderDraft(state, draft);
  renderChainInto(el("chain"), state.chain);
  el("score-line").textContent = state.lastLine;
  const hintBtn = el("hint-button");
  hintBtn.textContent = hintButtonLabel(state);
  hintBtn.disabled = state.hintStage >= 2 || state.phase !== "play";
  el("skip-button").disabled = state.phase !== "play";
  el("seed-line").textContent =
    state.mode === "daily"
      ? `Daily Spell for ${state.dailyDate} — everyone gets these same three spells today.`
      : `Run seed ${state.seed} — share this exact run by adding ?seed=${state.seed} to the address.`;
}

export function setMessage(text, good = false) {
  const msg = el("message");
  msg.textContent = text;
  msg.classList.toggle("good", good);
}

export function setHintText(text) {
  el("hint-text").textContent = text;
}

export function renderCast(state) {
  const wrap = el("cast-spell");
  wrap.innerHTML = "";
  state.slots.forEach((slot) => {
    const span = document.createElement("span");
    span.className = slot.fill === "silver" ? "slot slot-silver" : "slot slot-gold";
    span.textContent = slot.letter.toUpperCase();
    wrap.appendChild(span);
  });
  el("cast-bonus").textContent =
    `${state.spell.toUpperCase()} cast — spell bonus +75 · score ${state.score}`;
  const next = STAGES[state.spellIndex + 1];
  el("cast-stats").textContent =
    `${state.hearts} ${state.hearts === 1 ? "heart" : "hearts"} left · ` +
    `${state.stats.wordsPlayed} words played · ` +
    `next: ${next.label.toLowerCase()} (${next.secondsPerWord}s per word)`;
  el("cast-continue").textContent = `Begin spell ${state.spellIndex + 2} of 3`;
}

function statBox(value, label) {
  const div = document.createElement("div");
  div.className = "stat";
  const v = document.createElement("span");
  v.className = "stat-value";
  v.textContent = value;
  const l = document.createElement("span");
  l.className = "stat-label";
  l.textContent = label;
  div.appendChild(v);
  div.appendChild(l);
  return div;
}

export function renderEnd(state, rankTitle, share) {
  const victory = state.phase === "victory";
  el("end-title").textContent = victory
    ? "All three spells cast!"
    : "The chain breaks…";
  el("end-rank").textContent = victory
    ? `You earn the title: ${rankTitle}`
    : `The spellbook closes on spell ${state.spellIndex + 1} of 3 — ${state.stats.casts.length} cast.`;

  const spellsWrap = el("end-spells");
  spellsWrap.innerHTML = "";
  state.spells.forEach((spell, i) => {
    const block = document.createElement("div");
    block.className = "spell-recap";
    const label = document.createElement("p");
    label.className = "spell-recap-label";
    const castDone = state.stats.casts.includes(spell);
    label.textContent = `${STAGES[i].label}: ${spell.toUpperCase()}${castDone ? " — cast" : i === state.spellIndex && !victory ? " — unfinished" : ""}`;
    block.appendChild(label);
    const row = document.createElement("div");
    row.className = "slots";
    [...spell].forEach((letter, j) => {
      const span = document.createElement("span");
      let cls = "slot slot-dark";
      if (castDone) cls = "slot slot-gold";
      else if (i === state.spellIndex && state.slots[j]?.fill === "gold") cls = "slot slot-gold";
      else if (i === state.spellIndex && state.slots[j]?.fill === "silver") cls = "slot slot-silver";
      span.className = cls;
      span.textContent = letter.toUpperCase();
      row.appendChild(span);
    });
    block.appendChild(row);
    spellsWrap.appendChild(block);
  });

  const stats = el("end-stats");
  stats.innerHTML = "";
  stats.appendChild(statBox(String(state.score), "Final score"));
  stats.appendChild(statBox(`×${multiplierForStreak(state.bestStreak)}`, `Best combo (streak ${state.bestStreak})`));
  stats.appendChild(statBox(state.stats.longestWord || "—", "Longest word"));
  stats.appendChild(statBox(String(state.stats.steeringHits), "Steering hits"));
  stats.appendChild(statBox(String(state.stats.drifts), "Drifts"));
  stats.appendChild(statBox(String(state.stats.wilds), "Wild echoes"));
  stats.appendChild(statBox(String(state.chain.length), "Chain length"));
  stats.appendChild(statBox(`${state.hearts} ♥`, "Hearts left"));

  el("share-text").value = share;
  el("copy-note").textContent = "";
  renderChainInto(el("end-chain"), state.chain);
}

export function showScreen(name) {
  for (const id of ["screen-title", "screen-play", "screen-cast", "screen-end"]) {
    el(id).hidden = id !== `screen-${name}`;
  }
}
