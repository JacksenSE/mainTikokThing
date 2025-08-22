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
}

export interface Player {
  id: string;                  // usually username.toLowerCase()
  username: string;
  profilePicture?: string;     // TikTok/URL avatar if available
  correctGuesses: number;
  totalGuesses: number;
  points: number;
  lastGuessTime?: number;
}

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
}

export interface Vote {
  playerId: string;
  bossId: string;
  timestamp: number;
}

export type GamePhase = 'battle' | 'leaderboard' | 'voting' | 'paused' | 'intermission';

// ===== Game state =====

export interface GameState {
  phase: GamePhase;
  currentBoss: Boss | null;

  // --- Overlay-facing fields (what StreamOverlay needs) ---
  secretWordMasked: string;                 // masked, e.g., "_ _ _ _" or "– – – –"
  secretMeta?: string;                      // e.g., "7 letters • Space theme"
  recentGuesses: { user: string; text: string }[]; // last few guesses for the right panel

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
