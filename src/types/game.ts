// src/types/game.ts

// ===== Domain entities =====

export interface Boss {
  id: string;
  name: string;
  theme: string;
  maxHp: number;
  currentHp: number;
  icon: string;          // emoji or URL
  wordPool: string[];    // valid secrets for this boss
  description: string;
  color: string;         // brand color (hex)
  
  // 🆕 Boss abilities & animations
  abilities: BossAbility[];
  themeMusic?: string;   // audio file path
  isMegaBoss?: boolean;  // every 10th boss
  phase?: number;        // for multi-phase mega bosses
  maxPhases?: number;
  isEnraged?: boolean;   // when HP < 30%
  lastAttackTime?: number;
  criticalWords?: string[]; // words that deal 3x damage
}

export interface BossAbility {
  id: string;
  name: string;
  description: string;
  cooldownMs: number;
  effect: 'drain_points' | 'stun_guessing' | 'heal_boss' | 'scramble_word';
  power: number; // intensity of effect
}

export interface Player {
  id: string;                  // usually username.toLowerCase()
  username: string;
  profilePicture?: string;     // TikTok/URL avatar if available
  correctGuesses: number;
  totalGuesses: number;
  points: number;
  lastGuessTime?: number;
  
  // 🆕 Progression & stats
  allTimePoints: number;
  bossesDefeated: number;
  longestStreak: number;
  currentStreak: number;
  rank: PlayerRank;
  season: number;
  comboMultiplier: number;
  isStunned?: boolean;
  stunnedUntil?: number;
  team?: 'fire' | 'ice'; // for team battles
  
  // 🆕 Visual effects
  isGlowing?: boolean;
  lastCriticalHit?: number;
}

export type PlayerRank = 'Bronze' | 'Silver' | 'Gold' | 'Mythic';

export interface Guess {
  id: string;          // playerId-timestamp
  playerId: string;
  username: string;
  word: string;
  timestamp: number;

  // similarity + rank (Contexto-like; lower rank is better)
  similarity: number;  // 0..1
  rank: number;        // 1 is best/closest

  isCorrect: boolean;
  points: number;      // awarded points (if correct)
  
  // 🆕 Enhanced mechanics
  isCritical?: boolean;    // 3x damage
  comboMultiplier?: number; // streak bonus
  damage?: number;         // damage dealt to boss
}

export interface Vote {
  playerId: string;
  bossId: string;
  timestamp: number;
}

// 🆕 Mini Events
export interface MiniEvent {
  id: string;
  name: string;
  description: string;
  duration: number; // seconds
  effect: 'lightning_round' | 'word_storm' | 'mirror_mode' | 'double_damage';
  isActive: boolean;
  startTime?: number;
}

// 🆕 Gift System Enhanced
export interface GiftTier {
  minDiamonds: number;
  maxDiamonds: number;
  name: string;
  color: string;
  effects: string[];
}

export interface AllyNPC {
  id: string;
  name: string;
  icon: string;
  damage: number;
  attackInterval: number; // ms
  duration: number; // ms
  spawnedBy: string; // username
  lastAttack?: number;
}

// 🆕 Team Battle
export interface TeamBattle {
  isActive: boolean;
  teamFireDamage: number;
  teamIceDamage: number;
  duration: number;
  startTime?: number;
}

export type GamePhase = 'battle' | 'leaderboard' | 'voting' | 'paused' | 'intermission' | 'team_battle' | 'world_boss';

// ===== Game state =====

export interface GameState {
  phase: GamePhase;
  currentBoss: Boss | null;

  // --- Overlay-facing fields (what StreamOverlay needs) ---
  secretWordMasked: string;                 // masked, e.g., "_ _ _ _" or "– – – –"
  secretMeta?: string;                      // e.g., "7 letters • Space theme"
  recentGuesses: { user: string; text: string; isCritical?: boolean }[]; // last few guesses for the right panel

  // Who solved the previous word (shown during "intermission")
  lastCorrect?: {
    username: string;
    profilePicture?: string;
  };

  // --- Core gameplay state ---
  secretWord: string;                       // the actual word
  guesses: Guess[];                         // full guess log
  players: Map<string, Player>;
  leaderboard: Player[];
  votes: Vote[];
  bossOptions: Boss[];
  phaseTimer: number;
  gameStartTime: number;
  totalDamageDealt: number;
  
  // 🆕 Enhanced features
  bossCount: number; // track for mega boss spawning
  currentEvent?: MiniEvent;
  nextEventTime: number;
  giftLeaderboard: { username: string; totalDiamonds: number; rank: number }[];
  allies: AllyNPC[];
  teamBattle?: TeamBattle;
  season: number;
  backgroundTheme: string;
  
  // 🆕 Audio & Effects
  audioEnabled: boolean;
  currentMusic?: string;
  pendingAnimations: Animation[];
}

export interface Animation {
  id: string;
  type: 'critical_hit' | 'boss_attack' | 'gift_storm' | 'victory' | 'combo';
  duration: number;
  startTime: number;
  data?: any;
}

// Returned by similarity utilities
export interface WordSimilarity {
  word: string;
  similarity: number; // 0..1
  rank: number;       // 1 is best
}

// ===== Small helpers (import these in your hook/UI) =====

/**
 * Build a masked representation like "_ _ _ _ _".
 * Use a thin dash if you prefer: "– – – –".
 */
export function maskSecret(secret: string, glyph: '_' | '–' | '-' = '_'): string {
  const n = Math.max(0, (secret || '').trim().length);
  return Array.from({ length: n })
    .map(() => glyph)
    .join(' ');
}

/**
 * Nice overlay subtitle, e.g., "7 letters • Space theme"
 */
export function buildSecretMeta(secret: string, theme?: string): string {
  const len = Math.max(0, (secret || '').trim().length);
  const parts = [`${len} ${len === 1 ? 'letter' : 'letters'}`];
  if (theme) parts.push(`${theme} theme`);
  return parts.join(' • ');
}

/**
 * Get rank color based on player rank
 */
export function getRankColor(rank: PlayerRank): string {
  switch (rank) {
    case 'Bronze': return '#cd7f32';
    case 'Silver': return '#c0c0c0';
    case 'Gold': return '#ffd700';
    case 'Mythic': return '#ff6b9d';
    default: return '#666666';
  }
}

/**
 * Calculate rank from all-time points
 */
export function calculateRank(allTimePoints: number): PlayerRank {
  if (allTimePoints >= 10000) return 'Mythic';
  if (allTimePoints >= 5000) return 'Gold';
  if (allTimePoints >= 2000) return 'Silver';
  return 'Bronze';
}