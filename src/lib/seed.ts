import type { CoinPackage, Gift } from './types';

export const CATEGORIES = ['Popular', 'New', 'Music', 'Family', 'Games', 'Chill'];

export const COIN_PACKAGES: CoinPackage[] = [
  { id: 'p1', coins: 1000, price: 100, bonus: 0 },
  { id: 'p2', coins: 5000, price: 480, bonus: 200 },
  { id: 'p3', coins: 10000, price: 950, bonus: 500 },
  { id: 'p4', coins: 50000, price: 4600, bonus: 3000 },
  { id: 'p5', coins: 100000, price: 9000, bonus: 8000 },
];

export const GIFTS: Gift[] = [
  { id: 'g1', name: 'Rose', emoji: '🌹', price: 10 },
  { id: 'g2', name: 'Heart', emoji: '💖', price: 50 },
  { id: 'g3', name: 'Crown', emoji: '👑', price: 500 },
  { id: 'g4', name: 'Sports Car', emoji: '🏎️', price: 2500 },
  { id: 'g5', name: 'Castle', emoji: '🏰', price: 10000 },
];
