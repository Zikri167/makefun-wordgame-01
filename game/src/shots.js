// Echo Chain screenshot staging: deterministic scenes through the real game.
// Every number in a scene agrees with the scoring rules: score lines come
// from scoreWord, timers from timerForCorrectCount, levels from the
// 8-words-per-level ladder, and combos from the streak shown.

export function readShotName(search) {
  const params = new URLSearchParams(search || "");
  const shot = params.get("shot");
  if (shot === "start" || shot === "play" || shot === "streak" || shot === "end") {
    return shot;
  }
  return "";
}

export function seededRandom(seedText) {
  let state = 2166136261;
  const text = String(seedText || "echo-chain");
  for (let i = 0; i < text.length; i += 1) {
    state ^= text.charCodeAt(i);
    state = Math.imul(state, 16777619);
  }
  return function nextSeededRandom() {
    state = Math.imul(state ^ (state >>> 15), 2246822519);
    state ^= state >>> 13;
    state = Math.imul(state, 3266489917);
    state ^= state >>> 16;
    return (state >>> 0) / 4294967296;
  };
}

export const SHOT_SCENES = {
  start: {
    screen: "start",
    bestScore: 3350,
    bestChain: 18,
    dailyKey: "2026-12-04",
  },
  play: {
    screen: "play",
    chain: ["apple", "elephant", "tiger", "river", "rabbit"],
    prompt: "rabbit",
    ruleId: "endsVowel",
    exampleWord: "turtle",
    input: "turtle",
    score: 612,
    streak: 4,
    bestStreak: 4,
    hearts: 3,
    correctCount: 4,
    timeLeft: 11.4,
    timerTotal: 14.4,
    message: "Yes! rabbit joins the chain. turtle is ready — every check is green!",
    scoreLine: "(60 length  +20 rule  +24 time)  x2 combo  =  +208",
    floatText: "+208",
  },
  streak: {
    screen: "play",
    chain: ["planet", "tiger", "river", "rabbit", "turtle", "elephant", "tattoo", "ocean", "nectar"],
    prompt: "nectar",
    ruleId: "exact6",
    exampleWord: "ribbon",
    input: "rocket",
    score: 1762,
    streak: 8,
    bestStreak: 8,
    hearts: 3,
    correctCount: 8,
    timeLeft: 9.8,
    timerTotal: 14.1,
    message: "Yes! nectar joins the chain. rocket fits — send it!",
    levelUpText: "LEVEL 2! +1 heart",
    celebrate: true,
    scoreLine: "(60 length  +20 rule  +26 time)  x3 combo  =  +318",
    floatText: "+318",
  },
  end: {
    screen: "end",
    chain: [
      "apple", "elephant", "tiger", "river", "rabbit", "turtle", "echo",
      "ocean", "nectar", "rocket", "tattoo", "orange", "engine", "elbow",
      "window", "walnut", "tunnel", "lemon", "noodle",
    ],
    prompt: "noodle",
    ruleId: "endsVowel",
    input: "",
    score: 3350,
    streak: 0,
    bestStreak: 9,
    hearts: 0,
    correctCount: 18,
    timeLeft: 0,
    timerTotal: 12.9,
    message: "The chain ended, but the echo was strong.",
    scoreLine: "",
    lastSaveWord: "eagle",
    bestChain: 18,
    newBestScore: true,
    newBestChain: true,
    mode: "daily",
    dailyKey: "2026-12-04",
    shareLine: "Echo Chain Daily 2026-12-04 — Score 3350 · 18 words · Level 3 · Best streak ×9. Can you beat my chain?",
  },
};

export function sceneForShot(shotName) {
  return SHOT_SCENES[shotName] || null;
}
