// src/data/boss_semantics.ts

// Hints = soft nudges. If a guess contains any hint token, it gets a gentle bonus.
// Keep these short, lowercase tokens.
export const THEME_HINTS: Record<string, string[]> = {
  fantasy: [
    "magic","spell","potion","cauldron","broom","hex","curse","enchanted",
    "wizard","witch","mage","warlock","rune","dragon","castle","dungeon","quest"
  ],
  ocean: [
    "ocean","sea","wave","tide","current","storm","whale","shark","coral",
    "reef","kelp","deep","abyss","sailor","ship","anchor","lighthouse"
  ],
  "sci-fi": [
    "robot","android","cyber","ai","code","matrix","quantum","chip","nano",
    "laser","hologram","simulation","virtual","server","network","algorithm"
  ],
  nature: [
    "forest","tree","leaf","root","flower","meadow","river","mountain",
    "rain","storm","wind","sunlight","shadow","habitat","ecosystem"
  ],
  space: [
    "galaxy","nebula","planet","orbit","rocket","astronaut","satellite",
    "gravity","wormhole","blackhole","cosmos","comet","meteor","supernova"
  ],
  music: [
    "melody","harmony","rhythm","beat","tempo","note","chord","scale",
    "piano","guitar","drums","singer","vocal","concert","studio","recording"
  ],
};

// Synonyms = hard links. If guess is a synonym of the secret, it gets an immediate high score.
// Keys must be lowercase canonical forms that can appear in your word pools.
export const THEME_SYNONYMS: Record<string, Record<string, string[]>> = {
  fantasy: {
    witch: ["sorceress","enchantress","warlock","mage","wizard","magus","crone","hag"],
    wizard: ["mage","sorcerer","magus","warlock"],
    mage: ["wizard","sorcerer","warlock","magus"],
    spell: ["incantation","hex","charm","enchantment","curse","ritual"],
    dragon: ["wyrm","drake"],
    knight: ["paladin","cavalier"],
    goblin: ["hobgoblin","imp"],
    troll: ["ogre"],
    elf: ["fae","faerie","fairy","elven"],
    sword: ["blade","saber","sabre"],
    shield: ["buckler"],
  },
  ocean: {
    octopus: ["kraken","cephalopod"],
    whale: ["orca","cetacean"],
    storm: ["squall","tempest","gale"],
    ship: ["vessel","boat"],
  },
  "sci-fi": {
    robot: ["android","automaton","droid"],
    ai: ["artificial intelligence","machine intelligence"],
    hologram: ["projection","holodeck"],
    laser: ["maser","beam"],
  },
  nature: {
    deer: ["stag","doe"],
    bear: ["grizzly","ursus"],
    flower: ["blossom","bloom","flora"],
    rain: ["shower","downpour"],
  },
  space: {
    spaceship: ["rocket","shuttle","craft","spacecraft"],
    planet: ["world","orb"],
    blackhole: ["singularity"],
  },
  music: {
    song: ["track","tune","single"],
    singer: ["vocalist","artist","performer"],
    drums: ["percussion","kit"],
  },
};

// Normalize keys to lowercase once
for (const theme of Object.keys(THEME_SYNONYMS)) {
  const map = THEME_SYNONYMS[theme];
  for (const k of Object.keys(map)) {
    map[k.toLowerCase()] = map[k].map((x) => x.toLowerCase());
  }
}
for (const t of Object.keys(THEME_HINTS)) {
  THEME_HINTS[t] = THEME_HINTS[t].map((x) => x.toLowerCase());
}
