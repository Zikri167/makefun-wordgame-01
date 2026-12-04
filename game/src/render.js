// Rendering for Spellchain: turns game state into DOM.
//
// Everything visual is derived from the state object in one pass, so the
// score, timer, combo, slots and chain can never disagree with each other
// on screen. Chain tiles render as arrow+tile units: the connector travels
// with the tile it points to, so a connector never dangles at a line end.

import { comboMultiplier, HINT_COSTS, nextMultiplier, titleForScore } from "./scoring.js";
import { SPELL_FLAVOR } from "./spells.js";

function el(id) {
  return document.getElementById(id);
}

export function collectElements() {
  return {
    screens: {
      title: el("screen-title"),
      play: el("screen-play"),
      cast: el("screen-cast"),
      end: el("screen-end"),
    },
    bestLine: el("best-line"),
    spellLabel: el("spell-label"),
    hearts: el("hearts"),
    score: el("score"),
    combo: el("combo"),
    slots: el("slots"),
    promptWord: el("prompt-word"),
    landingChip: el("landing-chip"),
    input: el("word-input"),
    checklist: el("checklist"),
    scoreLine: el("score-line"),
    message: el("message"),
    hintText: el("hint-text"),
    hintButton: el("hint-button"),
    timerBar: el("timer-bar"),
    timerText: el("timer-text"),
    chain: el("chain"),
    castSpell: el("cast-spell"),
    castBonus: el("cast-bonus"),
    castStats: el("cast-stats"),
    endTitle: el("end-title"),
    endSpells: el("end-spells"),
    endStats: el("end-stats"),
    endChain: el("end-chain"),
    endBest: el("end-best"),
  };
}

export function showScreen(els, name) {
  for (const [key, node] of Object.entries(els.screens)) {
    node.hidden = key !== name;
  }
}

function heartsText(hearts) {
  return "♥".repeat(Math.max(0, hearts)) + "♡".repeat(Math.max(0, 3 - hearts));
}

function renderSlots(els, state) {
  els.slots.replaceChildren();
  state.slots.forEach((slot, i) => {
    const tile = document.createElement("span");
    const castAll = state.phase === "cast" || state.phase === "victory";
    const status = castAll ? "gold" : slot.status;
    tile.className = `slot slot-${status}`;
    tile.textContent = status === "dark" ? "·" : slot.letter.toUpperCase();
    tile.setAttribute("aria-label",
      status === "dark" ? `slot ${i + 1}, hidden`
        : status === "glow" ? `slot ${i + 1}, steer onto ${slot.letter.toUpperCase()}`
          : `slot ${i + 1}, ${slot.letter.toUpperCase()}`);
    els.slots.append(tile);
  });
}

function renderPrompt(els, state) {
  const word = state.promptWord || "";
  els.promptWord.replaceChildren();
  if (!word) return;
  const head = document.createElement("span");
  head.textContent = word.slice(0, -1);
  const tail = document.createElement("span");
  tail.className = "prompt-tail";
  tail.textContent = word[word.length - 1];
  els.promptWord.append(head, tail);
}

function tileFor(entry, isLast) {
  const unit = document.createElement("span");
  unit.className = "chain-unit";
  if (!isLast) {
    const arrow = document.createElement("span");
    arrow.className = "chain-arrow";
    arrow.textContent = "→";
    arrow.setAttribute("aria-hidden", "true");
    unit.append(arrow);
  }
  const tile = document.createElement("span");
  tile.className = `chain-tile kind-${entry.kind}`;
  const head = document.createElement("span");
  head.textContent = entry.word.slice(0, -1);
  const tail = document.createElement("span");
  tail.className = "tile-tail";
  tail.textContent = entry.word[entry.word.length - 1];
  tile.append(head, tail);
  tile.title = {
    seed: "seed word", steer: "steering hit", drift: "drift",
    wild: "wild echo", assist: "played by the spellbook", rescue: "rescue seed",
  }[entry.kind] || entry.kind;
  unit.append(tile);
  return unit;
}

function renderChainInto(node, chain) {
  node.replaceChildren();
  chain.forEach((entry, i) => node.append(tileFor(entry, i === 0)));
}

function awardText(award) {
  if (!award) return "";
  const label = { steer: "STEER", wild: "WILD ECHO", drift: "DRIFT" }[award.kind];
  const multPart = award.mult > 1 ? ` ×${award.mult} combo` : "";
  return `"${award.word}" ${label} · base ${award.base}${multPart} + ${award.time} time = ${award.total}`;
}

export function renderPlay(els, state, info) {
  const lit = state.slots.filter((s) => s.status === "filled" || s.status === "gold" || s.status === "silver").length;
  const flavor = SPELL_FLAVOR[state.spell] ? `, ${SPELL_FLAVOR[state.spell]}` : "";
  els.spellLabel.textContent = `Spell ${state.spellIndex + 1} of 3 · ${state.spell.toUpperCase()}${flavor} · ${lit} of ${state.slots.length} slots lit`;
  els.hearts.textContent = heartsText(state.hearts);
  els.hearts.setAttribute("aria-label", `${state.hearts} of 3 hearts`);
  els.score.textContent = String(state.score);
  const mult = comboMultiplier(state.combo);
  const next = nextMultiplier(state.combo);
  els.combo.textContent = state.combo > 0
    ? `Combo ×${mult} (${state.combo} in a row${next ? `, one more steer → ×${next}` : ""})`
    : "Combo — steer to start one";
  els.combo.classList.toggle("combo-hot", state.combo >= 2);

  renderSlots(els, state);
  renderPrompt(els, state);
  renderChainInto(els.chain, state.chain);

  const target = info.target.toUpperCase();
  if (info.word.length === 0) {
    els.landingChip.textContent = state.wildActive
      ? `Wild echo: no word can steer to ${target} — any landing fills this slot in silver.`
      : `Steer onto ${target}: end your word with ${target} to ignite the slot.`;
    els.landingChip.className = `landing-chip ${state.wildActive ? "chip-wild" : "chip-idle"}`;
  } else if (info.steers) {
    els.landingChip.textContent = `Landing: ${info.landing.toUpperCase()} — ignites the slot!`;
    els.landingChip.className = "landing-chip chip-steer";
  } else if (state.wildActive) {
    els.landingChip.textContent = `Landing: ${info.landing.toUpperCase()} — wild echo fills the slot in silver.`;
    els.landingChip.className = "landing-chip chip-wild";
  } else {
    els.landingChip.textContent = `Landing: ${info.landing.toUpperCase()} — drifts, the ${target} slot stays dark.`;
    els.landingChip.className = "landing-chip chip-drift";
  }

  const rows = [
    { ok: info.startsOk, text: `Starts with ${state.currentLetter.toUpperCase()}` },
    { ok: info.dictOk, text: "In the spellbook dictionary" },
    {
      ok: info.steers || state.wildActive,
      text: info.steers
        ? `Lands on ${target} — ignites the slot`
        : state.wildActive
          ? "Wild echo — fills the slot in silver"
          : `Lands on ${target} to ignite (drift otherwise)`,
    },
    { ok: info.freshOk, text: "Fresh — not used yet" },
  ];
  els.checklist.replaceChildren();
  for (const row of rows) {
    const li = document.createElement("li");
    li.className = row.ok ? "check-ok" : "check-no";
    li.textContent = `${row.ok ? "✓" : "○"} ${row.text}`;
    els.checklist.append(li);
  }

  els.scoreLine.textContent = awardText(state.lastAward);
  els.message.textContent = state.message || "";
  els.hintText.textContent = state.hintText || "";
  els.hintButton.textContent = state.hintStage === 0
    ? `Hint: opening letters (−${HINT_COSTS.opening})`
    : state.hintStage === 1
      ? `Hint: full word (−${HINT_COSTS.full})`
      : "Hint used";
  els.hintButton.disabled = state.hintStage >= 2;

  renderTimer(els, state);
}

export function renderTimer(els, state) {
  const frac = state.timerTotal > 0 ? Math.max(0, Math.min(1, state.timerLeft / state.timerTotal)) : 0;
  els.timerBar.style.width = `${Math.round(frac * 100)}%`;
  els.timerBar.classList.toggle("timer-low", state.timerLeft <= 8);
  els.timerText.textContent = `${Math.ceil(state.timerLeft)}s`;
}

export function renderCast(els, state) {
  const cast = state.lastCast;
  if (!cast) return;
  els.castSpell.replaceChildren();
  for (const letter of cast.spell) {
    const tile = document.createElement("span");
    tile.className = "slot slot-gold slot-big";
    tile.textContent = letter.toUpperCase();
    els.castSpell.append(tile);
  }
  els.castBonus.textContent = cast.heartRefilled
    ? `+${cast.bonus} points · a heart refills`
    : `+${cast.bonus} points · hearts already full, refill becomes bonus`;
  const mult = comboMultiplier(state.combo);
  els.castStats.textContent =
    `Score ${state.score} · combo ×${mult} (${state.combo} in a row) · spell ${state.spellsCast.length} of 3 cast · ${heartsText(state.hearts)}`;
}

export function renderEnd(els, state, best) {
  const won = state.phase === "victory";
  els.endTitle.textContent = won ? "All three spells cast!" : "The spellbook closes";
  els.endSpells.replaceChildren();
  const spellLine = document.createElement("p");
  spellLine.className = "end-spell-line";
  spellLine.textContent = state.spellsCast.length > 0
    ? `Spells cast: ${state.spellsCast.map((s) => s.toUpperCase()).join(" · ")}`
    : "No spell was completed this run.";
  els.endSpells.append(spellLine);

  const stats = [
    ["Score", String(state.score)],
    ["Best combo", `×${comboMultiplier(state.bestCombo)} (${state.bestCombo} steering hits in a row)`],
    ["Longest word", state.longestWord || "—"],
    ["Words played", String(state.wordsPlayed)],
  ];
  if (won) stats.push(["Title earned", titleForScore(state.score)]);
  els.endStats.replaceChildren();
  for (const [label, value] of stats) {
    const row = document.createElement("div");
    row.className = "stat-row";
    const dt = document.createElement("span");
    dt.className = "stat-label";
    dt.textContent = label;
    const dd = document.createElement("span");
    dd.className = "stat-value";
    dd.textContent = value;
    row.append(dt, dd);
    els.endStats.append(row);
  }
  renderChainInto(els.endChain, state.chain);
  els.endBest.textContent = best
    ? `Best score ${best.score} · longest chain ${best.chain} words`
    : "";
}

export function renderBest(els, best) {
  els.bestLine.textContent = best
    ? `Best score ${best.score} · longest chain ${best.chain} words`
    : "No finished run yet — your best score will live here.";
}
