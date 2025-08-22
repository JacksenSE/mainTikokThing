// src/data/gift_balance.ts
import type { GiftBalance } from "../types/gifts";

export const GIFT_BALANCE: GiftBalance = {
  base: 1.0,
  streamMultiplier: 1.0,
  streakWindowMs: 2 * 60 * 1000,  // 2 minutes
  streakStep: 0.1,
  streakCap: 1.5,

  costs: {
    RevealLetter:   4,
    WarmerHint:     3,
    DamageBurst:    6,
    FreezeTimer:    8,
    DoublePoints:   10,
    RankSafeguard:  6,
    VoteBoost:      5,
    RerollSecret:   12,
  },

  caps: {
    RevealLetter: 2,
    WarmerHint: 3,
    FreezeTimer: 2,
    RerollSecret: 1,
  },

  payloads: {
    warmerMs: 10000,        // 10s
    freezeMs: 3000,         // 3s
    doublePointsMs: 10000,  // 10s
    safeguardMs: 10000,     // 10s
    damageAmount: 10,
  },
};
