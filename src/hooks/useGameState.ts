// src/hooks/useGameState.ts
import { useState, useCallback, useEffect, useRef } from "react";
import type { GameState, Boss, Player, Guess } from "../types/game";
import { getRandomBosses, getBossById } from "../data/bosses";
import { processMultiWordGuess, warmupSecret } from "../utils/similarity";
import { maskSecret, buildSecretMeta } from "../types/game";
import type { GiftEffectType } from "../types/gifts";
// 🎁 gifting
import type { GiftEvent, QueuedEffect } from "../types/gifts";
import { GIFT_BALANCE } from "../data/gift_balance";

const LEADERBOARD_DURATION = 15; // seconds
const VOTING_DURATION = 30; // seconds
const INTERMISSION_DURATION = 5; // seconds (after a correct guess)

/* pick a new secret from boss pool, avoiding the previous word if possible */
function pickNewSecret(boss: Boss, exclude?: string): string {
  const pool = boss.wordPool.filter(
    (w) => w.toLowerCase() !== (exclude || "").toLowerCase()
  );
  const chosen =
    pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : boss.wordPool[0];
  return chosen || "";
}

const INITIAL_GAME_STATE: GameState = {
  phase: "paused",
  currentBoss: null,

  // Overlay fields
  secretWordMasked: maskSecret(""),
  secretMeta: undefined,
  recentGuesses: [],

  // Core
  secretWord: "",
  guesses: [],
  players: new Map(),
  leaderboard: [],
  votes: [],
  bossOptions: [],
  phaseTimer: 0,
  gameStartTime: 0,
  totalDamageDealt: 0,
} as GameState & {
  lastCorrect?: { username: string; profilePicture?: string };
  justSolvedWord?: string;
  nextSecretWord?: string;
  // gift temp fields (kept as any-expando to avoid touching GameState type)
  _doublePoints?: Map<string, number>; // playerId -> expiresAt
  _safeguard?: Map<string, number>;    // playerId -> expiresAt
  _voteBoost?: Set<string>;            // playerId (single-use this phase)
  _warmerUntil?: number;               // timestamp
  _frozenUntil?: number;               // timestamp
  _forceReroll?: boolean;              // flag for next-secret reroll
};

export function useGameState() {
  const [gameState, setGameState] = useState<GameState>(INITIAL_GAME_STATE);

  // prevent double-solve on same secret
  const roundIdRef = useRef<string>("");

  // 🎁 gifting helpers
  const giftStreaks = useRef<Map<string, number>>(new Map());  // username -> streak multiplier
  const giftLastTime = useRef<Map<string, number>>(new Map()); // username -> last ts
  const roundCaps = useRef<Record<string, number>>({});         // effectType -> used count
  const giftQueue = useRef<QueuedEffect[]>([]);
  const lastEffectAt = useRef<number>(0);

  function resetGiftCaps() { roundCaps.current = {}; }
  function resetGiftTemps(next: any) {
    // Clear per-round temp maps/flags
    next._doublePoints = new Map();
    next._safeguard = new Map();
    next._voteBoost = new Set();
    next._warmerUntil = 0;
    next._frozenUntil = 0;
    next._forceReroll = false;
  }

  /* ------------ PHASE CONTROLS ------------ */
  const startBossBattle = useCallback((bossId?: string) => {
    setGameState((prev) => {
      const baseBoss = bossId ? getBossById(bossId) : getRandomBosses(1)[0];
      if (!baseBoss) return prev;

      const boss: Boss = {
        ...baseBoss,
        currentHp:
          typeof baseBoss.currentHp === "number" ? baseBoss.currentHp : baseBoss.maxHp,
      };

      const secret = pickNewSecret(boss);
      roundIdRef.current = `${boss.id}-${Date.now()}`;

      const next: any = {
        ...prev,
        phase: "battle",
        currentBoss: boss,
        secretWord: secret,
        secretWordMasked: maskSecret(secret, "–"),
        secretMeta: buildSecretMeta(secret, boss.theme),
        recentGuesses: [],
        guesses: [],
        players: new Map(), // fresh round
        leaderboard: [],
        votes: [],
        bossOptions: [],
        phaseTimer: 0,
        gameStartTime: Date.now(),
        totalDamageDealt: 0,

        // clear helpers on fresh round
        lastCorrect: undefined,
        justSolvedWord: undefined,
        nextSecretWord: undefined,
      };

      resetGiftCaps();
      resetGiftTemps(next);

      // warm up embeddings for the secret (non-blocking)
      warmupSecret(secret).catch(() => { /* ignore */ });

      return next as GameState;
    });
  }, []);

  const pauseGame = useCallback(() => {
    setGameState((p) => ({ ...p, phase: "paused", phaseTimer: 0 }));
  }, []);

  const resetGame = useCallback(() => {
    setGameState({
      ...INITIAL_GAME_STATE,
      players: new Map(), // ensure a clean Map instance
    });
    resetGiftCaps();
  }, []);

  const forceNextPhase = useCallback(() => {
    setGameState((p) => ({ ...p, phaseTimer: 1 }));
  }, []);

  const setBossHp = useCallback((hp: number) => {
    setGameState((prev) => {
      if (!prev.currentBoss) return prev;
      return {
        ...prev,
        currentBoss: { ...prev.currentBoss, currentHp: Math.max(0, hp) },
      };
    });
  }, []);

  /* ------------ CHAT VOTE PARSER ------------ */
  function parseVoteIndex(text: string): number | null {
    const t = text.trim().toLowerCase();
    // accept: "1", "vote 2", "v3", "option 1" etc.
    const m = t.match(/(?:^|\s)(?:vote|v|option)?\s*([123])(?:\s|$)/);
    if (!m) return null;
    const idx = Number(m[1]) - 1; // 0-based
    return idx >= 0 && idx < 3 ? idx : null;
  }

  /* ------------ GUESS PROCESSING ------------ */
  const processGuess = useCallback(
    async (username: string, guessText: string, profilePicture?: string) => {
      const trimmed = (guessText || "").trim();
      if (!trimmed) return;

      /* === 1) VOTING VIA CHAT === */
      if (gameState.phase === "voting") {
        const idx = parseVoteIndex(trimmed);
        if (idx !== null && gameState.bossOptions[idx]) {
          const chosenId = gameState.bossOptions[idx].id;
          setGameState((prev) => {
            if (prev.phase !== "voting") return prev; // stale
            const playerId = username.toLowerCase();
            const filtered = prev.votes.filter((v) => v.playerId !== playerId);

            // 🎁 vote boost (single use per voting phase)
            const voteBoostSet: Set<string> = (prev as any)._voteBoost || new Set();
            const boosted = voteBoostSet.has(playerId);
            if (boosted) voteBoostSet.delete(playerId);

            // we store vote once; count multiplier is applied when tallying (could also duplicate)
            const votes = [...filtered, { playerId, bossId: chosenId, timestamp: Date.now() }];
            const next: any = { ...prev, votes, _voteBoost: voteBoostSet };

            // log to recent panel
            next.recentGuesses = [
              ...prev.recentGuesses,
              { user: username, text: boosted ? `voted ${idx + 1} (x3)` : `voted ${idx + 1}` },
            ].slice(-12);

            return next as GameState;
          });
        }
        return; // nothing else to do during voting
      }

      /* === 2) BATTLE GUESS === */
      if (gameState.phase !== "battle" || !gameState.currentBoss) return;

      // semantic scoring (theme-aware if you pass hints/synonyms via similarity.ts opts)
      const sim = await processMultiWordGuess(trimmed, gameState.secretWord);
      let similarity = sim.similarity;
      let rank = sim.rank;

      setGameState((prev) => {
        if (prev.phase !== "battle" || !prev.currentBoss || !prev.secretWord) return prev;

        const playerId = username.toLowerCase();
        const timestamp = Date.now();

        // temp flags
        const doublePoints: Map<string, number> = (prev as any)._doublePoints || new Map();
        const safeguard: Map<string, number> = (prev as any)._safeguard || new Map();

        // get or create player
        let player = (prev.players as Map<string, Player>).get(playerId);
        if (!player) {
          player = {
            id: playerId,
            username,
            profilePicture,
            correctGuesses: 0,
            totalGuesses: 0,
            points: 0,
            lastGuessTime: timestamp,
          };
        }

        const isCorrect =
          trimmed.toLowerCase() === prev.secretWord.trim().toLowerCase();

        // apply safeguard if active and not correct
        const now = Date.now();
        const guardActive = (safeguard.get(playerId) || 0) > now;
        if (!isCorrect && guardActive && rank > 40) {
          rank = 40; // clamp
        }

        // create guess record
        const guess: Guess = {
          id: `${playerId}-${timestamp}`,
          playerId,
          username,
          word: trimmed,
          timestamp,
          similarity,
          rank,
          isCorrect,
          points: 0,
        };

        // points: closeness + speed + rank bonus (only for correct)
        const timeSinceStart = timestamp - prev.gameStartTime;
        const base = Math.round(similarity * 100);
        const rankBonus = Math.max(0, 50 - rank);
        const speedBonus = Math.max(0, 30 - Math.floor(timeSinceStart / 1000));
        let points = isCorrect ? base + rankBonus + speedBonus : 0;

        // double points if active
        const dpActive = (doublePoints.get(playerId) || 0) > now;
        if (dpActive) points = Math.round(points * 2);

        guess.points = points;

        // update player
        const updatedPlayer: Player = {
          ...player,
          totalGuesses: player.totalGuesses + 1,
          correctGuesses: player.correctGuesses + (isCorrect ? 1 : 0),
          points: player.points + points,
          lastGuessTime: timestamp,
        };

        const newPlayers = new Map(prev.players as Map<string, Player>);
        newPlayers.set(playerId, updatedPlayer);

        let newState: GameState & {
          lastCorrect?: { username: string; profilePicture?: string };
          justSolvedWord?: string;
          nextSecretWord?: string;
          _doublePoints?: Map<string, number>;
          _safeguard?: Map<string, number>;
        } = {
          ...(prev as any),
          players: newPlayers,
          guesses: [...prev.guesses, guess].slice(-50),
          recentGuesses: [...prev.recentGuesses, { user: username, text: trimmed }].slice(-12),
          _doublePoints: doublePoints,
          _safeguard: safeguard,
        };

        if (isCorrect) {
          // deal damage
          const damage = 10;
          const newHp = Math.max(0, (prev.currentBoss?.currentHp || 0) - damage);
          const bossAfter = { ...prev.currentBoss!, currentHp: newHp };

          // buffer the NEXT secret but DO NOT promote yet
          const nextSecret = pickNewSecret(prev.currentBoss!, prev.secretWord);

          // mark last correct for intermission banner + solved display
          newState.lastCorrect = {
            username,
            profilePicture: profilePicture || player?.profilePicture,
          };
          newState.justSolvedWord = prev.secretWord;   // show "b a l l" in intermission
          newState.nextSecretWord = nextSecret;        // becomes live after intermission

          roundIdRef.current = `${prev.currentBoss!.id}-${Date.now()}`;

          newState = {
            ...newState,
            currentBoss: bossAfter,
            totalDamageDealt: prev.totalDamageDealt + damage,

            // enter intermission & clear visible guesses
            phase: "intermission",
            phaseTimer: INTERMISSION_DURATION,
            guesses: [],
            recentGuesses: [],
          };

          // If boss dies -> leaderboard
          if (newHp <= 0) {
            const leaderboard = Array.from(newPlayers.values())
              .filter((p) => p.correctGuesses > 0)
              .sort((a, b) => b.points - a.points)
              .slice(0, 10);

            newState = {
              ...newState,
              phase: "leaderboard",
              phaseTimer: LEADERBOARD_DURATION,
              leaderboard,
            };
          }
        }

        return newState as GameState;
      });
    },
    [
      gameState.phase,
      gameState.bossOptions,
      gameState.currentBoss,
      gameState.secretWord,
      gameState.gameStartTime,
    ]
  );

  /* ------------ EXPLICIT VOTE BUTTONS (admin page) ------------ */
  const processVote = useCallback((username: string, bossId: string) => {
    setGameState((prev) => {
      if (prev.phase !== "voting") return prev;
      const playerId = username.toLowerCase();

      // vote weight x3 if flagged
      const voteBoostSet: Set<string> = (prev as any)._voteBoost || new Set();
      const boosted = voteBoostSet.has(playerId);
      if (boosted) voteBoostSet.delete(playerId);

      // store the vote once; we handle the weight during tally (below)
      const filtered = prev.votes.filter((v) => v.playerId !== playerId);
      const votes = [...filtered, { playerId, bossId, timestamp: Date.now() }];

      // log it
      const recent = [
        ...prev.recentGuesses,
        { user: username, text: boosted ? "voted (x3)" : "voted" },
      ].slice(-12);

      return { ...prev, votes, recentGuesses: recent, _voteBoost: voteBoostSet };
    });
  }, []);

  /* ------------ START VOTING ------------ */
  const startVotingPhase = useCallback(() => {
    setGameState((prev) => {
      const bossOptions = getRandomBosses(
        3,
        prev.currentBoss ? [prev.currentBoss.id] : []
      );
      return {
        ...prev,
        phase: "voting",
        phaseTimer: VOTING_DURATION,
        bossOptions,
        votes: [],
      };
    });
  }, []);

  /* ------------ GIFT SYSTEM ------------ */

  function computeGiftPower(ev: GiftEvent): number {
    const now = ev.timestamp || Date.now();
    const last = giftLastTime.current.get(ev.username) || 0;
    const within = now - last <= GIFT_BALANCE.streakWindowMs;

    let streak = giftStreaks.current.get(ev.username) || 1.0;
    if (within) streak = Math.min(GIFT_BALANCE.streakCap, streak + GIFT_BALANCE.streakStep);
    else streak = 1.0;

    giftStreaks.current.set(ev.username, streak);
    giftLastTime.current.set(ev.username, now);

    const gp = Math.round(
      GIFT_BALANCE.base *
      Math.log1p(ev.diamonds) *
      GIFT_BALANCE.streamMultiplier *
      streak
    );
    return Math.max(1, gp);
  }

  function convertGPtoEffects(gp: number, username: string): QueuedEffect[] {
    const out: QueuedEffect[] = [];
    const useCap = (type: GiftEffectType) => {
  const cap = GIFT_BALANCE.caps[type] ?? Infinity;  // <- no cast needed
  const used = roundCaps.current[type] ?? 0;
  if (used >= cap) return false;
  roundCaps.current[type] = used + 1;
  return true;
};

    // Greedy spending order (tweak as you like)
    while (gp > 0) {
      if (gp >= GIFT_BALANCE.costs.DoublePoints && useCap("DoublePoints")) {
        gp -= GIFT_BALANCE.costs.DoublePoints;
        out.push({ type: "DoublePoints", username, durationMs: GIFT_BALANCE.payloads.doublePointsMs });
        continue;
      }
      if (gp >= GIFT_BALANCE.costs.RevealLetter && useCap("RevealLetter")) {
        gp -= GIFT_BALANCE.costs.RevealLetter;
        out.push({ type: "RevealLetter" });
        continue;
      }
      if (gp >= GIFT_BALANCE.costs.WarmerHint && useCap("WarmerHint")) {
        gp -= GIFT_BALANCE.costs.WarmerHint;
        out.push({ type: "WarmerHint", durationMs: GIFT_BALANCE.payloads.warmerMs });
        continue;
      }
      if (gp >= GIFT_BALANCE.costs.DamageBurst) {
        gp -= GIFT_BALANCE.costs.DamageBurst;
        out.push({ type: "DamageBurst", amount: GIFT_BALANCE.payloads.damageAmount });
        continue;
      }
      if (gp >= GIFT_BALANCE.costs.FreezeTimer && useCap("FreezeTimer")) {
        gp -= GIFT_BALANCE.costs.FreezeTimer;
        out.push({ type: "FreezeTimer", durationMs: GIFT_BALANCE.payloads.freezeMs });
        continue;
      }
      if (gp >= GIFT_BALANCE.costs.VoteBoost) {
        gp -= GIFT_BALANCE.costs.VoteBoost;
        out.push({ type: "VoteBoost", username });
        continue;
      }
      if (gp >= GIFT_BALANCE.costs.RerollSecret && useCap("RerollSecret")) {
        gp -= GIFT_BALANCE.costs.RerollSecret;
        out.push({ type: "RerollSecret" });
        continue;
      }
      break;
    }
    return out;
  }

  // public entry: call this when you receive a TikTok gift
  const processGift = useCallback((ev: GiftEvent) => {
    const gp = computeGiftPower(ev);
    const effects = convertGPtoEffects(gp, ev.username);

    // queue effects; throttle application to avoid UI spam (apply at most every 250ms)
    giftQueue.current.push(...effects);

    const now = Date.now();
    if (now - lastEffectAt.current >= 250) {
      // apply immediately if throttle window passed
      lastEffectAt.current = now;
      applyNextGiftEffect(ev);
    } else {
      // otherwise schedule soon
      setTimeout(() => applyNextGiftEffect(ev), 260);
    }
  }, []);

  function applyNextGiftEffect(evSource: GiftEvent) {
    const fx = giftQueue.current.shift();
    if (!fx) return;

    setGameState(prev => {
      const next: any = { ...(prev as any) };

      switch (fx.type) {
        case "RevealLetter": {
          if (next.secretWord && next.secretWordMasked) {
            const secret: string = next.secretWord;
            const maskedArr = next.secretWordMasked.split(" ");
            // find first unrevealed
            let idx = -1;
            for (let i = 0; i < maskedArr.length; i++) {
              if (maskedArr[i] === "_" || maskedArr[i] === "–" || maskedArr[i] === "-") {
                idx = i; break;
              }
            }
            if (idx >= 0 && idx < secret.length) {
              maskedArr[idx] = secret[idx].toUpperCase();
              next.secretWordMasked = maskedArr.join(" ");
            }
          }
          next.recentGuesses = [
            ...next.recentGuesses,
            { user: evSource.username, text: "🎁 revealed a letter!" },
          ].slice(-12);
          break;
        }
        case "WarmerHint": {
          next._warmerUntil = Math.max(next._warmerUntil || 0, Date.now() + fx.durationMs);
          next.recentGuesses = [
            ...next.recentGuesses,
            { user: evSource.username, text: "🔥 warmer hints enabled (10s)" },
          ].slice(-12);
          break;
        }
        case "DamageBurst": {
          if (next.currentBoss) {
            next.currentBoss = {
              ...next.currentBoss,
              currentHp: Math.max(0, next.currentBoss.currentHp - fx.amount),
            };
            next.totalDamageDealt = next.totalDamageDealt + fx.amount;
          }
          next.recentGuesses = [
            ...next.recentGuesses,
            { user: evSource.username, text: `💥 dealt ${fx.amount} damage` },
          ].slice(-12);
          break;
        }
        case "FreezeTimer": {
          next._frozenUntil = Math.max(next._frozenUntil || 0, Date.now() + fx.durationMs);
          next.recentGuesses = [
            ...next.recentGuesses,
            { user: evSource.username, text: "🧊 froze the timer" },
          ].slice(-12);
          break;
        }
        case "DoublePoints": {
          const map: Map<string, number> = next._doublePoints || new Map();
          map.set(fx.username.toLowerCase(), Date.now() + fx.durationMs);
          next._doublePoints = map;
          next.recentGuesses = [
            ...next.recentGuesses,
            { user: evSource.username, text: "✨ double points (10s)" },
          ].slice(-12);
          break;
        }
        case "RankSafeguard": {
          const map: Map<string, number> = next._safeguard || new Map();
          map.set(fx.username.toLowerCase(), Date.now() + fx.durationMs);
          next._safeguard = map;
          next.recentGuesses = [
            ...next.recentGuesses,
            { user: evSource.username, text: "🛡️ rank safeguard (10s)" },
          ].slice(-12);
          break;
        }
        case "VoteBoost": {
          const set: Set<string> = next._voteBoost || new Set();
          set.add(evSource.username.toLowerCase());
          next._voteBoost = set;
          next.recentGuesses = [
            ...next.recentGuesses,
            { user: evSource.username, text: "📣 vote weight x3" },
          ].slice(-12);
          break;
        }
        case "RerollSecret": {
          next._forceReroll = true;
          next.recentGuesses = [
            ...next.recentGuesses,
            { user: evSource.username, text: "🔁 reroll the next word" },
          ].slice(-12);
          break;
        }
      }

      return next as GameState;
    });

    // schedule next effect if any remain
    const now = Date.now();
    lastEffectAt.current = now;
    if (giftQueue.current.length > 0) {
      setTimeout(() => applyNextGiftEffect(evSource), 260);
    }
  }

  /* ------------ PHASE TIMER ------------ */
  useEffect(() => {
    if (gameState.phaseTimer <= 0) return;
    const t = setInterval(() => {
      setGameState((prev) => {
        // 🧊 Freeze support: skip decrement if frozen
        const frozen = (prev as any)._frozenUntil && Date.now() < (prev as any)._frozenUntil;
        if (frozen) return { ...prev };

        if (prev.phaseTimer <= 1) {
          // transitions at timer end
          if (prev.phase === "leaderboard") {
            const bossOptions = getRandomBosses(
              3,
              prev.currentBoss ? [prev.currentBoss.id] : []
            );
            return {
              ...prev,
              phase: "voting",
              phaseTimer: VOTING_DURATION,
              bossOptions,
              votes: [],
            };
          }

          if (prev.phase === "voting") {
            // pick winner with weight (x3 if boost flag present)
            const counts = new Map<string, number>();
            const boostSet: Set<string> = (prev as any)._voteBoost || new Set();
            prev.votes.forEach((v) => {
              const weight = boostSet.has(v.playerId) ? 3 : 1;
              counts.set(v.bossId, (counts.get(v.bossId) || 0) + weight);
            });

            let winner = prev.bossOptions[0]?.id;
            let max = -1;
            counts.forEach((c, id) => {
              if (c > max) {
                max = c;
                winner = id;
              }
            });

            const baseBoss = winner ? getBossById(winner) : getRandomBosses(1)[0];
            if (!baseBoss) return { ...prev, phaseTimer: 0 } as GameState;

            const boss: Boss = {
              ...baseBoss,
              currentHp:
                typeof baseBoss.currentHp === "number"
                  ? baseBoss.currentHp
                  : baseBoss.maxHp,
            };

            const secret = pickNewSecret(boss);
            roundIdRef.current = `${boss.id}-${Date.now()}`;

            const next: any = {
              ...(prev as any),
              phase: "battle",
              currentBoss: boss,
              secretWord: secret,
              secretWordMasked: maskSecret(secret, "–"),
              secretMeta: buildSecretMeta(secret, boss.theme),
              recentGuesses: [],
              guesses: [],
              players: new Map(),
              leaderboard: [],
              votes: [],
              bossOptions: [],
              phaseTimer: 0,
              gameStartTime: Date.now(),
              totalDamageDealt: 0,
              // clear helpers when a new boss starts fresh
              lastCorrect: undefined,
              justSolvedWord: undefined,
              nextSecretWord: undefined,
            };

            resetGiftCaps();
            resetGiftTemps(next);
            warmupSecret(secret).catch(() => {});

            return next as GameState;
          }

          if (prev.phase === "intermission") {
            // resume battle with buffered secret (with optional forced reroll)
            const forceReroll = (prev as any)._forceReroll;
            let nextSecret: string | undefined = (prev as any).nextSecretWord;

            if (forceReroll && prev.currentBoss) {
              // pick a different word than the buffered one
              nextSecret = pickNewSecret(prev.currentBoss, (prev as any).nextSecretWord);
            }

            const live =
              nextSecret ||
              (prev.currentBoss
                ? pickNewSecret(prev.currentBoss, prev.secretWord)
                : prev.secretWord);

            const next: any = {
              ...(prev as any),
              phase: "battle",
              phaseTimer: 0,
              secretWord: live,
              secretWordMasked: maskSecret(live, "–"),
              secretMeta: buildSecretMeta(live, prev.currentBoss?.theme || ""),
              justSolvedWord: undefined,
              nextSecretWord: undefined,
              _forceReroll: false,
            };

            warmupSecret(live).catch(() => {});
            return next as GameState;
          }
        }

        return { ...prev, phaseTimer: prev.phaseTimer - 1 };
      });
    }, 1000);
    return () => clearInterval(t);
  }, [gameState.phaseTimer]);

   return {
    gameState,
    processGuess,
    processVote,
    startBossBattle,
    startVotingPhase,
    pauseGame,
    resetGame,
    forceNextPhase,
    setBossHp,
    processGift,
  };
}