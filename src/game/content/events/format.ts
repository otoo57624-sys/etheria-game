import type { GameState, LifeStage, Person, RaceId, SocialClass } from "./types";
import { RACES } from "./content/races";

export function getStage(age: number, lifespan = 80): LifeStage {
  if (age < 3) return "Infancy";
  if (age < Math.min(13, lifespan * 0.14)) return "Childhood";
  if (age < Math.max(20, Math.floor(lifespan * 0.2))) return "Adolescence";
  if (age < lifespan * 0.4) return "Young Adulthood";
  if (age < lifespan * 0.6) return "Adulthood";
  if (age < lifespan * 0.82) return "Middle Age";
  return "Old Age";
}

export const STAGE_ORDER: LifeStage[] = [
  "Infancy", "Childhood", "Adolescence", "Young Adulthood",
  "Adulthood", "Middle Age", "Old Age",
];

export function ageOf(p: Person | undefined, worldYear: number): number {
  if (!p) return 0;
  return Math.max(0, (p.alive ? worldYear : p.deathYear ?? worldYear) - p.birthYear);
}

export function lifeProgress(age: number, lifespan: number): number {
  return Math.max(0, Math.min(100, (age / Math.max(1, lifespan)) * 100));
}

/** Etherian coin: 1 gold = 100 silver, 1 silver = 100 copper. */
export function displayMoney(copper: number): string {
  const safe = Math.max(0, Math.round(copper));
  const gold = Math.floor(safe / 10000);
  const silver = Math.floor((safe % 10000) / 100);
  const cop = safe % 100;
  if (gold > 0) return `${gold.toLocaleString()}g ${silver}s`;
  if (silver > 0) return `${silver}s ${cop}c`;
  return `${cop}c`;
}

export function moneyParts(copper: number) {
  const safe = Math.max(0, Math.round(copper));
  return {
    gold: Math.floor(safe / 10000),
    silver: Math.floor((safe % 10000) / 100),
    copper: safe % 100,
  };
}

export function shortMoney(copper: number): string {
  const { gold, silver } = moneyParts(copper);
  if (gold > 0) return `${gold}g`;
  return `${silver}s`;
}

export function raceName(id: RaceId): string {
  return RACES.find((r) => r.id === id)?.name ?? "Unknown";
}

export function classColor(c: SocialClass): string {
  switch (c) {
    case "Royal": return "#b8892f";
    case "Noble": return "#8b6a2f";
    case "Gentry": return "#537465";
    case "Merchant": return "#7a6034";
    case "Artisan": return "#5f6f7e";
    case "Commoner": return "#6c736e";
    default: return "#8a6257";
  }
}

export function titleCase(value: string): string {
  return value.replace(/(^|[\s_-])(\w)/g, (_, __, c: string) => " " + c.toUpperCase()).trim();
}

export function playerOf(state: GameState): Person {
  return state.people[state.playerId];
}

export function pronounsFor(gender: string): string {
  if (gender === "Woman") return "she/her";
  if (gender === "Man") return "he/him";
  return "they/them";
}

export function relationWord(n: number): string {
  if (n >= 85) return "Devoted";
  if (n >= 70) return "Warm";
  if (n >= 55) return "Friendly";
  if (n >= 40) return "Cordial";
  if (n >= 25) return "Strained";
  return "Hostile";
}

export function dateStamp(worldYear: number): string {
  return `Year ${worldYear}`;
}
