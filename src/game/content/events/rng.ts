/* Deterministic RNG derived from the save seed and a monotonic cursor. */

function mix(n: number): number {
  let h = n | 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x21f0aaad);
  h ^= h >>> 15;
  h = Math.imul(h, 0x735a2d97);
  h ^= h >>> 15;
  return h >>> 0;
}

export function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function seedFrom(input: string | number): number {
  return typeof input === "number" ? mix(input) : mix(hashString(input));
}

/** Mutable cursor on any object with seed/rngCursor. */
export interface RngSource {
  seed: number;
  rngCursor: number;
}

export function random(src: RngSource): number {
  src.rngCursor = (src.rngCursor + 1) | 0;
  return mix(src.seed ^ mix(src.rngCursor + 0x9e3779b9)) / 4294967296;
}

export function rint(src: RngSource, min: number, max: number): number {
  return Math.floor(random(src) * (max - min + 1)) + min;
}

export function chance(src: RngSource, probability: number): boolean {
  return random(src) < probability;
}

export function pick<T>(src: RngSource, list: readonly T[]): T {
  return list[Math.floor(random(src) * list.length) % list.length];
}

export function pickMany<T>(src: RngSource, list: readonly T[], count: number): T[] {
  const pool = [...list];
  const out: T[] = [];
  while (pool.length > 0 && out.length < count) {
    out.push(pool.splice(Math.floor(random(src) * pool.length), 1)[0]);
  }
  return out;
}

export function weighted<T extends { weight: number }>(src: RngSource, list: T[]): T | null {
  const total = list.reduce((sum, item) => sum + Math.max(0, item.weight), 0);
  if (total <= 0) return null;
  let roll = random(src) * total;
  for (const item of list) {
    roll -= Math.max(0, item.weight);
    if (roll <= 0) return item;
  }
  return list[list.length - 1] ?? null;
}

export function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function makeId(src: RngSource, prefix = "id"): string {
  return `${prefix}_${Math.floor(random(src) * 1e9).toString(36)}${src.rngCursor.toString(36)}`;
}
