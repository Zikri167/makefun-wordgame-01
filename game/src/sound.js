// Tiny synthesized sound effects for Spellchain. No audio assets: every
// tone is an oscillator blip through the Web Audio API. Steering hits climb
// a pentatonic ladder as the combo grows, so a long chain literally sounds
// better and better.

const LADDER = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

let ctx = null;
let enabled = true;

export function setSoundEnabled(value) {
  enabled = Boolean(value);
}

export function soundEnabled() {
  return enabled;
}

function ensureContext() {
  if (!ctx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, startOffset, duration, type = "sine", volume = 0.12) {
  if (!enabled) return;
  const audio = ensureContext();
  if (!audio) return;
  const t0 = audio.currentTime + startOffset;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export function playSteer(combo) {
  const step = LADDER[Math.min(Math.max(combo - 1, 0), LADDER.length - 1)];
  tone(step, 0, 0.22, "triangle", 0.14);
  tone(step * 2, 0.05, 0.18, "sine", 0.06);
}

export function playDrift() {
  tone(196, 0, 0.2, "sine", 0.1);
  tone(147, 0.06, 0.24, "sine", 0.08);
}

export function playWild() {
  tone(440, 0, 0.2, "triangle", 0.1);
  tone(554.37, 0.08, 0.22, "triangle", 0.09);
}

export function playError() {
  tone(110, 0, 0.16, "square", 0.05);
}

export function playCast() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => tone(freq, i * 0.09, 0.4, "triangle", 0.12));
  tone(1318.51, 0.38, 0.6, "sine", 0.1);
}

export function playVictory() {
  [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51].forEach((freq, i) =>
    tone(freq, i * 0.13, 0.45, "triangle", 0.12));
}

export function playGameOver() {
  [392, 329.63, 261.63].forEach((freq, i) => tone(freq, i * 0.16, 0.4, "sine", 0.1));
}

export function playClick() {
  tone(660, 0, 0.07, "sine", 0.06);
}

// Soft tick for the final seconds of the per-word timer.
export function playTick() {
  tone(880, 0, 0.05, "sine", 0.04);
}
