import type { Kingdom, WorldState } from "./types";
import type { RngSource } from "./rng";
import { clamp, pick, random, rint } from "./rng";
import {
  BEASTS, CITIES, ERA_NAME, GODS, KINGDOMS_WITH_DIPLOMACY, PROPHECY,
  REALMS, RELIGIONS, START_YEAR,
} from "./content/world";

export function createWorld(src: RngSource): WorldState {
  const kingdoms: Kingdom[] = KINGDOMS_WITH_DIPLOMACY.map((seed) => ({
    ...seed,
    population: Math.max(0, Math.round(seed.population * (0.97 + random(src) * 0.06))),
    wealth: clamp(seed.wealth + rint(src, -6, 6)),
    military: clamp(seed.military + rint(src, -4, 4)),
    stability: clamp(seed.stability + rint(src, -5, 5)),
    diplomatic: { ...seed.diplomatic },
  }));
  return {
    name: "Etheria",
    era: ERA_NAME,
    year: START_YEAR,
    tension: 42,
    kingdoms,
    cities: CITIES.map((c) => ({ ...c })),
    religions: [...RELIGIONS],
    gods: GODS.map((g) => ({ ...g })),
    beasts: BEASTS.map((b) => ({ ...b })),
    realms: REALMS.map((r) => ({ ...r })),
    prophecy: PROPHECY,
  };
}

export const PLAYABLE_KINGDOMS = KINGDOMS_WITH_DIPLOMACY.filter((k) => k.id !== "ancient_order");

export const kingdomById = (world: WorldState, id: string): Kingdom =>
  world.kingdoms.find((k) => k.id === id) ?? world.kingdoms[0];

export const cityById = (world: WorldState, id: string) =>
  world.cities.find((c) => c.id === id) ?? world.cities[0];

export function citiesOf(world: WorldState, kingdomId: string) {
  return world.cities.filter((c) => c.kingdomId === kingdomId);
}

export function capitalOf(world: WorldState, kingdomId: string) {
  const cities = citiesOf(world, kingdomId);
  return cities.find((c) => c.type === "Capital") ?? cities[0] ?? world.cities[0];
}

const RULER_FIRST = ["Seraphine", "Cassian", "Ilyra", "Saryth", "Dorin", "Varga", "Vharys", "Elara", "Mellin", "Ozrek", "Nara", "Oren"];
const RULER_HOUSES = ["Valen", "Velshar", "Moonmere", "Vane", "Embervein", "Redmoor", "Ashkar", "Vey", "Wharf", "Vael", "of Stillspire", "Kest"];
const TITLES = ["Queen", "Grand Duke", "First Chair", "Veiled Queen", "High Runesmith", "Speaker", "Empress", "Luminary", "First Speaker", "Marshal", "Watcher", "Syndic"];
const WORLD_INCIDENTS = [
  { title: "A grain fleet reaches port", text: "The harvest ships of {kingdom} arrived early, and bread prices fell across the coast.", kind: "realm" as const, good: true },
  { title: "A border marker is moved", text: "A boundary stone on the {kingdom} frontier was found several paces from where the old survey placed it. Both sides have lodged complaints.", kind: "politics" as const, good: false },
  { title: "The Sablewood fire", text: "A fire in the Sablewood burned for three days. The Dark Elves accepted aid from an unexpected quarter.", kind: "world" as const, good: false },
  { title: "An Ophiran seal is found", text: "Diggers in {kingdom} uncovered an Ophiran seal depicting two hands and a closed eye.", kind: "discovery" as const, good: true },
  { title: "Treaty at the Long Table", text: "{kingdom} signed a narrow trade accord with a rival court. Both sides describe it as temporary.", kind: "politics" as const, good: true },
  { title: "A wonder in the north", text: "A second moon, faint and green, was sighted over the Sylvania coast for less than an hour.", kind: "world" as const, good: true },
  { title: "Old debts called in", text: "The Ashen Court honoured a contract older than the current century. Three kingdoms quietly checked their ledgers.", kind: "realm" as const, good: true },
  { title: "The Hollowing shifts", text: "The eastern silence advanced half a mile overnight and then stopped at a stream no one remembers being there.", kind: "world" as const, good: false },
  { title: "A dragon crosses the border", text: "A shadow crossed the Emberfall sky at dawn. The Imperium denies everything; everyone saw it.", kind: "world" as const, good: false },
  { title: "The River Vell changes course", text: "The Vell moved a mile west, taking a mill and the border between two parishes with it.", kind: "realm" as const, good: false },
  { title: "A new college opens", text: "Scholars in {kingdom} have founded a college of Comparative Magic. The first lecture was interrupted by an argument.", kind: "discovery" as const, good: true },
  { title: "The Council of Ashes meets", text: "The Ashen Court met with the Watchers and spoke for nine hours. No agreement was signed, but they kept talking.", kind: "politics" as const, good: true },
];

function addHistory(s: { history: { id: string; year: number; title: string; text: string; kind: string; importance: number; kingdomId?: string }[]; world: WorldState; rngCursor: number; seed: number }, entry: { title: string; text: string; kind: "world" | "politics" | "discovery" | "realm"; good: boolean; kingdomId?: string }) {
  s.history.unshift({
    id: `hist_${s.world.year}_${s.rngCursor}_${Math.floor(Math.random() * 0)}${entry.title.length}`,
    year: s.world.year,
    title: entry.title.replace("{kingdom}", entry.kingdomId ?? "the realm"),
    text: entry.text.replace("{kingdom}", entry.kingdomId ?? "the realm"),
    kind: entry.kind,
    importance: entry.good ? 1 : 2,
    kingdomId: entry.kingdomId,
  });
}

/** Simulate one year of the world. Mutates the given state. */
export function simulateWorldYear(s: {
  world: WorldState;
  history: { id: string; year: number; title: string; text: string; kind: string; importance: number; kingdomId?: string }[];
  rngCursor: number;
  seed: number;
}) {
  const src = s as unknown as RngSource;
  for (const kingdom of s.world.kingdoms) {
    if (kingdom.id === "ancient_order") {
      kingdom.military = clamp(kingdom.military + rint(src, -1, 2));
      continue;
    }
    kingdom.wealth = clamp(kingdom.wealth + rint(src, -2, 2));
    kingdom.stability = clamp(kingdom.stability + rint(src, -2, 2));
    kingdom.military = clamp(kingdom.military + rint(src, -1, 1));
    kingdom.population = Math.max(0, kingdom.population + rint(src, -18000, 22000));
  }
  s.world.tension = clamp(s.world.tension + rint(src, -2, 2));

  // Rulers change rarely, and their dynasties are remembered.
  if (random(src) < 0.06) {
    const kingdom = pick(src, s.world.kingdoms.filter((k) => k.id !== "ancient_order"));
    if (kingdom) {
      const idx = s.world.kingdoms.findIndex((k) => k.id === kingdom.id);
      const first = pick(src, RULER_FIRST);
      const house = pick(src, RULER_HOUSES);
      const title = pick(src, TITLES);
      const name = `${title} ${first} ${house}`;
      s.world.kingdoms[idx].ruler = name;
      s.world.kingdoms[idx].dynasty = house;
      s.history.unshift({
        id: `hist_ruler_${s.world.year}_${idx}`,
        year: s.world.year,
        title: `Succession in ${kingdom.short}`,
        text: `${name} took ${kingdom.id === "qadira" ? "the open seat" : "the seat"} of ${kingdom.short}, replacing ${kingdom.ruler}. The court sent assurances; the border garrisons sent inventories.`,
        kind: "politics",
        importance: 2,
        kingdomId: kingdom.id,
      });
    }
  }

  if (random(src) < 0.42) {
    const incident = pick(src, WORLD_INCIDENTS);
    const kingdom = pick(src, s.world.kingdoms.filter((k) => k.id !== "ancient_order"));
    addHistory(s, { ...incident, kingdomId: kingdom?.short });
    if (!incident.good) s.world.tension = clamp(s.world.tension + 3);
  }
  if (random(src) < 0.08) {
    const k = pick(src, s.world.kingdoms.filter((x) => x.id !== "ancient_order"));
    if (k) {
      const idx = s.world.kingdoms.findIndex((x) => x.id === k.id);
      s.world.kingdoms[idx].wealth = clamp(s.world.kingdoms[idx].wealth + rint(src, 3, 9));
      s.history.unshift({
        id: `hist_boom_${s.world.year}_${idx}`,
        year: s.world.year,
        title: `A season of plenty in ${k.short}`,
        text: `Trade, weather, and one very successful negotiation made ${k.short} briefly famous for its markets.`,
        kind: "realm",
        importance: 1,
        kingdomId: k.id,
      });
    }
  }

  if (s.history.length > 900) s.history.length = 900;
}
