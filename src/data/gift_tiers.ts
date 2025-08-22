// src/data/gift_tiers.ts
import { GiftTier } from '../types/game';

export const GIFT_TIERS: GiftTier[] = [
  {
    minDiamonds: 1,
    maxDiamonds: 10,
    name: 'Common',
    color: '#9ca3af',
    effects: ['Reveal 1 letter', 'Small damage boost']
  },
  {
    minDiamonds: 11,
    maxDiamonds: 50,
    name: 'Rare',
    color: '#3b82f6',
    effects: ['Reveal 2 letters', 'Medium damage boost', 'Freeze timer']
  },
  {
    minDiamonds: 51,
    maxDiamonds: 200,
    name: 'Epic',
    color: '#8b5cf6',
    effects: ['Reveal 3 letters', 'Large damage boost', 'Double points', 'Spawn ally']
  },
  {
    minDiamonds: 201,
    maxDiamonds: 1000,
    name: 'Legendary',
    color: '#f59e0b',
    effects: ['Reveal full word', 'Massive damage', 'Triple points', 'Spawn elite ally']
  },
  {
    minDiamonds: 1001,
    maxDiamonds: Infinity,
    name: 'Mythic',
    color: '#ef4444',
    effects: ['Instant boss phase', 'Global damage boost', 'All effects', 'Legendary ally']
  }
];

export function getGiftTier(diamonds: number): GiftTier {
  return GIFT_TIERS.find(tier => 
    diamonds >= tier.minDiamonds && diamonds <= tier.maxDiamonds
  ) || GIFT_TIERS[0];
}