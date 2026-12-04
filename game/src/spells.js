// Curated spell words and seed words for Spellchain.
//
// Every spell below was checked against the steering matrix: for each pair
// of neighbouring letters in the spell, at least four dictionary words start
// with the first letter and end with the second (in practice these pools
// clear seven). That is what guarantees a steering word exists at every
// slot when the chain arrives on the previous slot letter.
//
// A run opens each spell with a seed word whose last letter is the spell's
// first letter, so the first slot starts filled and the chain begins exactly
// where the curation proof expects it.

export const SPELL_POOLS = [
  // Spell one: five or six letters, a gentle introduction.
  ["serene", "gentle", "tender", "sphere", "ashes", "fresh", "sweet", "order", "steer", "desert"],
  // Spell two: seven or eight letters.
  ["mystery", "serenest", "gentlest", "blessed", "spheres", "sweetest", "freshest", "stormed"],
  // Spell three: nine or ten letters, the grand finale.
  ["strengthen", "strengths", "gentleness", "tenderness", "sereneness", "sweetness", "freshness"],
];

// Seconds allowed per word at each spell stage.
export const SPELL_TIMERS = [45, 35, 28];

// A one-line flavour for each spell, shown beside its name so the three
// casts feel like distinct incantations rather than bare letter rows.
export const SPELL_FLAVOR = {
  serene: "the calm ward",
  gentle: "the soft hand",
  tender: "the kind word",
  sphere: "the round ward",
  ashes: "the ember ward",
  fresh: "the morning ward",
  sweet: "the honey ward",
  order: "the steady ward",
  steer: "the guiding ward",
  desert: "the dry ward",
  mystery: "the veiled ward",
  serenest: "the stillest ward",
  gentlest: "the softest ward",
  blessed: "the hallowed ward",
  spheres: "the twin orbs",
  sweetest: "the honeyed ward",
  freshest: "the dawn ward",
  stormed: "the thunder ward",
  strengthen: "the iron ward",
  strengths: "the many wards",
  gentleness: "the softest ward of all",
  tenderness: "the kindest ward of all",
  sereneness: "the calmest ward of all",
  sweetness: "the honeyed ward of all",
  freshness: "the dawn ward of all",
};

// Friendly opening words, grouped by the letter they end with. Each spell
// starts from a seed ending in the spell's first letter.
export const SEED_WORDS = {
  a: ["alpha", "arena", "camera", "drama", "panda", "zebra"],
  b: ["climb", "herb", "bulb", "bomb", "thumb"],
  d: ["wind", "gold", "field", "world", "island", "diamond"],
  f: ["leaf", "wolf", "cliff", "dwarf", "scarf", "belief"],
  g: ["song", "king", "ring", "spring", "morning", "evening"],
  m: ["dream", "storm", "album", "museum"],
  o: ["also", "audio", "avocado", "photo", "piano", "volcano"],
  s: ["glass", "stars", "grass", "dress", "kiss", "boss", "atlas"],
  t: ["light", "night", "heart", "forest", "secret", "velvet"],
};
