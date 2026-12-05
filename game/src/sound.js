// Synthesized WebAudio tones for Spellchain v4. No audio files.
//
// Steering hits climb a pentatonic ladder as the combo streak grows, so
// a long run of good aim literally sounds higher. Drifts get a low,
// soft note; a cast plays a small arpeggio. The toggle persists in
// localStorage and the AudioContext is created lazily on the first
// user gesture, as browsers require.

const LADDER = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
const STORE_KEY = "spellchain-sound";

let context = null;
let enabled = true;
try {
  enabled = localStorage.getItem(STORE_KEY) !== "off";
} catch {
  enabled = true;
}

export function soundEnabled() {
  return enabled;
}

export function setSoundEnabled(value) {
  enabled = Boolean(value);
  try {
    localStorage.setItem(STORE_KEY, enabled ? "on" : "off");
  } catch {
    // Storage may be unavailable (private mode); the toggle still
    // applies for this visit.
  }
  return enabled;
}

function ensureContext() {
  if (!context) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    context = new AC();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone(freq, { type = "sine", seconds = 0.22, delay = 0, gain = 0.16 } = {}) {
  if (!enabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

export function playSteer(streak) {
  const step = Math.min(Math.max(streak - 1, 0), LADDER.length - 1);
  tone(LADDER[step], { type: "triangle", seconds: 0.3, gain: 0.2 });
  tone(LADDER[step] * 2, { type: "sine", seconds: 0.18, delay: 0.03, gain: 0.06 });
}

export function playDrift() {
  tone(196, { type: "sine", seconds: 0.25, gain: 0.12 });
}

export function playWild() {
  tone(440, { type: "triangle", seconds: 0.2, gain: 0.14 });
  tone(659.25, { type: "triangle", seconds: 0.28, delay: 0.08, gain: 0.14 });
}

export function playInvalid() {
  tone(155, { type: "square", seconds: 0.12, gain: 0.05 });
}

export function playCast() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    tone(freq, { type: "triangle", seconds: 0.4, delay: i * 0.09, gain: 0.18 });
  });
}

export function playVictory() {
  [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1318.51].forEach((freq, i) => {
    tone(freq, { type: "triangle", seconds: 0.5, delay: i * 0.11, gain: 0.18 });
  });
}

export function playHeartLost() {
  tone(220, { type: "sawtooth", seconds: 0.3, gain: 0.06 });
  tone(164.81, { type: "sawtooth", seconds: 0.4, delay: 0.12, gain: 0.06 });
}
