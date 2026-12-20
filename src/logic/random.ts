import type { RandomFn } from './types';

/*
 * Générateurs aléatoires reproductibles : même graine → même suite de nombres.
 * Sert au défi du jour (même énigme pour tout le monde, daily.ts) et aux tests.
 */

/** Générateur pseudo-aléatoire prévisible (congruentiel linéaire) : même graine → même suite de nombres. */
export function seededRandom(seed: number): RandomFn {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

/**
 * Graine tirée d'un texte (FNV-1a puis mélange des bits).
 * Deux textes proches (« 2026-12-21 », « 2026-12-22 ») donnent des graines très différentes :
 * avec des graines consécutives, les premiers tirages de seededRandom se ressembleraient trop.
 */
export function hashSeed(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  // Mélange final (murmur3 fmix32)
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  return hash >>> 0;
}
