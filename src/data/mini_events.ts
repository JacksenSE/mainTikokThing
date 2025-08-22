// src/data/mini_events.ts
import { MiniEvent } from '../types/game';

export const MINI_EVENTS: MiniEvent[] = [
  {
    id: 'lightning_round',
    name: 'Lightning Round',
    description: 'All correct guesses deal double damage for 30 seconds!',
    duration: 30,
    effect: 'double_damage',
    isActive: false
  },
  {
    id: 'word_storm',
    name: 'Word Storm',
    description: 'Guesses are accepted 50% faster for 45 seconds!',
    duration: 45,
    effect: 'word_storm',
    isActive: false
  },
  {
    id: 'mirror_mode',
    name: 'Mirror Mode',
    description: 'The secret word is displayed backwards for 40 seconds!',
    duration: 40,
    effect: 'mirror_mode',
    isActive: false
  }
];

export function getRandomEvent(): MiniEvent {
  const event = MINI_EVENTS[Math.floor(Math.random() * MINI_EVENTS.length)];
  return {
    ...event,
    isActive: true,
    startTime: Date.now()
  };
}

export function isEventActive(event: MiniEvent): boolean {
  if (!event.isActive || !event.startTime) return false;
  return Date.now() - event.startTime < event.duration * 1000;
}