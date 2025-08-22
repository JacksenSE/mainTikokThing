// src/utils/semantic.ts
// Embedding-powered semantic similarity (Contexto-like).
// Runs in-browser with @xenova/transformers (MiniLM). No API key needed.
//
// Upgrades:
// - Multi-word handling (phrase, best token, best bigram; max taken)
// - Light normalization + tiny stemmer
// - Typo-robust fallback via Jaro-Winkler lexical similarity
// - Optional context boosts (synonyms, keyword hints)
// - Same public API (getSecretProfile, similarityAndRank)

let extractorPromise: Promise<any> | null = null;
const embedCache = new Map<string, Float32Array>();

type Extractor = (text: string, opts: any) => Promise<{ data: Float32Array }>;

const FALLBACK_ANCHORS = [
  "time","year","people","day","world","life","hand","water","river","lake","sea","ocean","beach",
  "storm","wave","ship","fish","blue","dark","light","night","dawn","dusk","morning","evening",
  "sun","moon","star","sky","cloud","rain","snow","fire","stone","metal","wood","forest","tree",
  "leaf","flower","animal","dog","cat","bird","whale","dolphin","shark","coral","island",
  "city","country","house","home","room","school","work","money","story","book","history",
  "music","sound","voice","song","art","painting","image","picture","computer","screen",
  "internet","link","online","digital","game","player","team","win","loss","war","peace"
];

function normalizeKey(t: string) {
  return (t || "").trim().toLowerCase();
}

// --- tiny tokenizer / normalizer / micro-stemmer (no deps) ---
function normalize(text: string): string {
  const x = (text || "").toLowerCase().trim();
  const y = x.replace(/[^a-z0-9\s\-']/g, ""); // strip punctuation
  // naive suffix trimming (kept conservative)
  return y
    .replace(/\b([a-z]{3,})(ing|ers|er|ies|ied|ed|ly|ness|ments|ment|s)\b/g, (_m, root) => root)
    .replace(/\s+/g, " ")
    .trim();
}

function tokensOf(s: string): string[] {
  return normalize(s).split(/\s+/).filter(Boolean);
}

function bigramsOf(toks: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < toks.length - 1; i++) out.push(`${toks[i]} ${toks[i + 1]}`);
  return out;
}

// Jaro-Winkler for lexical fallback (typos/near-spellings)
function jaroWinkler(aRaw: string, bRaw: string): number {
  const a = normalize(aRaw), b = normalize(bRaw);
  if (a === b) return 1;
  const al = a.length, bl = b.length;
  if (!al || !bl) return 0;

  const matchDist = Math.floor(Math.max(al, bl) / 2) - 1;
  const aMatches = new Array(al).fill(false);
  const bMatches = new Array(bl).fill(false);

  let matches = 0;
  for (let i = 0; i < al; i++) {
    const start = Math.max(0, i - matchDist);
    const end = Math.min(i + matchDist + 1, bl);
    for (let j = start; j < end; j++) {
      if (bMatches[j]) continue;
      if (a[i] !== b[j]) continue;
      aMatches[i] = true;
      bMatches[j] = true;
      matches++;
      break;
    }
  }
  if (!matches) return 0;

  let t = 0, k = 0;
  for (let i = 0; i < al; i++) {
    if (!aMatches[i]) continue;
    while (!bMatches[k]) k++;
    if (a[i] !== b[k]) t++;
    k++;
  }
  const m = matches;
  const jaro = (m / al + m / bl + (m - t / 2) / m) / 3;

  let prefix = 0;
  const maxPrefix = 4;
  for (let i = 0; i < Math.min(maxPrefix, al, bl); i++) {
    if (a[i] === b[i]) prefix++;
    else break;
  }
  return jaro + prefix * 0.1 * (1 - jaro);
}

// --- embeddings ---
async function getExtractor(): Promise<Extractor> {
  if (!extractorPromise) {
    extractorPromise = (async () => {
      const { pipeline } = await import("@xenova/transformers");
      return pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
    })();
  }
  return extractorPromise as unknown as Extractor;
}

export async function getEmbedding(text: string): Promise<Float32Array> {
  const key = normalizeKey(text);
  const cached = embedCache.get(key);
  if (cached) return cached;

  const extractor = await getExtractor();
  const output = await extractor(key, { pooling: "mean", normalize: true });
  const vec: Float32Array = output.data as unknown as Float32Array;
  embedCache.set(key, vec);
  return vec;
}

function cosineNormalized(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return (dot + 1) / 2; // map [-1,1] → [0,1]
}

// --- anchors loading & caching ---
let anchorsPromise: Promise<string[]> | null = null;
export async function loadAnchors(): Promise<string[]> {
  if (anchorsPromise) return anchorsPromise;

  anchorsPromise = (async () => {
    try {
      const res = await fetch("/words-10k.txt", { cache: "force-cache" });
      if (!res.ok) throw new Error("no list");
      const txt = await res.text();
      const list = txt
        .split(/\r?\n/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      if (list.length >= 500) return list.slice(0, 10000);
      return FALLBACK_ANCHORS;
    } catch {
      return FALLBACK_ANCHORS;
    }
  })();

  return anchorsPromise;
}

export type SecretProfile = {
  secret: string;
  secretVec: Float32Array;
  anchors: string[];
  anchorSims: Float32Array; // similarity(secret, anchor[i]) ∈ [0,1]
};

const secretProfileCache = new Map<string, Promise<SecretProfile>>();

export async function getSecretProfile(secretWord: string): Promise<SecretProfile> {
  const key = normalizeKey(secretWord);
  const cached = secretProfileCache.get(key);
  if (cached) return cached;

  const p = (async () => {
    const [secretVec, anchors] = await Promise.all([getEmbedding(key), loadAnchors()]);

    // Compute anchor similarities in controlled batches
    const sims = new Float32Array(anchors.length);
    const BATCH = 16;
    for (let i = 0; i < anchors.length; i += BATCH) {
      const slice = anchors.slice(i, i + BATCH);
      const vecs = await Promise.all(slice.map(getEmbedding));
      for (let j = 0; j < vecs.length; j++) {
        sims[i + j] = cosineNormalized(secretVec, vecs[j]);
      }
    }

    return { secret: key, secretVec, anchors, anchorSims: sims };
  })();

  secretProfileCache.set(key, p);
  return p;
}

// --- options to guide semantics without hard dependencies on other files ---
export type SimilarityOptions = {
  /** Exact synonyms for the secret → immediate high score (e.g., { witch: ["sorceress","mage"] }) */
  synonyms?: Record<string, string[]>;
  /** Contextual hints that should mildly increase similarity if present in the guess */
  hints?: string[]; // e.g., ["magic","spell","cauldron"]
  /** Weight for the lexical fallback (0..1). Default 0.15 */
  lexicalWeight?: number;
  /** Weight for hint presence bonus (0..1). Default 0.1 */
  hintWeight?: number;
};

// Helper: quick synonym hit check
function hasSynonymHit(secret: string, guess: string, synonyms?: Record<string, string[]>) {
  if (!synonyms) return false;
  const key = normalize(secret);
  const list = synonyms[key] || [];
  const g = normalize(guess);
  return list.some((s) => normalize(s) === g);
}

// Helper: mild bonus if any hint token appears in guess
function hintBonus(guessTokens: string[], hints?: string[]) {
  if (!hints || hints.length === 0) return 0;
  const hset = new Set(hints.map((h) => normalize(h)));
  return guessTokens.some((t) => hset.has(t)) ? 1 : 0;
}

/**
 * Compute similarity & rank for a guess against a profiled secret.
 * - Uses phrase embedding, best-token, best-bigram; takes the max
 * - Applies optional synonym short-circuit and hint bonus
 * - Blends a small lexical fallback (Jaro-Winkler) for typos
 *
 * Returns:
 *  { similarity: 0..1, rank: 1..N }
 */
export async function similarityAndRank(
  profile: SecretProfile,
  guessText: string,
  opts: SimilarityOptions = {}
): Promise<{ similarity: number; rank: number }> {
  const { synonyms, hints, lexicalWeight = 0.15, hintWeight = 0.1 } = opts;

  const guessNorm = normalize(guessText);
  if (!guessNorm) return { similarity: 0, rank: profile.anchors.length + 1 };

  // 0) Exact or synonym → fast-path high score
  if (guessNorm === profile.secret || hasSynonymHit(profile.secret, guessNorm, synonyms)) {
    return { similarity: 0.97, rank: 1 };
  }

  // 1) Embedding sims for phrase, tokens, and bigrams (take max)
  const toks = tokensOf(guessNorm);
  const bigs = bigramsOf(toks);

  // phrase
  const phraseVec = await getEmbedding(guessNorm);
  let bestSim = cosineNormalized(profile.secretVec, phraseVec);

  // best token
  if (toks.length > 0) {
    const tokenVecs = await Promise.all(toks.map(getEmbedding));
    for (const v of tokenVecs) {
      const s = cosineNormalized(profile.secretVec, v);
      if (s > bestSim) bestSim = s;
    }
  }

  // best bigram
  if (bigs.length > 0) {
    const bigVecs = await Promise.all(bigs.map(getEmbedding));
    for (const v of bigVecs) {
      const s = cosineNormalized(profile.secretVec, v);
      if (s > bestSim) bestSim = s;
    }
  }

  // 2) Lexical fallback (tiny blend) for typos / near-misses
  const lex = jaroWinkler(profile.secret, guessNorm);
  let blended = Math.min(1, Math.max(0, bestSim * (1 - lexicalWeight) + lex * lexicalWeight));

  // 3) Hint presence bonus (gentle)
  if (hintBonus(toks, hints)) {
    blended = Math.min(1, blended + hintWeight * (1 - blended));
  }

  // 4) Anchor rank (how many anchors beat this similarity)
  let better = 0;
  const arr = profile.anchorSims;
  for (let i = 0; i < arr.length; i++) if (arr[i] > blended) better++;
  const rank = better + 1;

  return { similarity: blended, rank };
}
