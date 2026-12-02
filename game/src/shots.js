// Echo Chain screenshot staging: deterministic scenes through the real game.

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
    bestScore: 860,
  },
  play: {
    screen: "play",
    chain: ["apple", "elephant", "tiger", "river", "rabbit"],
    prompt: "rabbit",
    ruleId: "double",
    input: "turtle",
    score: 340,
    streak: 4,
    bestStreak: 4,
    hearts: 3,
    correctCount: 4,
    timeLeft: 11.4,
    timerTotal: 13.8,
    message: "Nice chain. The checklist shows what still needs work.",
    scoreLine: "60 length  +20 rule  +22 time  =  +102",
    floatText: "+102",
  },
  streak: {
    screen: "play",
    chain: ["planet", "tiger", "river", "rabbit", "turtle", "elephant", "tattoo", "ocean", "nectar"],
    prompt: "nectar",
    ruleId: "exact6",
    input: "rocket",
    score: 1240,
    streak: 9,
    bestStreak: 9,
    hearts: 2,
    correctCount: 8,
    timeLeft: 2.6,
    timerTotal: 12.6,
    message: "Streak bonus close. Finish this word before the bar runs out.",
    scoreLine: "60 length  +20 rule  +24 time  =  +104",
    floatText: "+104",
  },
  end: {
    screen: "end",
    chain: ["apple", "elephant", "tiger", "river", "rabbit", "turtle", "echo", "ocean", "nectar", "rocket", "tattoo"],
    prompt: "tattoo",
    ruleId: "endsVowel",
    input: "",
    score: 980,
    streak: 0,
    bestStreak: 7,
    hearts: 0,
    correctCount: 9,
    timeLeft: 0,
    timerTotal: 12,
    message: "The chain ended, but the echo was strong.",
    scoreLine: "",
  },
};

export function sceneForShot(shotName) {
  return SHOT_SCENES[shotName] || null;
}
