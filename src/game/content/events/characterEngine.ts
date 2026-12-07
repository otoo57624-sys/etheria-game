import type {
  AttributeKey, Attributes, GameState, Gender, MagicSchoolId, Person, RaceId,
  RelationRole, RelationStats, SocialClass, TraitId,
} from "./types";
import { TRAITS } from "./types";
import type { RngSource } from "./rng";
import { chance, clamp, makeId, pick, pickMany, rint, seedFrom } from "./rng";
import { raceById } from "./content/races";
import { MAGIC_SCHOOLS, RARE_TALENTS, schoolById } from "./content/magic";
import { CREATURES, HOUSES, NAME_BANKS, PERSONALITIES } from "./content/names";
import { STARTING_ITEMS } from "./content/items";
import { createWorld } from "./worldEngine";

export type Focus = "mind" | "body" | "presence" | "spirit" | "fortune";

export interface CreationOptions {
  seedText: string;
  race: RaceId;
  gender: Gender;
  kingdomId: string;
  socialClass: SocialClass;
  affinity: MagicSchoolId | null;
  traits: TraitId[];
  focus: Focus;
  given?: string;
  family?: string;
  cityId?: string;
  saveName?: string;
}

const CLASS_WEALTH: Record<SocialClass, number> = {
  Destitute: 400, Commoner: 2400, Artisan: 9500, Merchant: 32000,
  Gentry: 90000, Noble: 300000, Royal: 1400000,
};
const CLASS_REP: Record<SocialClass, number> = {
  Destitute: 12, Commoner: 24, Artisan: 32, Merchant: 42, Gentry: 56, Noble: 72, Royal: 88,
};
const CLASS_PURSE: Record<SocialClass, number> = {
  Destitute: 80, Commoner: 420, Artisan: 1100, Merchant: 4200, Gentry: 9000, Noble: 22000, Royal: 60000,
};
const FOCUS_ATTR: Record<Focus, AttributeKey> = {
  mind: "intelligence", body: "strength", presence: "charisma", spirit: "wisdom", fortune: "luck",
};

export function pickName(src: RngSource, race: RaceId, gender: Gender): { given: string; family: string } {
  const bank = NAME_BANKS[race];
  const given = gender === "Woman" ? pick(src, bank.givenF) : gender === "Man" ? pick(src, bank.givenM) : pick(src, bank.givenN);
  return { given, family: pick(src, bank.family) };
}

export function pronounsOf(gender: Gender): string {
  if (gender === "Woman") return "she/her";
  if (gender === "Man") return "he/him";
  return "they/them";
}

export function makeAttributes(src: RngSource, base = 26, focus?: AttributeKey, variance = 14): Attributes {
  base = Math.round(base);
  const raw: Attributes = {
    intelligence: base + rint(src, 0, variance), strength: base + rint(src, 0, variance),
    agility: base + rint(src, 0, variance), wisdom: base + rint(src, 0, variance),
    charisma: base + rint(src, 0, variance), creativity: base + rint(src, 0, variance),
    discipline: base + rint(src, 0, variance), luck: 30 + rint(src, 0, variance + 15),
    leadership: base + rint(src, 0, variance), magicPotential: 18 + rint(src, 0, variance + 8),
  };
  if (focus) raw[focus] = clamp(raw[focus] + 10);
  return raw;
}

export function makeBond(src: RngSource, base = 38, spread = 18): RelationStats {
  return {
    trust: clamp(base + rint(src, -spread, spread)),
    affection: clamp(base + rint(src, -spread, spread)),
    respect: clamp(base + rint(src, -spread, spread)),
    familiarity: clamp(base + 20 + rint(src, -spread, spread)),
    conflict: clamp(rint(src, 0, spread + 8)),
  };
}

export function createNpc(src: RngSource, opts: {
  race: RaceId; gender?: Gender; age: number; family: string; socialClass: SocialClass;
  kingdomId: string; cityId: string; worldYear: number; note?: string;
}): Person {
  const race = raceById(opts.race);
  const gender = opts.gender ?? pick(src, ["Woman", "Man", "Nonbinary"] as Gender[]);
  const names = pickName(src, opts.race, gender);
  const given = names.given;
  const educationName = opts.socialClass === "Noble" || opts.socialClass === "Royal" ? "Private Tutoring" : opts.age > 18 ? "Village School" : "Home & Hearth";
  const attrs = makeAttributes(src, 20 + Math.min(opts.age, 50) / 4 + CLASS_REP[opts.socialClass] / 5);
  const potential = clamp(race.naturalMagic + rint(src, -18, 18) + (opts.race === "ancient" ? 10 : 0));
  attrs.magicPotential = potential;
  const canUse = potential >= 34 || chance(src, 0.1);
  const school = canUse ? pick(src, race.affinities) : null;
  const jobPool: Record<string, string[]> = {
    Destitute: ["farmer"], Commoner: ["farmer", "soldier", "blacksmith", "healer"],
    Artisan: ["blacksmith", "alchemist", "farmer"], Merchant: ["merchant", "alchemist", "explorer"],
    Gentry: ["scholar", "diplomat", "advisor", "mage"], Noble: ["noble", "diplomat", "advisor", "knight"],
    Royal: ["noble", "advisor", "monarch"],
  };
  const isAdult = opts.age >= 20;
  const jobId = isAdult ? pick(src, jobPool[opts.socialClass]) : null;
  const relationship: RelationStats = makeBond(src, 52, 16);
  void relationship;
  return {
    id: makeId(src, "npc"),
    given, family: opts.family, race: opts.race, gender, pronouns: pronounsOf(gender),
    birthYear: opts.worldYear - opts.age,
    lifespan: rint(src, race.lifespan[0], race.lifespan[1]),
    alive: true,
    appearance: `${race.name} with ${pick(src, race.appearance)}.`,
    ancestry: race.lore,
    socialClass: opts.socialClass,
    kingdomId: opts.kingdomId,
    cityId: opts.cityId,
    attributes: attrs,
    traits: pickMany(src, [...race.traits, ...TRAITS], rint(src, 2, 4)),
    personality: pick(src, PERSONALITIES),
    magic: {
      canUse, school, affinity: canUse ? rint(src, 20, 60) : rint(src, 2, 20),
      mana: canUse ? rint(src, 10, 40) : 0, maxMana: canUse ? rint(src, 30, 70) : 0,
      control: canUse ? rint(src, 8, 50) : 0,
      knownSpells: canUse ? [`${school}_0`] : [], rareTalent: null, artifacts: [],
    },
    health: clamp(70 + rint(src, -12, 24)),
    reputation: clamp(CLASS_REP[opts.socialClass] + rint(src, -14, 14)),
    wealth: Math.round(CLASS_WEALTH[opts.socialClass] * 0.02),
    jobId, jobLevel: isAdult ? rint(src, 0, 2) : 0, jobXp: rint(src, 0, 60),
    education: educationName,
    titles: [],
    inventory: [],
    relations: {},
    parentIds: [], siblingIds: [], childIds: [],
  };
}

export function addRelation(player: Person, other: Person, role: RelationRole, bond: RelationStats, note = "") {
  player.relations[other.id] = {
    personId: other.id, role, since: player.birthYear, bond, note,
  };
}

function createParent(src: RngSource, opts: {
  race: RaceId; family: string; socialClass: SocialClass; kingdomId: string; cityId: string;
  worldYear: number; age: number; gender: Gender;
}): Person {
  const parent = createNpc(src, {
    race: opts.race, gender: opts.gender,
    age: opts.age, family: opts.gender === "Woman" ? pick(src, NAME_BANKS[opts.race].family) : opts.family,
    socialClass: opts.socialClass, kingdomId: opts.kingdomId, cityId: opts.cityId, worldYear: opts.worldYear,
  });
  return parent;
}

export function buildPlayer(src: RngSource, opts: CreationOptions, world: GameState["world"]): Person {
  const race = raceById(opts.race);
  const names = opts.given
    ? { given: opts.given, family: opts.family || pick(src, NAME_BANKS[opts.race].family) }
    : pickName(src, opts.race, opts.gender);
  const familyName = opts.family || names.family;
  const kingdom = world.kingdoms.find((k) => k.id === opts.kingdomId) ?? world.kingdoms[0];
  const city = opts.cityId ? world.cities.find((c) => c.id === opts.cityId) : world.cities.find((c) => c.kingdomId === opts.kingdomId && c.type === "Capital");
  const birthCity = city ?? world.cities[0];

  const attrs = makeAttributes(src, 18, FOCUS_ATTR[opts.focus]);
  attrs.magicPotential = clamp(race.naturalMagic + rint(src, -14, 20) + (opts.affinity ? 16 : 0));
  if (opts.race === "ancient") attrs.magicPotential = clamp(attrs.magicPotential + 12);
  const canUse = !!opts.affinity || attrs.magicPotential >= 40 || (opts.race === "ancient" && chance(src, 0.5));
  const school = opts.affinity ?? (canUse ? pick(src, race.affinities) : null);
  const rareChance = (attrs.magicPotential > 65 ? 0.24 : 0.02) + (opts.race === "ancient" ? 0.3 : 0) + (opts.race === "celestial" ? 0.08 : 0);
  const rareTalent = canUse && chance(src, rareChance) ? pick(src, RARE_TALENTS) : null;
  const lifespan = rint(src, race.lifespan[0], race.lifespan[1]);
  const traits = Array.from(new Set([...opts.traits, ...pickMany(src, race.traits, 1)])).slice(0, 4);
  const titles: string[] = [];
  if (opts.socialClass === "Royal") titles.push(`Heir of ${kingdom.short}`);
  if (opts.socialClass === "Noble") titles.push(`Scion of House ${familyName}`);

  const inventory = (STARTING_ITEMS[opts.socialClass] ?? ["hearth_loaf"]).map((itemId) => ({ itemId, qty: 1 }));

  return {
    id: makeId(src, "player"),
    given: names.given, family: familyName, race: opts.race, gender: opts.gender,
    pronouns: pronounsOf(opts.gender),
    birthYear: world.year, lifespan, alive: true,
    appearance: `A ${race.name.toLowerCase()} child with ${pick(src, race.appearance)}.`,
    ancestry: race.lore,
    socialClass: opts.socialClass,
    kingdomId: kingdom.id, cityId: birthCity.id,
    attributes: attrs, traits, personality: pick(src, PERSONALITIES),
    magic: {
      canUse, school,
      affinity: school ? clamp(8 + rint(src, 0, 12)) : rint(src, 0, 12),
      mana: canUse ? 12 + Math.round(attrs.magicPotential / 4) : 0,
      maxMana: canUse ? 28 + Math.round(attrs.magicPotential / 2) : 0,
      control: canUse ? rint(src, 2, 9) : 0,
      knownSpells: [], rareTalent, artifacts: [],
    },
    health: 100,
    reputation: clamp(CLASS_REP[opts.socialClass] / 2 + rint(src, 0, 4)),
    wealth: CLASS_PURSE[opts.socialClass],
    jobId: null, jobLevel: 0, jobXp: 0,
    education: "Home & Hearth",
    titles, inventory,
    relations: {}, parentIds: [], siblingIds: [], childIds: [],
    isPlayer: true,
  };
}

export function newGame(opts: CreationOptions): GameState {
  const seed = seedFrom(opts.seedText || `${Date.now()}`);
  const rng: RngSource = { seed, rngCursor: 0 };
  const world = createWorld(rng);
  const player = buildPlayer(rng, opts, world);
  const people: Record<string, Person> = { [player.id]: player };
  const kingdom = world.kingdoms.find((k) => k.id === player.kingdomId) ?? world.kingdoms[0];
  const familyHouse = HOUSES.find((h) => h.name.toLowerCase() === player.family.toLowerCase()) ?? pick(rng, HOUSES);

  // Parents, with believable ages and class backgrounds.
  const parentCount = chance(rng, 0.09) ? 1 : 2;
  const parents: Person[] = [];
  const race = raceById(player.race);
  for (let i = 0; i < parentCount; i++) {
    const parent = createParent(rng, {
      race: player.race,
      family: player.family,
      socialClass: chance(rng, 0.16) && player.socialClass !== "Royal" ? "Noble" : player.socialClass,
      kingdomId: player.kingdomId, cityId: player.cityId, worldYear: world.year,
      age: rint(rng, 23, 43),
      gender: i === 0
        ? (chance(rng, 0.5) ? "Woman" : "Man")
        : (parents[0]?.gender === "Man" ? "Woman" : "Man"),
    });
    people[parent.id] = parent;
    parents.push(parent);
    player.parentIds.push(parent.id);
    parent.childIds.push(player.id);
    addRelation(player, parent, "parent", makeBond(rng, 72, 11), "Raised you from your first hour.");
  }
  if (parents.length === 0) player.parentIds = [];

  // Siblings
  const siblingCount = rint(rng, 0, 2);
  for (let i = 0; i < siblingCount; i++) {
    const sibling = createNpc(rng, {
      race: player.race,
      gender: pick(rng, ["Woman", "Man", "Nonbinary"] as Gender[]),
      age: rint(rng, 2, 12), family: player.family,
      socialClass: player.socialClass, kingdomId: player.kingdomId, cityId: player.cityId, worldYear: world.year,
    });
    people[sibling.id] = sibling;
    sibling.siblingIds.push(player.id);
    player.siblingIds.push(sibling.id);
    sibling.parentIds = [...player.parentIds];
    for (const parent of parents) parent.childIds.push(sibling.id);
    for (const otherId of player.siblingIds) {
      if (otherId !== sibling.id) {
        sibling.siblingIds.push(otherId);
        const other = people[otherId];
        if (other) other.siblingIds.push(sibling.id);
      }
    }
    addRelation(player, sibling, "sibling", makeBond(rng, 54, 22), "Grew up under the same roof.");
  }

  // One living grandparent, if the dice are kind.
  if (chance(rng, 0.46) && parents.length > 0) {
    const grandparent = createNpc(rng, {
      race: player.race, gender: pick(rng, ["Woman", "Man"] as Gender[]),
      age: rint(rng, 58, 79), family: player.family,
      socialClass: parents[0].socialClass, kingdomId: player.kingdomId, cityId: player.cityId, worldYear: world.year,
    });
    people[grandparent.id] = grandparent;
    addRelation(player, grandparent, "relative", makeBond(rng, 66, 14), "A grandparent with a long memory and opinions about your name.");
    if (chance(rng, 0.4)) addRelation(player, grandparent, "mentor", makeBond(rng, 58, 12), "Taught you to read the weather and the room.");
  }

  const familyWealth = Math.round(CLASS_WEALTH[opts.socialClass] * 0.82);
  const birthCity = world.cities.find((c) => c.id === player.cityId) ?? world.cities[0];
  const traits = player.traits;
  const history = [
    {
      id: `birth_${player.id}`, year: world.year,
      title: `The birth of ${player.given} ${player.family}`,
      text: `Born in ${birthCity?.name ?? "the capital"} to a ${opts.socialClass.toLowerCase()} household of ${race.name} ${race.plural}. The family register was amended in a careful hand.`,
      kind: "family" as const, importance: 3 as const, personId: player.id, kingdomId: kingdom.id,
    },
    {
      id: `house_${player.id}`, year: world.year - rint(rng, 20, 80),
      title: `House ${player.family} enters the rolls`,
      text: `The name ${player.family} appears in the ${kingdom.short} rolls of lineage. Its motto is recorded as "${familyHouse.motto}"`,
      kind: "family" as const, importance: 2 as const, personId: player.id, kingdomId: kingdom.id,
    },
    {
      id: `realm_${player.id}`, year: world.year - 1,
      title: "The Wandering Stars are read differently",
      text: "The observatories of the Sunlit Concord published an unusually cautious notice regarding the eastern sky. The crown of Aeloria has asked for a second reading.",
      kind: "world" as const, importance: 2 as const, kingdomId: kingdom.id,
    },
    {
      id: `omenfound_${player.id}`, year: world.year,
      title: "The Hollowing reaches a new marker",
      text: "Wardens reported that the eastern silence has taken another boundary stone. No one was harmed. Three villages were advised to keep their names written above their doors.",
      kind: "world" as const, importance: 1 as const,
    },
  ];

  const state: GameState = {
    version: 3, seed, rngCursor: rng.rngCursor, createdAt: Date.now(), updatedAt: Date.now(),
    saveName: opts.saveName || `The Chronicle of ${player.given} ${player.family}`,
    world, playerId: player.id, people, family: {
      name: player.family, motto: familyHouse.motto, crest: race.sigil,
      colors: [kingdom.color, kingdom.ink], ancestry: race.name,
      reputation: CLASS_REP[opts.socialClass], wealth: familyWealth,
      seatKingdomId: kingdom.id, founded: world.year - rint(rng, 30, 220),
      records: [{ generation: 1, name: `${player.given} ${player.family}`, born: world.year, note: "The first page of this chronicle." }],
      legacyPoints: 0,
    },
    history,
    achievements: [],
    flags: Object.fromEntries(traits.map((t) => [`trait_${t}`, 1])),
    eventCooldowns: {},
    activeEvent: { templateId: "birth_omen", firedYear: world.year },
    generation: 1,
    status: "playing",
    totals: { decisions: 0, expeditions: 0, promotions: 0, spellsLearned: 0, yearsLived: 0, wealthEarned: 0 },
    actionLocks: {},
    settings: { sound: false, volume: 0.35, ambience: false, reducedMotion: false, eventFrequency: "Balanced" },
  };
  state.rngCursor = rng.rngCursor;
  return state;
}

/** Create a new child in an existing state. Mutates people and the player. */
export function createChildInState(state: GameState, parentA: Person, parentB?: Person): Person {
  const rng: RngSource = { seed: state.seed, rngCursor: state.rngCursor };
  const races: RaceId[] = [parentA.race, parentB?.race ?? parentA.race];
  const childRace = chance(rng, 0.54) ? parentA.race : pick(rng, races);
  const gender = pick(rng, ["Woman", "Man", "Nonbinary"] as Gender[]);
  const child = createNpc(rng, {
    race: childRace, gender, age: 0, family: parentA.family,
    socialClass: parentA.socialClass, kingdomId: parentA.kingdomId, cityId: parentA.cityId, worldYear: state.world.year,
  });
  child.lifespan = rint(rng, raceById(childRace).lifespan[0], raceById(childRace).lifespan[1]);
  child.jobId = null; child.jobLevel = 0;
  child.parentIds = [parentA.id, ...(parentB ? [parentB.id] : [])];
  child.health = 100;
  child.wealth = 0;
  child.titles = [];
  child.magic.control = 0;
  child.magic.knownSpells = [];
  child.magic.affinity = 4;
  const inheritedPotential = Math.round((parentA.attributes.magicPotential + (parentB?.attributes.magicPotential ?? 30)) / 2 + rint(rng, -12, 16));
  child.attributes.magicPotential = clamp(inheritedPotential);
  child.magic.canUse = child.attributes.magicPotential >= 34 || chance(rng, 0.08);
  if (child.magic.canUse) {
    child.magic.school = state.people[state.playerId].magic.school ?? pick(rng, raceById(childRace).affinities);
    child.magic.maxMana = 25 + Math.round(child.attributes.magicPotential / 2);
    child.magic.mana = child.magic.maxMana;
  }
  child.traits = [pick(rng, parentA.traits), ...pickMany(rng, raceById(childRace).traits, 2)].slice(0, 3);
  state.rngCursor = rng.rngCursor;
  state.people[child.id] = child;
  parentA.childIds.push(child.id);
  if (parentB) parentB.childIds.push(child.id);
  addRelation(parentA, child, "child", makeBond(rng, 74, 10), "Your child. The house shifted to make room.");
  if (parentB) addRelation(parentB, child, "child", makeBond(rng, 74, 10), "Your child.");
  child.relations[parentA.id] = { personId: parentA.id, role: "parent", since: state.world.year, bond: makeBond(rng, 68, 10), note: "Your parent." };
  if (parentB) child.relations[parentB.id] = { personId: parentB.id, role: "parent", since: state.world.year, bond: makeBond(rng, 68, 10), note: "Your parent." };
  for (const siblingId of parentA.childIds) {
    if (siblingId === child.id) continue;
    const sibling = state.people[siblingId];
    if (!sibling) continue;
    if (!sibling.siblingIds.includes(child.id)) sibling.siblingIds.push(child.id);
    if (!child.siblingIds.includes(sibling.id)) child.siblingIds.push(sibling.id);
    if (!child.relations[sibling.id]) {
      child.relations[sibling.id] = {
        personId: sibling.id, role: "sibling", since: state.world.year,
        bond: makeBond(rng, 52, 16), note: "A sibling, with all that implies.",
      };
    }
    if (!sibling.relations[child.id]) {
      sibling.relations[child.id] = {
        personId: child.id, role: "sibling", since: state.world.year,
        bond: makeBond(rng, 52, 16), note: "A younger sibling.",
      };
    }
  }
  state.rngCursor = rng.rngCursor;
  return child;
}

export function findSpouseCandidate(state: GameState, player: Person): Person {
  const rng: RngSource = { seed: state.seed, rngCursor: state.rngCursor };
  const closeIds = new Set([...player.parentIds, ...player.siblingIds, ...player.childIds, player.spouseId].filter(Boolean));
  const candidates = Object.values(state.people).filter(
    (n) => n.alive && !closeIds.has(n.id) && n.race === player.race && state.world.year - n.birthYear >= 18 && Math.abs((state.world.year - n.birthYear) - Math.max(16, state.world.year - player.birthYear)) < 22,
  );
  let chosen = candidates.sort((a, b) => (player.relations[b.id]?.bond.affection ?? 0) - (player.relations[a.id]?.bond.affection ?? 0))[0];
  if (!chosen) {
    chosen = createNpc(rng, {
      race: chance(rng, 0.7) ? player.race : pick(rng, ["human", "high_elf", "wood_elf", "dwarf", "halfling", "beastfolk"] as RaceId[]),
      age: Math.max(20, state.world.year - player.birthYear + rint(rng, -4, 5)),
      family: pick(rng, HOUSES).name, socialClass: player.socialClass === "Royal" ? "Noble" : player.socialClass,
      kingdomId: player.kingdomId, cityId: player.cityId, worldYear: state.world.year,
    });
    state.people[chosen.id] = chosen;
    addRelation(player, chosen, "friend", makeBond(rng, 48, 14), "A meeting that became a courtship.");
  }
  state.rngCursor = rng.rngCursor;
  return chosen;
}

export function randomTraitSet(src: RngSource): TraitId[] {
  return pickMany(src, TRAITS, 2);
}

export function affinityName(id: MagicSchoolId | null): string {
  return schoolById(id).name;
}

export const FOCUS_LABELS: Record<Focus, string> = {
  mind: "Scholarship", body: "Endurance", presence: "Presence", spirit: "Insight", fortune: "Fortune",
};

export const SOCIAL_CLASSES: SocialClass[] = ["Destitute", "Commoner", "Artisan", "Merchant", "Gentry", "Noble", "Royal"];

export const creationLooks = (race: RaceId) => {
  const r = raceById(race);
  return { skin: r.skin, hair: r.hair, eye: r.eye, creature: CREATURES[0], schools: MAGIC_SCHOOLS };
};
