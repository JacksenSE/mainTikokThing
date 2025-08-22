// src/types/gifts.ts

export type GiftEvent = {
  giftId: string;          // TikTok gift ID (string is fine)
  giftName: string;        // e.g., "Rose"
  diamonds: number;        // TikTok diamond value (Rose=1, etc.)
  username: string;
  profilePicture?: string;
  timestamp: number;       // Date.now() at receive-time
};

export type GiftEffectType =
  | "RevealLetter"
  | "WarmerHint"
  | "DamageBurst"
  | "FreezeTimer"
  | "DoublePoints"
  | "RankSafeguard"
  | "VoteBoost"
  | "RerollSecret"
  | "SpawnAlly";  // 🆕 New effect type

export type QueuedEffect =
  | { type: "RevealLetter" }
  | { type: "WarmerHint"; durationMs: number }
  | { type: "DamageBurst"; amount: number }
  | { type: "FreezeTimer"; durationMs: number }
  | { type: "DoublePoints"; username: string; durationMs: number }
  | { type: "RankSafeguard"; username: string; durationMs: number }
  | { type: "VoteBoost"; username: string }
  | { type: "RerollSecret" }
  | { type: "SpawnAlly"; username: string; diamonds: number };  // 🆕 New effect

export type GiftBalance = {
  base: number;                 // base factor for GP formula
  streamMultiplier: number;     // global promo lever (e.g., 1.2 on weekends)
  streakWindowMs: number;       // time between gifts to count as a streak
  streakStep: number;           // +0.1 per streak step
  streakCap: number;            // cap on streak multiplier (e.g., 1.5)

  // effect costs (in GP)
  costs: Record<GiftEffectType, number>;

  // per-round caps for specific effects (optional)
  caps: Partial<Record<GiftEffectType, number>>;

  // default payloads for effects
  payloads: {
    warmerMs: number;
    freezeMs: number;
    doublePointsMs: number;
    safeguardMs: number;
    damageAmount: number;
  };
};