// src/hooks/useGameState.ts
import { useState, useCallback, useEffect, useRef } from "react";
import type { GameState, Boss, Player, Guess, MiniEvent, AllyNPC, TeamBattle, Animation } from "../types/game";
import { getRandomBosses, getBossById, getMegaBoss } from "../data/bosses";
import { getRandomEvent, isEventActive } from "../data/mini_events";
import { createAlly } from "../data/ally_npcs";
import { processMultiWordGuess, warmupSecret } from "../utils/similarity";
import { maskSecret, buildSecretMeta, calculateRank } from "../types/game";
import { audioManager, SFX, ANNOUNCEMENTS } from "../utils/audio";
import { animationManager } from "../utils/animations";
import type { GiftEffectType } from "../types/gifts";
import type { GiftEvent, QueuedEffect } from "../types/gifts";
import { GIFT_BALANCE } from "../data/gift_balance";

const LEADERBOARD_DURATION = 15; // seconds
const VOTING_DURATION = 30; // seconds
const INTERMISSION_DURATION = 5; // seconds (after a correct guess)
const EVENT_INTERVAL = 120000; // 2 minutes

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
  
  // 🆕 Enhanced features
  bossCount: 0,
  nextEventTime: Date.now() + EVENT_INTERVAL,
  giftLeaderboard: [],
  allies: [],
  season: 1,
  backgroundTheme: 'default',
  audioEnabled: true,
  pendingAnimations: [],
} as GameState & {
  lastCorrect?: { username: string; profilePicture?: string };
  justSolvedWord?: string;
  nextSecretWord?: string;
  // gift temp fields
  _doublePoints?: Map<string, number>;
  _safeguard?: Map<string, number>;
  _voteBoost?: Set<string>;
  _warmerUntil?: number;
  _frozenUntil?: number;
  _forceReroll?: boolean;
  _giftStormActive?: boolean;
  _giftStormCount?: number;
  _giftStormStart?: number;
};

export function useGameState() {
  const [gameState, setGameState] = useState<GameState>(INITIAL_GAME_STATE);

  // prevent double-solve on same secret
  const roundIdRef = useRef<string>("");

  // 🎁 gifting helpers
  const giftStreaks = useRef<Map<string, number>>(new Map());
  const giftLastTime = useRef<Map<string, number>>(new Map());
  const roundCaps = useRef<Record<string, number>>({});
  const giftQueue = useRef<QueuedEffect[]>([]);
  const lastEffectAt = useRef<number>(0);
  const giftLeaderboardRef = useRef<Map<string, number>>(new Map());

  function resetGiftCaps() { roundCaps.current = {}; }
  function resetGiftTemps(next: any) {
    next._doublePoints = new Map();
    next._safeguard = new Map();
    next._voteBoost = new Set();
    next._warmerUntil = 0;
    next._frozenUntil = 0;
    next._forceReroll = false;
    next._giftStormActive = false;
    next._giftStormCount = 0;
    next._giftStormStart = 0;
  }

  // 🆕 Boss AI - attacks periodically
  useEffect(() => {
    if (gameState.phase !== 'battle' || !gameState.currentBoss) return;

    const interval = setInterval(() => {
      setGameState(prev => {
        if (prev.phase !== 'battle' || !prev.currentBoss) return prev;

        const now = Date.now();
        const boss = prev.currentBoss;
        const timeSinceLastAttack = now - (boss.lastAttackTime || 0);

        // Check if any ability is ready
        for (const ability of boss.abilities) {
          if (timeSinceLastAttack >= ability.cooldownMs) {
            // Execute boss attack
            const next: any = { ...prev };
            next.currentBoss = { ...boss, lastAttackTime: now };

            // Apply ability effect
            switch (ability.effect) {
              case 'drain_points': {
                const players = Array.from(prev.players.values());
                const targets = players
                  .sort(() => Math.random() - 0.5)
                  .slice(0, Math.min(5, players.length));
                
                const newPlayers = new Map(prev.players);
                targets.forEach(player => {
                  const drained = Math.min(player.points, ability.power);
                  newPlayers.set(player.id, {
                    ...player,
                    points: Math.max(0, player.points - drained)
                  });
                });
                next.players = newPlayers;
                
                audioManager.playSFX(SFX.BOSS_ATTACK);
                audioManager.speak(`${ability.name}!`);
                animationManager.triggerBossAttack();
                break;
              }
              case 'stun_guessing': {
                const stunUntil = now + ability.power;
                const newPlayers = new Map(prev.players);
                prev.players.forEach((player, id) => {
                  newPlayers.set(id, {
                    ...player,
                    isStunned: true,
                    stunnedUntil: stunUntil
                  });
                });
                next.players = newPlayers;
                
                audioManager.playSFX(SFX.BOSS_ATTACK);
                audioManager.speak(`${ability.name}! Guessing stunned!`);
                break;
              }
              case 'heal_boss': {
                next.currentBoss.currentHp = Math.min(
                  boss.maxHp,
                  boss.currentHp + ability.power
                );
                audioManager.playSFX(SFX.LEVEL_UP);
                break;
              }
              case 'scramble_word': {
                // Temporarily scramble the display
                const scrambled = next.secretWordMasked
                  .split(' ')
                  .sort(() => Math.random() - 0.5)
                  .join(' ');
                next.secretWordMasked = scrambled;
                
                // Restore after duration
                setTimeout(() => {
                  setGameState(s => ({
                    ...s,
                    secretWordMasked: maskSecret(s.secretWord, "–")
                  }));
                }, ability.power);
                
                audioManager.playSFX(SFX.BOSS_ATTACK);
                break;
              }
            }

            next.recentGuesses = [
              ...prev.recentGuesses,
              { user: '🔥 BOSS', text: `used ${ability.name}!` }
            ].slice(-12);

            return next as GameState;
          }
        }

        return prev;
      });
    }, 5000); // Check every 5 seconds

    return () => clearInterval(interval);
  }, [gameState.phase, gameState.currentBoss?.id]);

  // 🆕 Mini Events - trigger every 2 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      setGameState(prev => {
        if (prev.phase !== 'battle' || Date.now() < prev.nextEventTime) return prev;

        const event = getRandomEvent();
        audioManager.playSFX(SFX.EVENT_START);
        
        switch (event.effect) {
          case 'double_damage':
            audioManager.speak(ANNOUNCEMENTS.EVENT_LIGHTNING);
            break;
          case 'word_storm':
            audioManager.speak(ANNOUNCEMENTS.EVENT_STORM);
            break;
          case 'mirror_mode':
            audioManager.speak(ANNOUNCEMENTS.EVENT_MIRROR);
            break;
        }

        return {
          ...prev,
          currentEvent: event,
          nextEventTime: Date.now() + EVENT_INTERVAL
        };
      });
    }, 10000); // Check every 10 seconds

    return () => clearInterval(interval);
  }, []);

  // 🆕 Ally NPCs - auto attack
  useEffect(() => {
    if (gameState.allies.length === 0 || gameState.phase !== 'battle') return;

    const interval = setInterval(() => {
      setGameState(prev => {
        if (prev.phase !== 'battle' || !prev.currentBoss) return prev;

        const now = Date.now();
        let totalDamage = 0;
        const updatedAllies: AllyNPC[] = [];

        prev.allies.forEach(ally => {
          // Check if ally expired
          if (now - (ally.lastAttack || 0) > ally.duration) return;

          // Check if ally should attack
          if (now - (ally.lastAttack || 0) >= ally.attackInterval) {
            totalDamage += ally.damage;
            updatedAllies.push({
              ...ally,
              lastAttack: now
            });
          } else {
            updatedAllies.push(ally);
          }
        });

        if (totalDamage === 0) {
          return { ...prev, allies: updatedAllies };
        }

        const newHp = Math.max(0, prev.currentBoss.currentHp - totalDamage);
        const bossAfter = { ...prev.currentBoss, currentHp: newHp };

        audioManager.playSFX(SFX.BOSS_HIT);

        return {
          ...prev,
          currentBoss: bossAfter,
          totalDamageDealt: prev.totalDamageDealt + totalDamage,
          allies: updatedAllies,
          recentGuesses: [
            ...prev.recentGuesses,
            { user: '⚔️ ALLIES', text: `dealt ${totalDamage} damage!` }
          ].slice(-12)
        };
      });
    }, 1000); // Check every second

    return () => clearInterval(interval);
  }, [gameState.allies.length, gameState.phase]);

  /* ------------ PHASE CONTROLS ------------ */
  const startBossBattle = useCallback((bossId?: string) => {
    setGameState((prev) => {
      const bossCount = prev.bossCount + 1;
      
      // Check for mega boss every 10th encounter
      let baseBoss: Boss | null = null;
      if (bossCount % 10 === 0) {
        baseBoss = getMegaBoss(bossCount);
        if (baseBoss) {
          audioManager.speak(ANNOUNCEMENTS.MEGA_BOSS);
        }
      }
      
      if (!baseBoss) {
        baseBoss = bossId ? getBossById(bossId) : getRandomBosses(1)[0];
      }
      
      if (!baseBoss) return prev;

      const boss: Boss = {
        ...baseBoss,
        currentHp: baseBoss.currentHp || baseBoss.maxHp,
        lastAttackTime: 0,
        isEnraged: false
      };

      const secret = pickNewSecret(boss);
      roundIdRef.current = `${boss.id}-${Date.now()}`;

      // Start boss theme music
      if (boss.themeMusic) {
        audioManager.playMusic(boss.themeMusic);
      }

      const next: any = {
        ...prev,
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
        bossCount,
        allies: [], // Clear allies for new battle
        backgroundTheme: boss.theme.toLowerCase(),

        lastCorrect: undefined,
        justSolvedWord: undefined,
        nextSecretWord: undefined,
      };

      resetGiftCaps();
      resetGiftTemps(next);
      warmupSecret(secret).catch(() => {});

      return next as GameState;
    });
  }, []);

  const pauseGame = useCallback(() => {
    audioManager.stopMusic();
    setGameState((p) => ({ ...p, phase: "paused", phaseTimer: 0 }));
  }, []);

  const resetGame = useCallback(() => {
    audioManager.stopMusic();
    animationManager.cleanup();
    setGameState({
      ...INITIAL_GAME_STATE,
      players: new Map(),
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
    const m = t.match(/(?:^|\s)(?:vote|v|option)?\s*([123])(?:\s|$)/);
    if (!m) return null;
    const idx = Number(m[1]) - 1;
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
            if (prev.phase !== "voting") return prev;
            const playerId = username.toLowerCase();
            const filtered = prev.votes.filter((v) => v.playerId !== playerId);

            const voteBoostSet: Set<string> = (prev as any)._voteBoost || new Set();
            const boosted = voteBoostSet.has(playerId);
            if (boosted) voteBoostSet.delete(playerId);

            const votes = [...filtered, { playerId, bossId: chosenId, timestamp: Date.now() }];
            const next: any = { ...prev, votes, _voteBoost: voteBoostSet };

            next.recentGuesses = [
              ...prev.recentGuesses,
              { user: username, text: boosted ? `voted ${idx + 1} (x3)` : `voted ${idx + 1}` },
            ].slice(-12);

            return next as GameState;
          });
        }
        return;
      }

      /* === 2) BATTLE GUESS === */
      if (gameState.phase !== "battle" || !gameState.currentBoss) return;

      // Check if player is stunned
      const playerId = username.toLowerCase();
      const player = gameState.players.get(playerId);
      if (player?.isStunned && player.stunnedUntil && Date.now() < player.stunnedUntil) {
        return; // Player is stunned, ignore guess
      }

      const sim = await processMultiWordGuess(trimmed, gameState.secretWord);
      let similarity = sim.similarity;
      let rank = sim.rank;

      setGameState((prev) => {
        if (prev.phase !== "battle" || !prev.currentBoss || !prev.secretWord) return prev;

        const timestamp = Date.now();
        const doublePoints: Map<string, number> = (prev as any)._doublePoints || new Map();
        const safeguard: Map<string, number> = (prev as any)._safeguard || new Map();

        // Get or create player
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
            allTimePoints: 0,
            bossesDefeated: 0,
            longestStreak: 0,
            currentStreak: 0,
            rank: 'Bronze',
            season: prev.season,
            comboMultiplier: 1,
            team: Math.random() > 0.5 ? 'fire' : 'ice'
          };
        }

        const isCorrect = trimmed.toLowerCase() === prev.secretWord.trim().toLowerCase();
        
        // 🆕 Check for critical hit
        const isCritical = prev.currentBoss?.criticalWords?.includes(trimmed.toLowerCase()) || false;

        // Apply safeguard if active and not correct
        const now = Date.now();
        const guardActive = (safeguard.get(playerId) || 0) > now;
        if (!isCorrect && guardActive && rank > 40) {
          rank = 40;
        }

        // 🆕 Calculate damage and combo
        let damage = 0;
        let comboMultiplier = 1;
        
        if (isCorrect) {
          damage = 10;
          
          // Critical hit bonus
          if (isCritical) {
            damage *= 3;
            audioManager.playSFX(SFX.CRITICAL_HIT);
            audioManager.speak(ANNOUNCEMENTS.CRITICAL_HIT);
            animationManager.triggerCriticalHit();
          }
          
          // Combo system
          if (player.currentStreak > 0) {
            comboMultiplier = Math.min(5, 1 + (player.currentStreak * 0.5));
            damage = Math.round(damage * comboMultiplier);
            
            if (comboMultiplier >= 3) {
              audioManager.playSFX(SFX.COMBO);
              if (comboMultiplier >= 5) {
                audioManager.speak(ANNOUNCEMENTS.COMBO_X5);
              } else {
                audioManager.speak(ANNOUNCEMENTS.COMBO_X3);
              }
              animationManager.triggerCombo(comboMultiplier);
            }
          }
          
          // Event bonuses
          if (prev.currentEvent?.effect === 'double_damage' && isEventActive(prev.currentEvent)) {
            damage *= 2;
          }
        }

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
          isCritical,
          comboMultiplier,
          damage
        };

        // Calculate points
        const timeSinceStart = timestamp - prev.gameStartTime;
        const base = Math.round(similarity * 100);
        const rankBonus = Math.max(0, 50 - rank);
        const speedBonus = Math.max(0, 30 - Math.floor(timeSinceStart / 1000));
        let points = isCorrect ? (base + rankBonus + speedBonus) * comboMultiplier : 0;

        // Double points if active
        const dpActive = (doublePoints.get(playerId) || 0) > now;
        if (dpActive) points = Math.round(points * 2);

        guess.points = points;

        // Update player
        const newStreak = isCorrect ? player.currentStreak + 1 : 0;
        const updatedPlayer: Player = {
          ...player,
          totalGuesses: player.totalGuesses + 1,
          correctGuesses: player.correctGuesses + (isCorrect ? 1 : 0),
          points: player.points + points,
          allTimePoints: player.allTimePoints + points,
          currentStreak: newStreak,
          longestStreak: Math.max(player.longestStreak, newStreak),
          lastGuessTime: timestamp,
          rank: calculateRank(player.allTimePoints + points),
          comboMultiplier: comboMultiplier,
          isGlowing: isCorrect,
          lastCriticalHit: isCritical ? timestamp : player.lastCriticalHit,
          isStunned: false, // Clear stun on successful guess
          stunnedUntil: undefined
        };

        const newPlayers = new Map(prev.players as Map<string, Player>);
        newPlayers.set(playerId, updatedPlayer);

        // Play appropriate sound
        if (isCorrect) {
          audioManager.playSFX(isCritical ? SFX.CRITICAL_HIT : SFX.CORRECT_GUESS);
          animationManager.highlightPlayer(username);
        } else {
          audioManager.playSFX(SFX.WRONG_GUESS);
        }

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
          recentGuesses: [
            ...prev.recentGuesses, 
            { user: username, text: trimmed, isCritical }
          ].slice(-12),
          _doublePoints: doublePoints,
          _safeguard: safeguard,
        };

        if (isCorrect) {
          // Deal damage to boss
          const newHp = Math.max(0, (prev.currentBoss?.currentHp || 0) - damage);
          const bossAfter = { 
            ...prev.currentBoss!, 
            currentHp: newHp,
            isEnraged: newHp < prev.currentBoss!.maxHp * 0.3
          };

          // Check if boss is now enraged
          if (bossAfter.isEnraged && !prev.currentBoss!.isEnraged) {
            audioManager.speak(ANNOUNCEMENTS.BOSS_ENRAGED);
          }

          const nextSecret = pickNewSecret(prev.currentBoss!, prev.secretWord);

          newState.lastCorrect = {
            username,
            profilePicture: profilePicture || player?.profilePicture,
          };
          newState.justSolvedWord = prev.secretWord;
          newState.nextSecretWord = nextSecret;

          roundIdRef.current = `${prev.currentBoss!.id}-${Date.now()}`;

          newState = {
            ...newState,
            currentBoss: bossAfter,
            totalDamageDealt: prev.totalDamageDealt + damage,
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

            // Update boss defeat count for all participants
            const finalPlayers = new Map(newPlayers);
            newPlayers.forEach((p, id) => {
              if (p.correctGuesses > 0) {
                finalPlayers.set(id, {
                  ...p,
                  bossesDefeated: p.bossesDefeated + 1
                });
              }
            });

            audioManager.playSFX(SFX.BOSS_DEATH);
            audioManager.speak(ANNOUNCEMENTS.VICTORY);
            animationManager.triggerVictory();

            newState = {
              ...newState,
              phase: "leaderboard",
              phaseTimer: LEADERBOARD_DURATION,
              leaderboard,
              players: finalPlayers,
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
      gameState.players,
    ]
  );

  /* ------------ EXPLICIT VOTE BUTTONS (admin page) ------------ */
  const processVote = useCallback((username: string, bossId: string) => {
    setGameState((prev) => {
      if (prev.phase !== "voting") return prev;
      const playerId = username.toLowerCase();

      const voteBoostSet: Set<string> = (prev as any)._voteBoost || new Set();
      const boosted = voteBoostSet.has(playerId);
      if (boosted) voteBoostSet.delete(playerId);

      const filtered = prev.votes.filter((v) => v.playerId !== playerId);
      const votes = [...filtered, { playerId, bossId, timestamp: Date.now() }];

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

  function convertGPtoEffects(gp: number, username: string, diamonds: number): QueuedEffect[] {
    const out: QueuedEffect[] = [];
    const useCap = (type: GiftEffectType) => {
      const cap = GIFT_BALANCE.caps[type] ?? Infinity;
      const used = roundCaps.current[type] ?? 0;
      if (used >= cap) return false;
      roundCaps.current[type] = used + 1;
      return true;
    };

    // 🆕 High-value gifts spawn allies
    if (diamonds >= 50) {
      out.push({ type: "SpawnAlly", username, diamonds });
    }

    // Greedy spending order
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

  const processGift = useCallback((ev: GiftEvent) => {
    // Update gift leaderboard
    const current = giftLeaderboardRef.current.get(ev.username) || 0;
    giftLeaderboardRef.current.set(ev.username, current + ev.diamonds);

    const gp = computeGiftPower(ev);
    const effects = convertGPtoEffects(gp, ev.username, ev.diamonds);

    // 🆕 Gift Storm detection (3+ gifts within 5 seconds)
    setGameState(prev => {
      const now = Date.now();
      const next: any = { ...prev };
      
      const giftStormStart = (prev as any)._giftStormStart || 0;
      const giftStormCount = (prev as any)._giftStormCount || 0;
      
      if (now - giftStormStart <= 5000) {
        next._giftStormCount = giftStormCount + 1;
        if (next._giftStormCount >= 3 && !(prev as any)._giftStormActive) {
          next._giftStormActive = true;
          audioManager.playSFX(SFX.GIFT_STORM);
          audioManager.speak(ANNOUNCEMENTS.GIFT_STORM);
          animationManager.triggerGiftStorm();
          
          // Gift storm bonuses
          effects.push(
            { type: "DamageBurst", amount: 50 },
            { type: "RevealLetter" },
            { type: "DoublePoints", username: ev.username, durationMs: 15000 }
          );
        }
      } else {
        next._giftStormStart = now;
        next._giftStormCount = 1;
      }

      // Update gift leaderboard in state
      const giftLeaderboard = Array.from(giftLeaderboardRef.current.entries())
        .map(([username, totalDiamonds], index) => ({ username, totalDiamonds, rank: index + 1 }))
        .sort((a, b) => b.totalDiamonds - a.totalDiamonds)
        .slice(0, 10);
      
      next.giftLeaderboard = giftLeaderboard;

      return next;
    });

    // Queue effects
    giftQueue.current.push(...effects);

    const now = Date.now();
    if (now - lastEffectAt.current >= 250) {
      lastEffectAt.current = now;
      applyNextGiftEffect(ev);
    } else {
      setTimeout(() => applyNextGiftEffect(ev), 260);
    }

    audioManager.playSFX(SFX.GIFT_RECEIVED);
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
        case "SpawnAlly": {
          const ally = createAlly((fx as any).diamonds, evSource.username);
          next.allies = [...prev.allies, ally];
          next.recentGuesses = [
            ...next.recentGuesses,
            { user: evSource.username, text: `🎁 summoned ${ally.name}!` },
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
        const frozen = (prev as any)._frozenUntil && Date.now() < (prev as any)._frozenUntil;
        if (frozen) return { ...prev };

        if (prev.phaseTimer <= 1) {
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
              currentHp: baseBoss.currentHp || baseBoss.maxHp,
              lastAttackTime: 0,
              isEnraged: false
            };

            const secret = pickNewSecret(boss);
            roundIdRef.current = `${boss.id}-${Date.now()}`;

            // Start boss theme music
            if (boss.themeMusic) {
              audioManager.playMusic(boss.themeMusic);
            }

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
              backgroundTheme: boss.theme.toLowerCase(),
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
            const forceReroll = (prev as any)._forceReroll;
            let nextSecret: string | undefined = (prev as any).nextSecretWord;

            if (forceReroll && prev.currentBoss) {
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