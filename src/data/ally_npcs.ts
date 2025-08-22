// src/data/ally_npcs.ts
import { AllyNPC } from '../types/game';

export const ALLY_TEMPLATES: Omit<AllyNPC, 'id' | 'spawnedBy' | 'lastAttack'>[] = [
  {
    name: 'Fire Sprite',
    icon: '🔥',
    damage: 5,
    attackInterval: 3000, // 3 seconds
    duration: 30000 // 30 seconds
  },
  {
    name: 'Ice Guardian',
    icon: '❄️',
    damage: 8,
    attackInterval: 4000,
    duration: 25000
  },
  {
    name: 'Lightning Elemental',
    icon: '⚡',
    damage: 12,
    attackInterval: 2500,
    duration: 20000
  },
  {
    name: 'Shadow Assassin',
    icon: '🗡️',
    damage: 15,
    attackInterval: 5000,
    duration: 35000
  },
  {
    name: 'Cosmic Dragon',
    icon: '🐉',
    damage: 25,
    attackInterval: 6000,
    duration: 45000
  }
];

export function createAlly(giftDiamonds: number, spawnedBy: string): AllyNPC {
  let template;
  
  if (giftDiamonds >= 1000) {
    template = ALLY_TEMPLATES[4]; // Cosmic Dragon
  } else if (giftDiamonds >= 200) {
    template = ALLY_TEMPLATES[3]; // Shadow Assassin
  } else if (giftDiamonds >= 50) {
    template = ALLY_TEMPLATES[2]; // Lightning Elemental
  } else if (giftDiamonds >= 20) {
    template = ALLY_TEMPLATES[1]; // Ice Guardian
  } else {
    template = ALLY_TEMPLATES[0]; // Fire Sprite
  }

  return {
    ...template,
    id: `ally-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    spawnedBy,
    lastAttack: Date.now()
  };
}