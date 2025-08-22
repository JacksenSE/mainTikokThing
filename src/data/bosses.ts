// src/data/bosses.ts
import { Boss, BossAbility } from '../types/game';

// 🆕 Boss Abilities
const BOSS_ABILITIES: Record<string, BossAbility[]> = {
  kraken: [
    {
      id: 'tidal_wave',
      name: 'Tidal Wave',
      description: 'Drains 50 points from 3 random players',
      cooldownMs: 45000,
      effect: 'drain_points',
      power: 50
    },
    {
      id: 'ink_cloud',
      name: 'Ink Cloud',
      description: 'Stuns all guessing for 5 seconds',
      cooldownMs: 60000,
      effect: 'stun_guessing',
      power: 5000
    }
  ],
  dragon: [
    {
      id: 'fire_breath',
      name: 'Fire Breath',
      description: 'Drains 75 points from 2 random players',
      cooldownMs: 40000,
      effect: 'drain_points',
      power: 75
    },
    {
      id: 'roar',
      name: 'Intimidating Roar',
      description: 'Scrambles the secret word display',
      cooldownMs: 50000,
      effect: 'scramble_word',
      power: 10000
    }
  ],
  cyberlord: [
    {
      id: 'system_hack',
      name: 'System Hack',
      description: 'Stuns guessing for 4 seconds',
      cooldownMs: 35000,
      effect: 'stun_guessing',
      power: 4000
    },
    {
      id: 'data_drain',
      name: 'Data Drain',
      description: 'Drains 30 points from 5 random players',
      cooldownMs: 45000,
      effect: 'drain_points',
      power: 30
    }
  ]
};

// 🆕 Critical Words (deal 3x damage)
const CRITICAL_WORDS: Record<string, string[]> = {
  kraken: ['tsunami', 'leviathan', 'maelstrom', 'abyss'],
  dragon: ['inferno', 'phoenix', 'volcano', 'blaze'],
  cyberlord: ['matrix', 'quantum', 'neural', 'digital'],
  'nature-guardian': ['ancient', 'primordial', 'sacred', 'eternal'],
  'space-commander': ['supernova', 'galaxy', 'cosmos', 'infinity'],
  'music-maestro': ['symphony', 'crescendo', 'harmony', 'virtuoso']
};

export const BOSSES: Boss[] = [
  // --- existing bosses enhanced ---
  {
    id: 'kraken',
    name: 'The Deep Kraken',
    theme: 'Ocean',
    maxHp: 100,
    currentHp: 100,
    icon: '🐙',
    color: '#0ea5e9',
    description: 'Ancient ruler of the deep seas',
    abilities: BOSS_ABILITIES.kraken,
    themeMusic: '/audio/ocean-theme.mp3',
    criticalWords: CRITICAL_WORDS.kraken,
    wordPool: [
      'ocean','wave','whale','shark','coral','deep','abyss','tide','seaweed','dolphin',
      'turtle','jellyfish','octopus','starfish','submarine','shipwreck','treasure','pearl',
      'anchor','lighthouse','sailor','captain','mermaid','trident','current','storm',
      'hurricane','tsunami','island','beach','sand','shell','crab','lobster','fish',
      'school','reef','kelp','plankton','salt','brine','foam','splash','dive','swim',
      'float','drift','surface','depths','pressure','blue','aqua','marine','nautical',
      'voyage','expedition','discovery','exploration','adventure','mystery','legend'
    ]
  },
  {
    id: 'dragon',
    name: 'Ember Dragon',
    theme: 'Fantasy',
    maxHp: 120,
    currentHp: 120,
    icon: '🐲',
    color: '#ef4444',
    description: 'Fire-breathing beast of ancient magic',
    abilities: BOSS_ABILITIES.dragon,
    themeMusic: '/audio/fantasy-theme.mp3',
    criticalWords: CRITICAL_WORDS.dragon,
    wordPool: [
      'dragon','fire','flame','magic','spell','wizard','witch','castle','kingdom','quest',
      'sword','shield','armor','knight','hero','legend','myth','fairy','elf','dwarf',
      'orc','goblin','troll','giant','phoenix','unicorn','griffin','pegasus','centaur',
      'mage','sorcerer','enchantment','potion','elixir','crystal','gem','treasure','gold',
      'silver','ancient','mystical','portal','dimension','realm','forest','mountain',
      'cave','dungeon','tower','throne','crown','scepter','prophecy','destiny','curse',
      'blessing','ritual','ceremony','adventure','journey','epic','saga','tale','story'
    ]
  },
  {
    id: 'cyberlord',
    name: 'Cyber Lord',
    theme: 'Sci-Fi',
    maxHp: 80,
    currentHp: 80,
    icon: '🤖',
    color: '#8b5cf6',
    description: 'Digital overlord from the future',
    abilities: BOSS_ABILITIES.cyberlord,
    themeMusic: '/audio/cyber-theme.mp3',
    criticalWords: CRITICAL_WORDS.cyberlord,
    wordPool: [
      'cyber','robot','android','artificial','intelligence','computer','data','code',
      'binary','digital','virtual','matrix','network','system','algorithm','program',
      'software','hardware','circuit','processor','memory','storage','database','server',
      'internet','web','cloud','technology','innovation','science','research','experiment',
      'laboratory','discovery','invention','future','tomorrow','space','galaxy','planet',
      'star','universe','cosmos','alien','extraterrestrial','ufo','spacecraft','rocket',
      'satellite','orbit','gravity','quantum','nano','micro','chip','electronic','laser',
      'hologram','projection','simulation','reality','dimension','time','warp','portal'
    ]
  },
  {
    id: 'nature-guardian',
    name: 'Nature Guardian',
    theme: 'Nature',
    maxHp: 90,
    currentHp: 90,
    icon: '🌳',
    color: '#22c55e',
    description: 'Ancient protector of the forest',
    abilities: [
      {
        id: 'root_bind',
        name: 'Root Bind',
        description: 'Stuns guessing for 6 seconds',
        cooldownMs: 50000,
        effect: 'stun_guessing',
        power: 6000
      },
      {
        id: 'nature_heal',
        name: 'Nature\'s Blessing',
        description: 'Heals the boss for 20 HP',
        cooldownMs: 70000,
        effect: 'heal_boss',
        power: 20
      }
    ],
    themeMusic: '/audio/nature-theme.mp3',
    criticalWords: CRITICAL_WORDS['nature-guardian'],
    wordPool: [
      'tree','forest','leaf','branch','root','trunk','bark','wood','timber','oak',
      'pine','maple','birch','willow','cedar','flower','rose','lily','sunflower','daisy',
      'garden','bloom','petal','stem','thorn','grass','meadow','field','valley','hill',
      'mountain','river','stream','waterfall','lake','pond','spring','breeze','wind',
      'storm','rain','thunder','lightning','rainbow','sunshine','shadow','dawn','dusk',
      'butterfly','bee','bird','squirrel','deer','rabbit','fox','wolf','bear','owl',
      'eagle','hawk','sparrow','robin','nest','habitat','ecosystem','environment','natural'
    ]
  },
  {
    id: 'space-commander',
    name: 'Space Commander',
    theme: 'Space',
    maxHp: 110,
    currentHp: 110,
    icon: '🚀',
    color: '#06b6d4',
    description: 'Intergalactic fleet commander',
    abilities: [
      {
        id: 'laser_barrage',
        name: 'Laser Barrage',
        description: 'Drains 40 points from 4 random players',
        cooldownMs: 42000,
        effect: 'drain_points',
        power: 40
      },
      {
        id: 'warp_scramble',
        name: 'Warp Scramble',
        description: 'Scrambles word display for 8 seconds',
        cooldownMs: 55000,
        effect: 'scramble_word',
        power: 8000
      }
    ],
    themeMusic: '/audio/space-theme.mp3',
    criticalWords: CRITICAL_WORDS['space-commander'],
    wordPool: [
      'space','star','planet','moon','sun','galaxy','universe','cosmos','orbit','rocket',
      'shuttle','spacecraft','satellite','station','astronaut','cosmonaut','pilot','commander',
      'mission','launch','landing','exploration','discovery','journey','voyage','expedition',
      'telescope','observatory','constellation','nebula','meteor','asteroid','comet','supernova',
      'blackhole','wormhole','gravity','weightless','vacuum','atmosphere','radiation','solar',
      'lunar','martian','alien','extraterrestrial','colony','base','outpost','frontier',
      'technology','advanced','futuristic','science','physics','quantum','energy','power',
      'fuel','propulsion','navigation','communication','signal','transmission','contact'
    ]
  },
  {
    id: 'music-maestro',
    name: 'Music Maestro',
    theme: 'Music',
    maxHp: 85,
    currentHp: 85,
    icon: '🎵',
    color: '#f59e0b',
    description: 'Master of all musical arts',
    abilities: [
      {
        id: 'sonic_blast',
        name: 'Sonic Blast',
        description: 'Stuns guessing for 4 seconds',
        cooldownMs: 38000,
        effect: 'stun_guessing',
        power: 4000
      },
      {
        id: 'discord',
        name: 'Discord',
        description: 'Drains 25 points from 6 random players',
        cooldownMs: 48000,
        effect: 'drain_points',
        power: 25
      }
    ],
    themeMusic: '/audio/music-theme.mp3',
    criticalWords: CRITICAL_WORDS['music-maestro'],
    wordPool: [
      'music','song','melody','harmony','rhythm','beat','tempo','note','chord','scale',
      'piano','guitar','violin','drums','trumpet','saxophone','flute','clarinet','harp',
      'bass','acoustic','electric','classical','jazz','rock','pop','hip-hop','country',
      'blues','reggae','folk','opera','symphony','orchestra','band','choir','solo',
      'duet','trio','quartet','ensemble','concert','performance','stage','audience',
      'applause','encore','album','single','track','recording','studio','microphone',
      'speaker','amplifier','sound','audio','volume','pitch','tune','composition',
      'songwriter','composer','musician','artist','performer','singer','vocalist','talent'
    ]
  },

  // 🆕 MEGA BOSSES (every 10th boss)
  {
    id: 'world-ender',
    name: 'World Ender',
    theme: 'Apocalypse',
    maxHp: 300,
    currentHp: 300,
    icon: '💀',
    color: '#dc2626',
    description: 'Harbinger of the end times',
    isMegaBoss: true,
    phase: 1,
    maxPhases: 3,
    abilities: [
      {
        id: 'apocalypse',
        name: 'Apocalypse',
        description: 'Drains 100 points from ALL players',
        cooldownMs: 60000,
        effect: 'drain_points',
        power: 100
      },
      {
        id: 'reality_break',
        name: 'Reality Break',
        description: 'Stuns guessing for 10 seconds',
        cooldownMs: 80000,
        effect: 'stun_guessing',
        power: 10000
      }
    ],
    themeMusic: '/audio/apocalypse-theme.mp3',
    criticalWords: ['apocalypse', 'armageddon', 'cataclysm', 'extinction', 'oblivion'],
    wordPool: [
      'apocalypse','armageddon','cataclysm','destruction','chaos','void','darkness','death',
      'extinction','oblivion','doom','ruin','devastation','annihilation','catastrophe',
      'plague','famine','war','conquest','horseman','reaper','scythe','skull','bone',
      'grave','cemetery','tombstone','epitaph','funeral','mourning','sorrow','despair',
      'hopeless','endless','eternal','infinite','abyss','nightmare','terror','horror',
      'fear','dread','panic','anxiety','madness','insanity','chaos','disorder','entropy'
    ]
  },
  {
    id: 'cosmic-titan',
    name: 'Cosmic Titan',
    theme: 'Cosmic',
    maxHp: 350,
    currentHp: 350,
    icon: '🌌',
    color: '#7c3aed',
    description: 'Ancient being from beyond the stars',
    isMegaBoss: true,
    phase: 1,
    maxPhases: 3,
    abilities: [
      {
        id: 'cosmic_storm',
        name: 'Cosmic Storm',
        description: 'Scrambles word and stuns for 8 seconds',
        cooldownMs: 70000,
        effect: 'scramble_word',
        power: 8000
      },
      {
        id: 'stellar_drain',
        name: 'Stellar Drain',
        description: 'Drains 80 points from 5 random players',
        cooldownMs: 55000,
        effect: 'drain_points',
        power: 80
      }
    ],
    themeMusic: '/audio/cosmic-theme.mp3',
    criticalWords: ['universe', 'infinity', 'eternity', 'transcendence', 'omnipotent'],
    wordPool: [
      'universe','cosmos','infinity','eternity','transcendence','omnipotent','divine',
      'celestial','stellar','galactic','nebula','quasar','pulsar','magnetar','supernova',
      'hypernova','singularity','spacetime','dimension','multiverse','parallel','quantum',
      'energy','matter','antimatter','dark','void','vacuum','gravity','relativity',
      'wormhole','portal','gateway','bridge','connection','link','bond','unity','harmony',
      'balance','equilibrium','order','chaos','creation','destruction','beginning','end'
    ]
  }
];

// Utilities remain the same but enhanced
export function getRandomBosses(count: number, exclude?: string[]): Boss[] {
  const availableBosses = BOSSES.filter(boss => !exclude?.includes(boss.id));
  const shuffled = [...availableBosses].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map(boss => ({ 
    ...boss, 
    currentHp: boss.maxHp,
    lastAttackTime: 0,
    isEnraged: false
  }));
}

export function getBossById(id: string): Boss | undefined {
  const boss = BOSSES.find(b => b.id === id);
  return boss ? { 
    ...boss, 
    currentHp: boss.maxHp,
    lastAttackTime: 0,
    isEnraged: false
  } : undefined;
}

// 🆕 Get mega boss for every 10th encounter
export function getMegaBoss(bossCount: number): Boss | null {
  if (bossCount % 10 !== 0) return null;
  
  const megaBosses = BOSSES.filter(b => b.isMegaBoss);
  if (megaBosses.length === 0) return null;
  
  const chosen = megaBosses[Math.floor(Math.random() * megaBosses.length)];
  return {
    ...chosen,
    currentHp: chosen.maxHp,
    lastAttackTime: 0,
    isEnraged: false,
    phase: 1
  };
}