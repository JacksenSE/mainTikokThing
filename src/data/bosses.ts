// src/data/bosses.ts
import { Boss } from '../types/game';

export const BOSSES: Boss[] = [
  // --- existing bosses ---
  {
    id: 'kraken',
    name: 'The Deep Kraken',
    theme: 'Ocean',
    maxHp: 100,
    currentHp: 100,
    icon: '🐙',
    color: '#0ea5e9',
    description: 'Ancient ruler of the deep seas',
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

  {
    id: 'storm-titan',
    name: 'Storm Titan',
    theme: 'Weather',
    maxHp: 95,
    currentHp: 95,
    icon: '⛈️',
    color: '#60a5fa',
    description: 'Colossus that commands the skies',
    wordPool: [
      'storm','rain','thunder','lightning','hail','wind','gust','breeze','squall','gale',
      'cloud','cumulus','nimbus','stratus','cirrus','front','pressure','barometer','forecast',
      'climate','weather','downpour','shower','drizzle','mist','fog','rainbow','monsoon',
      'cyclone','hurricane','tornado','tempest','flash','flood','umbrella','stormfront',
      'sky','atmosphere','humidity','dew','frost','cold','heat','warmth','chill','blizzard',
      'ice','snow','sleet','sunny','overcast','clear','meteorology','thunderhead'
    ]
  },
  {
    id: 'pharaoh-of-sands',
    name: 'Pharaoh of Sands',
    theme: 'Desert',
    maxHp: 100,
    currentHp: 100,
    icon: '🦂',
    color: '#f59e0b',
    description: 'Eternal ruler beneath the dunes',
    wordPool: [
      'desert','dune','sand','oasis','mirage','scarab','scorpion','camel','caravan','nomad',
      'pyramid','sphinx','pharaoh','tomb','mummy','sarcophagus','hieroglyph','papyrus',
      'sun','heat','arid','parch','thirst','water','well','date','palm','market','spice',
      'trade','silk','incense','gold','treasure','temple','obelisk','river','nile',
      'storm','sandstorm','wind','sunrise','sunset','horizon','star','constellation',
      'ancient','legend','curse','ritual','scar','relic'
    ]
  },
  {
    id: 'frost-warden',
    name: 'Frost Warden',
    theme: 'Arctic',
    maxHp: 105,
    currentHp: 105,
    icon: '🧊',
    color: '#67e8f9',
    description: 'Keeper of the frozen frontier',
    wordPool: [
      'ice','snow','frost','glacier','icicle','blizzard','whiteout','polar','arctic','tundra',
      'permafrost','sleet','hail','aurora','borealis','sled','dog','huskie','seal','walrus',
      'penguin','polarbear','iceberg','drift','pack','crevasse','freeze','cold','subzero',
      'windchill','north','igloo','floe','snowflake','snowdrift','storm','floe','icefield',
      'frostbite','icelens','glaze','slush','winter','chill','northern','midnight','sun'
    ]
  },
  {
    id: 'shadow-count',
    name: 'Shadow Count',
    theme: 'Gothic',
    maxHp: 100,
    currentHp: 100,
    icon: '🦇',
    color: '#9333ea',
    description: 'Noble of night and whispers',
    wordPool: [
      'shadow','night','moon','bat','fang','cloak','castle','crypt','coffin','grave',
      'candle','chandelier','mirror','reflection','mist','fog','cobweb','raven','crow',
      'gargoyle','catacomb','gloom','nocturne','velvet','silk','ball','waltz','masquerade',
      'blood','thrall','charm','curse','hex','potion','alchemy','elixir','lantern',
      'midnight','howl','wolf','owl','lurk','shiver','cold','eerie','haunt','specter'
    ]
  },
  {
    id: 'pirate-queen',
    name: 'Pirate Queen',
    theme: 'Pirates',
    maxHp: 90,
    currentHp: 90,
    icon: '🏴‍☠️',
    color: '#eab308',
    description: 'Ruler of tides and treasure',
    wordPool: [
      'pirate','ship','deck','mast','sail','rigging','helm','compass','map','island',
      'treasure','gold','silver','coin','doubloon','chest','parrot','rum','grog','crew',
      'captain','firstmate','anchor','harbor','port','cannon','broadside','plank','raider',
      'privateer','corsair','buccaneer','skull','crossbones','flag','spyglass','reef','shoal',
      'tide','current','storm','squall','shanty','harpoon','net','hook','pegleg','eyepatch'
    ]
  },
  {
    id: 'shogun-of-steel',
    name: 'Shogun of Steel',
    theme: 'Samurai',
    maxHp: 110,
    currentHp: 110,
    icon: '🎎',
    color: '#ef4444',
    description: 'Warlord of iron discipline',
    wordPool: [
      'samurai','katana','armor','helm','banner','dojo','sensei','apprentice','ronin','clan',
      'shrine','temple','cherry','blossom','garden','bridge','bamboo','tea','kimono',
      'tatami','gate','torii','scroll','calligraphy','duty','honor','oath','code','discipline',
      'battle','strategy','tactics','spear','bow','arrow','drum','horse','camp','castle',
      'river','mountain','valley','forest','mist','dawn','sunrise'
    ]
  },
  {
    id: 'trickster-ai',
    name: 'Trickster AI',
    theme: 'Cyberpunk',
    maxHp: 85,
    currentHp: 85,
    icon: '🧠',
    color: '#22d3ee',
    description: 'Glitch-born mind in neon',
    wordPool: [
      'neon','cyber','hacker','glitch','matrix','net','datastream','firewall','cipher','codec',
      'avatar','implant','augment','chrome','city','alley','rain','noir','synth','pixel',
      'drone','scanner','overlay','hud','rig','socket','port','daemon','sandbox','kernel',
      'packet','latency','bandwidth','uplink','downlink','render','shader','vertex','ray',
      'decode','compile','runtime','script','trigger','pulse','loop','stack','buffer'
    ]
  },
  {
    id: 'thunder-jarl',
    name: 'Thunder Jarl',
    theme: 'Norse',
    maxHp: 115,
    currentHp: 115,
    icon: '⚡',
    color: '#fde047',
    description: 'Chieftain under storm and stone',
    wordPool: [
      'thunder','storm','oak','hammer','forge','anvil','rune','saga','mead','longhouse',
      'shield','axe','spear','helm','cloak','fjord','cliff','ice','snow','wolf',
      'raven','valkyrie','giant','yew','ash','ship','oar','sail','hall','hearth',
      'war','honor','oath','quest','trial','feast','horn','banner','ember','spark',
      'mountain','stone','river','mist','dawn','twilight'
    ]
  },
  {
    id: 'western-marshal',
    name: 'Western Marshal',
    theme: 'Western',
    maxHp: 95,
    currentHp: 95,
    icon: '🤠',
    color: '#f97316',
    description: 'Law and legend on the frontier',
    wordPool: [
      'frontier','canyon','mesa','desert','dust','trail','camp','saloon','piano','card',
      'horse','saddle','stirrup','bridle','lasso','rope','spurs','hat','boots','coat',
      'marshal','sheriff','deputy','posse','wanted','poster','stagecoach','telegraph',
      'rail','track','station','water','well','windmill','barn','corral','herd','cattle',
      'bison','buffalo','prairie','sunset','horizon','star','tumbleweed'
    ]
  },
  {
    id: 'chef-supreme',
    name: 'Chef Supreme',
    theme: 'Cuisine',
    maxHp: 90,
    currentHp: 90,
    icon: '👨‍🍳',
    color: '#84cc16',
    description: 'Alchemist of flavor and fire',
    wordPool: [
      'kitchen','chef','cook','bake','roast','grill','simmer','saute','fry','steam',
      'recipe','spice','herb','garlic','onion','ginger','pepper','salt','butter',
      'flour','sugar','egg','milk','cream','dough','yeast','sauce','stock','broth',
      'knife','pan','pot','oven','stove','ladle','whisk','bowl','plate','platter',
      'garnish','taste','sweet','sour','salty','bitter','umami','serve','feast'
    ]
  }
];

// Utilities remain the same
export function getRandomBosses(count: number, exclude?: string[]): Boss[] {
  const availableBosses = BOSSES.filter(boss => !exclude?.includes(boss.id));
  const shuffled = [...availableBosses].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map(boss => ({ ...boss, currentHp: boss.maxHp }));
}

export function getBossById(id: string): Boss | undefined {
  const boss = BOSSES.find(b => b.id === id);
  return boss ? { ...boss, currentHp: boss.maxHp } : undefined;
}