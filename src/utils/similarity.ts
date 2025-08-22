// src/utils/similarity.ts
// Bridge to the embedding-powered scorer in ./semantic with a safe fallback.
// Backward compatible with old usage and signatures.

import type { Boss } from "../types/game";
import {
  getSecretProfile,
  similarityAndRank,
  type SimilarityOptions,
} from "./semantic";

export type SimilarityResult = { similarity: number; rank: number };

// ---------- tuning knobs ----------
const DEFAULT_LEXICAL_WEIGHT = 0.18; // typo forgiveness inside semantic.ts
const DEFAULT_HINT_WEIGHT = 0.15;    // theme/hint nudge inside semantic.ts
const MIN_VISIBLE_SIM = 0.05;        // avoid hard 0 when any signal exists
const THEME_FLOOR = 0.18;            // floor if obvious theme overlap
const THEME_POOL_BONUS = 0.05;       // small bump if guess ∈ boss.wordPool (both paths)

// ---------- tiny utils ----------
const normalize = (s: string) =>
  (s || "").toLowerCase().trim().replace(/\s+/g, " ");

const toKey = (x?: string) => (x || "").trim().toLowerCase();

type ProcessOpts =
  | { synonyms?: Record<string, string[]>; hints?: string[] }
  | Boss
  | undefined;

function isBoss(x: any): x is Boss {
  return x && typeof x === "object" && "id" in x && "wordPool" in x;
}

// ---------- local lexical fallback (no deps) ----------
/** quick Jaro-Winkler similarity (0..1) */
function jaroWinkler(aRaw: string, bRaw: string): number {
  const a = normalize(aRaw);
  const b = normalize(bRaw);
  if (a === b) return 1;

  const maxLen = Math.max(a.length, b.length);
  const m = Math.max(0, Math.floor(maxLen / 2) - 1);
  const matchesA = new Array(a.length).fill(false);
  const matchesB = new Array(b.length).fill(false);

  let matches = 0;
  for (let i = 0; i < a.length; i++) {
    const start = Math.max(0, i - m);
    const end = Math.min(i + m + 1, b.length);
    for (let j = start; j < end; j++) {
      if (!matchesB[j] && a[i] === b[j]) {
        matchesA[i] = true;
        matchesB[j] = true;
        matches++;
        break;
      }
    }
  }
  if (matches === 0) return 0;

  let t = 0;
  let k = 0;
  for (let i = 0; i < a.length; i++) {
    if (matchesA[i]) {
      while (!matchesB[k]) k++;
      if (a[i] !== b[k]) t++;
      k++;
    }
  }
  const jaro =
    (matches / a.length + matches / b.length + (matches - t / 2) / matches) / 3;

  // Winkler prefix boost (first 4 chars)
  let l = 0;
  for (; l < Math.min(4, a.length, b.length) && a[l] === b[l]; l++);
  return jaro + l * 0.1 * (1 - jaro);
}

/** bigram Jaccard similarity (0..1) */
function bigramJaccard(aRaw: string, bRaw: string): number {
  const a = ` ${normalize(aRaw)} `;
  const b = ` ${normalize(bRaw)} `;
  const A = new Set<string>();
  const B = new Set<string>();
  for (let i = 0; i < a.length - 1; i++) A.add(a.slice(i, i + 2));
  for (let i = 0; i < b.length - 1; i++) B.add(b.slice(i, i + 2));
  if (A.size === 0 && B.size === 0) return 1;
  let inter = 0;
  A.forEach((g) => {
    if (B.has(g)) inter++;
  });
  const union = A.size + B.size - inter;
  return union === 0 ? 0 : inter / union;
}

/** map similarity (0..1) to a Contexto-like rank (lower is better) */
function similarityToRank(sim: number): number {
  if (sim >= 0.98) return 1;
  if (sim >= 0.9) return 3;
  if (sim >= 0.8) return 7;
  if (sim >= 0.7) return 15;
  if (sim >= 0.6) return 30;
  if (sim >= 0.5) return 60;
  if (sim >= 0.4) return 120;
  if (sim >= 0.3) return 240;
  if (sim >= 0.2) return 400;
  return 600;
}

// ---------- main API ----------
/**
 * Modern semantic scorer with safe fallback:
 *   - 2-arg form: (guess, secret)
 *   - 3-arg form: (guess, secret, bossOrOpts)
 *       * Boss → small theme bump from wordPool
 *       * { synonyms?, hints? } → semantic hinting
 */
export async function processMultiWordGuess(
  guessRaw: string,
  secretRaw: string,
  bossOrOpts?: ProcessOpts
): Promise<SimilarityResult> {
  const guess = toKey(guessRaw);
  const secret = toKey(secretRaw);
  if (!guess || !secret) return { similarity: 0, rank: 999 };
  if (guess === secret) return { similarity: 1, rank: 1 };

  // Build semantic options (only if opts, not Boss)
  const semOpts: SimilarityOptions = {
    synonyms: !isBoss(bossOrOpts) ? bossOrOpts?.synonyms : undefined,
    hints: !isBoss(bossOrOpts) ? bossOrOpts?.hints : undefined,
    lexicalWeight: DEFAULT_LEXICAL_WEIGHT,
    hintWeight: DEFAULT_HINT_WEIGHT,
  };

  // --- Try semantic path; if anything goes wrong, fall back to lexical ---
  let similarity = 0;
  let rank = 999;

  try {
    const profile = await getSecretProfile(secret);
    const res = await similarityAndRank(profile, guess, semOpts);
    similarity = res.similarity;
    rank = res.rank;

    // If caller provided hints and guess clearly overlaps theme, apply floor
    if (semOpts.hints?.some((h) => guess.includes(h))) {
      similarity = Math.max(similarity, THEME_FLOOR);
    }
  } catch (_err) {
    // Fallback: Jaro-Winkler + bigram (matches your previous behavior)
    const jw = jaroWinkler(guess, secret);
    const bj = bigramJaccard(guess, secret);
    similarity = jw * 0.6 + bj * 0.4;
    rank = similarityToRank(similarity);
  }

  // Small theme bump if a Boss was provided and guess is in its pool (both paths)
  if (isBoss(bossOrOpts) && bossOrOpts.wordPool?.includes(guess)) {
    similarity += THEME_POOL_BONUS;
  }

  // UX niceties
  if (similarity > 0) similarity = Math.max(similarity, MIN_VISIBLE_SIM);
  similarity = Math.min(1, Math.max(0, similarity));

  return { similarity, rank };
}

// Backwards-compatible alias
export const computeSimilarity = processMultiWordGuess;

// Exact match checker
export function isCorrectGuess(guessRaw: string, secretRaw: string): boolean {
  return normalize(guessRaw) === normalize(secretRaw);
}

// Warmup: preloads the secret’s embedding/anchors so the first guess feels instant
export async function warmupSecret(secretRaw: string): Promise<void> {
  try {
    await getSecretProfile(toKey(secretRaw));
  } catch {
    // ignore; fallback will handle if semantic path isn’t ready
  }
}
