import type {
  Career, Effect, EventChoice, EventContext, EventTemplate, GameState, HistoryEntry,
  Person, RelationRole, RelationStats,
} from "./types";
import type { RngSource } from "./rng";
import { chance, clamp, makeId, pick, random, rint, weighted } from "./rng";
import { EVENTS } from "./content/events";
import { ACHIEVEMENTS } from "./content/achievements";
import { CAREERS, careerById, EDUCATIONS } from "./content/careers";
import { raceById } from "./content/races";
import { itemById, ITEMS } from "./content/items";
import { MAGIC_SCHOOLS, schoolById } from "./content/magic";
import { HOUSES, NAME_BANKS } from "./content/names";
import { createChildInState, createNpc, findSpouseCandidate, makeBond, pickName } from "./characterEngine";
import { kingdomById, simulateWorldYear } from "./worldEngine";
import { ageOf, displayMoney, getStage } from "./format";

export function cloneState(state: GameState): GameState {
  if (typeof structuredClone === "function") return structuredClone(state);
  return JSON.parse(JSON.stringify(state)) as GameState;
}

function syncRng(state: GameState, rng: RngSource) {
  state.rngCursor = rng.rngCursor;
}

function player(state: GameState): Person {
  return state.people[state.playerId];
}

export function formatTokens(text: string, state: GameState, extra?: { p?: Person }): string {
  const p = extra?.p ?? player(state);
  const kingdom = kingdomById(state.world, p.kingdomId);
  const city = state.world.cities.find((c) => c.id === p.cityId);
  const spouse = p.spouseId ? state.people[p.spouseId] : undefined;
  const livingParents = p.parentIds.map((id) => state.people[id]).filter(Boolean);
  const parentGender = livingParents[0]?.gender;
  const parentkind = parentGender === "Woman" ? "mother" : parentGender === "Man" ? "father" : "parent";
  return text
    .replace(/{{name}}/g, p.given)
    .replace(/{{family}}/g, p.family)
    .replace(/{{kingdom}}/g, kingdom.name)
    .replace(/{{realm}}/g, kingdom.short)
    .replace(/{{city}}/g, city?.name ?? kingdom.capital)
    .replace(/{{ruler}}/g, kingdom.ruler)
    .replace(/{{spouse}}/g, spouse?.given ?? "your spouse")
    .replace(/{{parentkind}}/g, parentkind)
    .replace(/{{year}}/g, String(state.world.year));
}

export function getEventContext(state: GameState, p = player(state)): EventContext {
  const kingdom = kingdomById(state.world, p.kingdomId);
  const city = state.world.cities.find((c) => c.id === p.cityId) ?? state.world.cities[0];
  return {
    state, p, kingdom, city,
    spouse: p.spouseId ? state.people[p.spouseId] : undefined,
    stage: getStage(ageOf(p, state.world.year), p.lifespan),
  };
}

export function choiceAvailable(state: GameState, choice: EventChoice, p = player(state)): boolean {
  if (!choice.requires) return true;
  const r = choice.requires;
  if (r.canUseMagic && !p.magic.canUse) return false;
  if (r.minWealth !== undefined && p.wealth < r.minWealth) return false;
  if (r.married && !p.spouseId) return false;
  if (r.minReputation !== undefined && p.reputation < r.minReputation) return false;
  if (r.minAge !== undefined && ageOf(p, state.world.year) < r.minAge) return false;
  if (r.trait && !p.traits.includes(r.trait)) return false;
  if (r.hasEducation && p.education !== r.hasEducation) return false;
  return true;
}

export function availableChoices(state: GameState, template: EventTemplate): EventChoice[] {
  return template.choices.filter((c) => choiceAvailable(state, c));
}

export function successChance(state: GameState, choice: EventChoice): number {
  if (!choice.test) return 100;
  const p = player(state);
  const value = p.attributes[choice.test.attribute];
  const luck = p.attributes.luck;
  return clamp(Math.round(38 + value * 0.65 + luck * 0.16 - choice.test.difficulty * 0.45), 8, 95);
}

export function getAchievementName(id: string): string {
  return ACHIEVEMENTS.find((a) => a.id === id)?.name ?? id;
}

export function checkAchievements(state: GameState): string[] {
  const unlocked: string[] = [];
  for (const achievement of ACHIEVEMENTS) {
    if (state.achievements.some((a) => a.id === achievement.id)) continue;
    let passed = false;
    try {
      passed = achievement.check(state);
    } catch {
      passed = false;
    }
    if (passed) {
      state.achievements.push({ id: achievement.id, year: state.world.year });
      unlocked.push(achievement.id);
    }
  }
  return unlocked;
}

function addHistory(state: GameState, entry: Omit<HistoryEntry, "id" | "year" | "personId"> & { importance?: 1 | 2 | 3 }) {
  state.history.unshift({
    id: makeId({ seed: state.seed, rngCursor: state.history.length + state.world.year }, "hist"),
    year: state.world.year,
    personId: state.playerId,
    title: entry.title,
    text: entry.text,
    kind: entry.kind,
    importance: entry.importance ?? 1,
    kingdomId: entry.kingdomId,
  });
  if (state.history.length > 1100) {
    const trimIndex = state.history.findIndex((entry, index) => index > 800 && entry.importance === 1 && entry.kind !== "legacy");
    if (trimIndex >= 0) state.history.splice(trimIndex, 1);
    else if (state.history.length > 1400) state.history.length = 1400;
  }
}

export function unlockAchievement(state: GameState, id: string) {
  if (!state.achievements.some((a) => a.id === id)) {
    state.achievements.push({ id, year: state.world.year });
  }
}

/* ---------------------------------- Effects --------------------------------- */

export function applyEffects(state: GameState, effects: Effect[]) {
  const rng: RngSource = { seed: state.seed, rngCursor: state.rngCursor };
  const p = player(state);
  for (const effect of effects) {
    switch (effect.t) {
      case "attr":
        p.attributes[effect.key] = clamp(p.attributes[effect.key] + effect.v);
        break;
      case "health":
        p.health = clamp(p.health + effect.v);
        break;
      case "reputation":
        p.reputation = clamp(p.reputation + effect.v);
        break;
      case "houseRep":
        state.family.reputation = clamp(state.family.reputation + effect.v);
        break;
      case "wealth": {
        p.wealth = Math.max(0, p.wealth + effect.v);
        if (effect.v > 0) state.totals.wealthEarned += effect.v;
        break;
      }
      case "mana":
        p.magic.mana = clamp(p.magic.mana + effect.v, 0, p.magic.maxMana);
        break;
      case "control":
        p.magic.control = clamp(p.magic.control + effect.v);
        if (p.magic.control > 0 && !p.magic.canUse) {
          p.magic.canUse = true;
          p.magic.school = p.magic.school ?? pick(rng, raceById(p.race).affinities);
          p.magic.maxMana = 28 + Math.round(p.attributes.magicPotential / 2);
          p.magic.mana = p.magic.maxMana;
        }
        break;
      case "affinity":
        p.magic.affinity = clamp(p.magic.affinity + effect.v);
        if (p.magic.affinity >= 22 && !p.magic.canUse) {
          p.magic.canUse = true;
          p.magic.school = p.magic.school ?? pick(rng, raceById(p.race).affinities);
          p.magic.maxMana = 28 + Math.round(p.attributes.magicPotential / 2);
          p.magic.mana = p.magic.maxMana;
        }
        break;
      case "trait":
        if (!p.traits.includes(effect.id) && p.traits.length < 6) p.traits.push(effect.id);
        break;
      case "flag":
        state.flags[effect.id] = effect.v ?? 1;
        break;
      case "item": {
        const item = itemById(effect.id);
        if (!item) break;
        const existing = p.inventory.find((stack) => stack.itemId === effect.id);
        if (existing) existing.qty += 1;
        else p.inventory.push({ itemId: effect.id, qty: 1 });
        if (item.category === "Artifact" && !p.magic.artifacts.includes(item.name)) p.magic.artifacts.push(item.name);
        break;
      }
      case "job": {
        const career = careerById(effect.id);
        if (career) {
          p.jobId = career.id;
          p.jobLevel = 0;
          p.jobXp = 0;
        }
        break;
      }
      case "title":
        if (!p.titles.includes(effect.name)) p.titles.push(effect.name);
        break;
      case "achievement":
        unlockAchievement(state, effect.id);
        break;
      case "education":
        p.education = effect.name;
        break;
      case "history":
        addHistory(state, {
          title: formatTokens(effect.title, state),
          text: formatTokens(effect.text, state),
          kind: effect.kind ?? "life",
          importance: effect.importance ?? 1,
        });
        break;
      case "bond": {
        const targets = effect.personId
          ? [p.relations[effect.personId]].filter(Boolean)
          : Object.values(p.relations).filter((r) => !effect.role || r.role === effect.role);
        for (const relationship of targets) {
          if (!relationship) continue;
          for (const [key, value] of Object.entries(effect.v) as [keyof RelationStats, number][]) {
            relationship.bond[key] = clamp(relationship.bond[key] + value);
          }
        }
        break;
      }
      case "spawn": {
        const playerAge = ageOf(p, state.world.year);
        let age = Math.max(6, playerAge + (effect.ageDelta ?? rint(rng, -4, 5)));
        if (["mentor", "teacher"].includes(effect.role)) age = Math.max(age, playerAge + rint(rng, 9, 24));
        else if (playerAge < 16) age = Math.max(6, Math.min(age, playerAge + 4));
        else age = Math.max(16, age);
        const npc = createNpc(rng, {
          race: effect.race ?? p.race,
          age,
          family: pick(rng, NAME_BANKS[p.race].family),
          socialClass: p.socialClass,
          kingdomId: p.kingdomId, cityId: p.cityId, worldYear: state.world.year,
        });
        state.people[npc.id] = npc;
        const bond = makeBond(rng, 48, 14);
        if (effect.bond) Object.assign(bond, effect.bond);
        p.relations[npc.id] = {
          personId: npc.id, role: effect.role, since: state.world.year, bond,
          note: effect.note ?? "A bond formed along the way.",
        };
        break;
      }
      case "marry": {
        const spouse = findSpouseCandidate(state, p);
        const existing = p.relations[spouse.id];
        p.spouseId = spouse.id;
        spouse.spouseId = p.id;
        spouse.family = spouse.family || p.family;
        if (existing) {
          existing.role = "spouse";
          existing.note = "Married after a courtship that began as a friendship.";
          for (const key of Object.keys(existing.bond) as (keyof RelationStats)[]) {
            existing.bond[key] = clamp(existing.bond[key] + (key === "conflict" ? -5 : 8));
          }
        } else {
          p.relations[spouse.id] = {
            personId: spouse.id, role: "spouse", since: state.world.year,
            bond: makeBond(rng, 62, 10), note: "Married in a small ceremony.",
          };
        }
        break;
      }
      case "child": {
        const spouse = p.spouseId ? state.people[p.spouseId] : undefined;
        createChildInState(state, p, spouse);
        break;
      }
      case "learnSpell": {
        const count = effect.count ?? 1;
        const school = p.magic.school ?? pick(rng, raceById(p.race).affinities);
        p.magic.canUse = true;
        p.magic.school = school;
        if (!p.magic.maxMana) p.magic.maxMana = 30;
        const schoolData = schoolById(school);
        const candidates = schoolData.spells
          .map((spell, index) => ({ id: `${school}_${index}`, minControl: spell.minControl }))
          .filter((spell) => !p.magic.knownSpells.includes(spell.id))
          .sort((a, b) => a.minControl - b.minControl);
        for (let i = 0; i < count && candidates.length > 0; i++) {
          const next = candidates.shift();
          if (!next) break;
          p.magic.knownSpells.push(next.id);
          state.totals.spellsLearned += 1;
        }
        p.magic.mana = p.magic.maxMana;
        break;
      }
      case "world": {
        if (effect.stat === "tension") {
          state.world.tension = clamp(state.world.tension + effect.v);
        } else {
          const id = effect.kingdomId ?? p.kingdomId;
          const target = state.world.kingdoms.find((k) => k.id === id);
          if (target) target[effect.stat] = clamp(target[effect.stat] + effect.v);
        }
        break;
      }
    }
  }
  syncRng(state, rng);
}

/* -------------------------------- Event flow -------------------------------- */

function eligibleEvents(state: GameState): EventTemplate[] {
  const p = player(state);
  const age = ageOf(p, state.world.year);
  const ctx = getEventContext(state, p);
  return EVENTS.filter((event) => {
    if (state.flags[`evt_${event.id}`] && event.once) return false;
    const until = state.eventCooldowns[event.id];
    if (until && state.world.year < until) return false;
    if (event.minAge !== undefined && age < event.minAge) return false;
    if (event.maxAge !== undefined && age > event.maxAge) return false;
    if (event.stages && !event.stages.includes(ctx.stage)) return false;
    if (event.races && !event.races.includes(p.race)) return false;
    if (event.requireMagic && !p.magic.canUse) return false;
    if (event.trait && !p.traits.includes(event.trait)) return false;
    if (availableChoices(state, event).length === 0) return false;
    if (event.condition) {
      try {
        if (!event.condition(ctx, state)) return false;
      } catch {
        return false;
      }
    }
    return true;
  });
}

function fireEvent(state: GameState, rng: RngSource, template: EventTemplate) {
  state.activeEvent = { templateId: template.id, firedYear: state.world.year };
  state.flags[`evt_${template.id}`] = 1;
  state.eventCooldowns[template.id] = state.world.year + (template.cooldown ?? 5);
  syncRng(state, rng);
}

function maybeFireEvent(state: GameState, rng: RngSource): boolean {
  if (state.activeEvent || state.status !== "playing") return false;
  const p = player(state);
  const age = ageOf(p, state.world.year);
  const frequency = state.settings.eventFrequency === "Sparse" ? 0.62 : state.settings.eventFrequency === "Rich" ? 1.3 : 1;
  const milestone = [2, 5, 6, 10, 13, 16, 18, 21, 25, 30, 40, 50, 60, 70].includes(age) ? 1.6 : 1;
  const probability = Math.min(0.72, 0.36 * frequency * milestone);
  if (!chance(rng, probability)) return false;
  const candidates = eligibleEvents(state);
  if (candidates.length === 0) return false;
  const template = weighted(rng, candidates);
  if (!template) return false;
  fireEvent(state, rng, template);
  return true;
}

/* ------------------------------- Yearly engine ------------------------------ */

const FLAVOUR: Record<string, string[]> = {
  Infancy: [
    "You learned the shape of the house by crawling it, and the taste of the hearthstone.",
    "A neighbour held you and told your parents you had an old face. They pretended to be offended.",
    "You slept through the loudest storm of the season while the household sat awake.",
  ],
  Childhood: [
    "You spent the long afternoons at the edge of the village, building small empires out of sticks.",
    "Lessons, chores, and one argument about the correct way to peel a root. The year was not wasted.",
    "You followed the itinerant pedlar's cart to the crossroads and were scolded all the way home.",
    "A visiting storyteller stayed two nights and left you with a fear of doors and a love of the word 'meanwhile'.",
  ],
  Adolescence: [
    "You grew out of your shoes twice and your certainties once.",
    "There was work, and there was the person you kept finding excuses to walk past. Both consumed the year.",
    "You learned something useful from someone who did not intend to teach you.",
  ],
  "Young Adulthood": [
    "You worked, argued, ate, and slept. The year assembled itself out of ordinary things.",
    "You made a small name in the market and a small enemy in the same week.",
    "You began to notice how much of the world runs on people no chronicle mentions.",
  ],
  Adulthood: [
    "The accounts balanced. The roof held. Someone you loved laughed at the table. It was a good year, though it will not be remembered.",
    "You took on more than was reasonable and discovered the unreasonable amount you could carry.",
    "A season of hard work, and a quiet pride in the work itself.",
  ],
  "Middle Age": [
    "You noticed your hands had become your parent's hands. You kept working.",
    "The younger ones began to ask you for advice. You gave it carefully, remembering when you were sure.",
    "A year of repairs: the house, the tools, a friendship you had neglected.",
  ],
  "Old Age": [
    "The mornings were slower and the light, somehow, more interesting.",
    "You told a story you had told before and discovered a new ending to it.",
    "You watched the city change and decided not to correct it.",
  ],
};

function yearlyFlavour(state: GameState, rng: RngSource): string {
  const p = player(state);
  const stage = getStage(ageOf(p, state.world.year), p.lifespan);
  const career = careerById(p.jobId);
  const base = pick(rng, FLAVOUR[stage] ?? FLAVOUR.Adulthood);
  if (career && stage !== "Infancy" && stage !== "Childhood" && chance(rng, 0.55)) {
    const labour = `${career.name.toLowerCase()} work`;
    return `${base} Your ${labour} brought in ${countedSalary(p)}, and the year closed on a full ledger.`;
  }
  if (p.spouseId && state.people[p.spouseId]?.alive && chance(rng, 0.3)) {
    return `${base} You and ${state.people[p.spouseId].given} found one evening that was entirely your own.`;
  }
  return base;
}

function countedSalary(p: Person): string {
  const career = careerById(p.jobId);
  if (!career) return "a few coins";
  const copper = career.ranks[Math.min(p.jobLevel, career.ranks.length - 1)]?.salary ?? 0;
  return displayMoney(copper);
}

export type AdvanceResult = { state: GameState; event: string | null; deaths: string[]; yearsPassed: number };

export function advanceYears(original: GameState, years: number): AdvanceResult {
  if (original.activeEvent || original.status === "ended") {
    return { state: original, event: original.activeEvent?.templateId ?? null, deaths: [], yearsPassed: 0 };
  }
  const state = cloneState(original);
  const rng: RngSource = { seed: state.seed, rngCursor: state.rngCursor };
  const deaths: string[] = [];
  let yearsPassed = 0;
  const maxYears = Math.max(1, Math.min(10, Math.round(years)));
  for (let i = 0; i < maxYears; i++) {
    const p = player(state);
    if (!p.alive || state.status === "ended") break;
    state.world.year += 1;
    yearsPassed += 1;
    state.actionLocks = {};
    const age = ageOf(p, state.world.year);
    state.totals.yearsLived = age;

    // NPC lifetimes and household changes.
    for (const npc of Object.values(state.people)) {
      if (npc.id === p.id || !npc.alive) continue;
      const npcAge = state.world.year - npc.birthYear;
      if (npcAge >= npc.lifespan) {
        npc.alive = false;
        npc.deathYear = state.world.year;
        npc.deathCause = state.world.year - p.birthYear > 50 ? "old age" : "a short illness";
        deaths.push(`${npc.given} ${npc.family}`);
        const relationship = p.relations[npc.id];
        if (relationship) {
          addHistory(state, {
            title: `${npc.given} ${npc.family} has died`,
            text: `Your ${relationship.role}, ${npc.given} ${npc.family}, died in ${state.world.year} of ${npc.deathCause}. The household keeps the name in the register.`,
            kind: "family", importance: 2,
          });
        }
      }
    }

    // Health and ageing. Decline is scaled to the lifespan of the people, so
    // long-lived characters do not wither in the middle of their lives.
    if (age < 18) {
      p.health = clamp(p.health + rint(rng, -2, 3));
    } else if (age < p.lifespan * 0.72) {
      p.health = clamp(p.health + rint(rng, -1, 2) - (p.health > 90 ? 1 : 0));
    } else if (age < p.lifespan * 0.88) {
      p.health = clamp(p.health - (chance(rng, 0.34) ? rint(rng, 1, 2) : 0));
    } else {
      p.health = clamp(p.health - (chance(rng, 0.58) ? rint(rng, 1, 3) : 0));
    }
    if (p.health < 35 && chance(rng, 0.12)) p.health = clamp(p.health - rint(rng, 2, 6));
    // A household, a healer, and an uneventful season can restore what a hard year took.
    if (p.health < 58 && age < p.lifespan * 0.9 && chance(rng, 0.45)) {
      p.health = clamp(p.health + rint(rng, 3, 9));
    }
    if (p.health > 0 && p.health < 20 && p.traits.includes("Kind")) p.health = clamp(p.health + 1);

    // Schooling begins at six, as far as the household can manage.
    if (age === 6 && (p.education === "Home & Hearth" || !p.education)) {
      const route = ["Royal", "Noble"].includes(p.socialClass) ? "Private Tutoring"
        : p.attributes.magicPotential >= 58 ? "Arcane Athenaeum"
          : p.socialClass === "Merchant" || p.socialClass === "Gentry" ? "Royal Academy" : "Village School";
      const education = EDUCATIONS.find((e) => e.name === route);
      p.education = route;
      if (education) for (const key of Object.keys(education.boosts) as (keyof typeof education.boosts)[]) {
        p.attributes[key] = clamp(p.attributes[key] + (education.boosts[key] ?? 0));
      }
      addHistory(state, {
        title: `Sent to ${route}`,
        text: `${p.given} began formal schooling at ${route} in ${state.world.year}. The family made the arrangements appropriate to its station.`,
        kind: "family", importance: 2,
      });
    }

    // Magic grows with discipline and practice.
    if (p.magic.canUse) {
      p.magic.control = clamp(p.magic.control + 1 + Math.floor(p.attributes.discipline / 42) + rint(rng, 0, 1));
      p.magic.affinity = clamp(p.magic.affinity + 1);
      p.magic.maxMana = 28 + Math.round(p.attributes.magicPotential / 2) + Math.floor(p.magic.control / 3);
      p.magic.mana = p.magic.maxMana;
      const school = p.magic.school ?? pick(rng, raceById(p.race).affinities);
      p.magic.school = school;
      const schoolData = schoolById(school);
      schoolData.spells.forEach((spell, index) => {
        const id = `${school}_${index}`;
        if (p.magic.control >= spell.minControl && !p.magic.knownSpells.includes(id) && (index === 0 || chance(rng, 0.36))) {
          p.magic.knownSpells.push(id);
          state.totals.spellsLearned += 1;
          addHistory(state, {
            title: `Learned ${spell.name}`,
            text: `After long practice, ${p.given} mastered ${spell.name}, a ${schoolData.name} working. ${spell.description}`,
            kind: "magic", importance: 2,
          });
        }
      });
    } else if (p.attributes.magicPotential >= 52 && chance(rng, 0.025)) {
      p.magic.canUse = true;
      p.magic.school = p.magic.school ?? pick(rng, raceById(p.race).affinities);
      p.magic.control = Math.max(p.magic.control, 4);
      p.magic.maxMana = 28 + Math.round(p.attributes.magicPotential / 2);
      p.magic.mana = p.magic.maxMana;
      addHistory(state, {
        title: "The Veil opened",
        text: `Late in life, the first spell answered ${p.given}. It was small, and it changed the shape of the year.`,
        kind: "magic", importance: 2,
      });
    }

    // Work and income.
    const career = careerById(p.jobId);
    if (career && age >= 16) {
      const rank = career.ranks[Math.min(p.jobLevel, career.ranks.length - 1)];
      const salary = Math.round(rank.salary * (0.94 + random(rng) * 0.14));
      p.wealth += salary;
      state.totals.wealthEarned += salary;
      p.jobXp += 16 + Math.round(p.attributes[career.advanceWith] / 4) + rint(rng, 0, 8);
      const threshold = 90 + p.jobLevel * 110;
      if (p.jobXp >= threshold && p.jobLevel < career.ranks.length - 1) {
        p.jobLevel += 1;
        p.jobXp = 0;
        state.totals.promotions += 1;
        const newRank = career.ranks[p.jobLevel];
        addHistory(state, {
          title: `Advanced to ${newRank.name}`,
          text: `Your work as a ${career.name.toLowerCase()} was recognized. You are now ${newRank.name}, and the household income has risen accordingly.`,
          kind: "life", importance: 2,
        });
      }
    } else if (!career && age >= 18 && age < 60) {
      p.wealth += 600 + rint(rng, 0, 400);
    }

    // Relationships naturally drift.
    for (const relationship of Object.values(p.relations)) {
      const other = state.people[relationship.personId];
      if (!other) continue;
      relationship.bond.familiarity = clamp(relationship.bond.familiarity + (other.alive ? 1 : 0));
      relationship.bond.conflict = clamp(relationship.bond.conflict - 1);
      if (other.alive) {
        const warm = p.traits.includes("Kind") || p.traits.includes("Loyal") ? 1 : 0;
        relationship.bond.affection = clamp(relationship.bond.affection + (relationship.bond.conflict > 40 ? -1 : warm));
      }
    }

    // The household's standing moves slowly, and only when a life gives it reason to.
    if (p.reputation >= 68 && chance(rng, 0.22) && state.family.reputation < 88) {
      state.family.reputation = clamp(state.family.reputation + 1);
    }
    if (state.flags.fled_plague && chance(rng, 0.15)) state.family.reputation = clamp(state.family.reputation - 1);
    // A share of every year's earnings belongs to the household as well as the purse.
    if (career && age >= 16) state.family.wealth = Math.max(0, Math.round(state.family.wealth * (1 + (p.reputation >= 55 ? 0.012 : 0.005))));
    if (p.childIds.length > 0) state.family.wealth = Math.max(0, Math.round(state.family.wealth - Math.min(state.family.wealth, 40 + p.childIds.length * 25)));

    addHistory(state, {
      title: `Year ${state.world.year}`,
      text: formatTokens(yearlyFlavour(state, rng), state),
      kind: "life", importance: 1,
    });

    simulateWorldYear(state);

    // End of life, handled before deciding on new events.
    if (age >= p.lifespan || p.health <= 0) {
      endLife(state, p.health <= 0 ? "illness" : "old age");
      break;
    }
    if (age > p.lifespan * 0.93 && chance(rng, 0.05 + Math.max(0, age - p.lifespan * 0.93) / Math.max(1, p.lifespan))) {
      endLife(state, "old age");
      break;
    }

    checkAchievements(state);
    if (maybeFireEvent(state, rng)) {
      syncRng(state, rng);
      break;
    }
    syncRng(state, rng);
  }
  syncRng(state, rng);
  state.updatedAt = Date.now();
  return {
    state,
    event: state.activeEvent?.templateId ?? null,
    deaths,
    yearsPassed,
  };
}

/* ------------------------------- Event choices ------------------------------ */

export function resolveEvent(original: GameState, choiceId: string): GameState {
  if (!original.activeEvent) return original;
  const template = EVENTS.find((e) => e.id === original.activeEvent?.templateId);
  if (!template) return { ...original, activeEvent: null };
  const choice = template.choices.find((c) => c.id === choiceId);
  if (!choice || !choiceAvailable(original, choice)) return original;
  const state = cloneState(original);
  const rng: RngSource = { seed: state.seed, rngCursor: state.rngCursor };
  let outcome = choice.success;
  let succeeded = true;
  if (choice.test) {
    const chanceValue = successChance(state, choice);
    succeeded = random(rng) * 100 <= chanceValue;
    if (!succeeded && choice.failure) outcome = choice.failure;
  }
  applyEffects(state, outcome.effects);
  const formatted = formatTokens(outcome.text, state);
  state.lastOutcome = { text: formatted, year: state.world.year };
  state.totals.decisions += 1;
  state.activeEvent = null;
  state.flags[`evt_${template.id}`] = 1;
  addHistory(state, {
    title: template.title,
    text: formatted,
    kind: template.category === "Magic" ? "magic" : template.category === "Politics" ? "politics"
      : template.category === "Romance" || template.category === "Family" ? "family"
        : template.category === "Discovery" || template.category === "Adventure" ? "discovery"
          : "life",
    importance: template.major ? 2 : 1,
  });
  state.updatedAt = Date.now();
  checkAchievements(state);
  syncRng(state, rng);
  return state;
}

/* --------------------------------- Endings ---------------------------------- */

export function computeEnding(state: GameState): NonNullable<GameState["ending"]> {
  const p = player(state);
  const age = ageOf(p, state.world.year);
  const houseHigh = state.family.reputation >= 75;
  let title = "The Quiet Chronicle";
  let flavor = `A life of ${age} years, lived mostly in the spaces between other people's histories.`;
  if (p.jobId === "monarch") {
    title = "The Crown Remembered";
    flavor = `A reign measured not in years but in the laws that outlived it. The court will argue about ${p.given} for a century.`;
  } else if (p.reputation >= 80 || p.titles.some((t) => t.toLowerCase().includes("legend"))) {
    title = "A Name That Stays";
    flavor = `They will get the details wrong and the shape right. ${p.given} ${p.family} became the kind of story a stranger tells to make a point.`;
  } else if (houseHigh || state.generation > 1) {
    title = "A House, Not a Life";
    flavor = `The person ends. The name continues. What ${p.given} built is now a set of expectations carried by other people.`;
  } else if (p.magic.control >= 70) {
    title = "The Last Light in the Athenaeum";
    flavor = `The spells remain in the margins of a book, in a hand nobody alive can quite place.`;
  } else if (p.wealth >= 500 * 10000) {
    title = "A Ledger Written in Gold";
    flavor = `The accounts were beautiful, and generous, and complicated. Three charities and one rival fought over the will.`;
  } else if (p.jobId && careerById(p.jobId) && p.jobLevel >= 3) {
    title = "The Master's Hands";
    flavor = `The work remains, unshowy and exact. A younger craftsperson runs a thumb over the join and wonders how it was done.`;
  }
  const motto = state.family.motto;
  return {
    title,
    flavor,
    age,
    cause: p.causeOfDeath ?? "old age",
    epitaph: `${p.given} ${p.family}, ${raceById(p.race).name}, ${age} years. ${motto}`,
  };
}

export function endLife(state: GameState, cause: string) {
  const p = player(state);
  const age = ageOf(p, state.world.year);
  p.alive = false;
  p.deathYear = state.world.year;
  p.deathCause = cause;
  p.causeOfDeath = cause;
  state.status = "ended";
  state.activeEvent = null;
  state.flags[`end_${cause}`] = 1;
  const ending = computeEnding(state);
  state.ending = ending;
  p.epitaph = ending.epitaph;
  state.family.legacyPoints += Math.round(p.reputation / 4) + state.generation * 5;
  state.family.records.push({
    generation: state.generation,
    name: `${p.given} ${p.family}`,
    born: p.birthYear,
    died: state.world.year,
    note: ending.title,
  });
  addHistory(state, {
    title: `The death of ${p.given} ${p.family}`,
    text: `${p.given} ${p.family} died in ${state.world.year} at the age of ${age}, of ${cause}. ${ending.flavor}`,
    kind: "legacy", importance: 3,
  });
  checkAchievements(state);
}

export function eligibleSuccessors(state: GameState): Person[] {
  const p = player(state);
  return p.childIds
    .map((id) => state.people[id])
    .filter((child) => !!child && child.alive && state.world.year - child.birthYear >= 16)
    .sort((a, b) => b.attributes.wisdom + b.reputation - (a.attributes.wisdom + a.reputation));
}

export function continueAs(original: GameState, successorId: string): GameState {
  const state = cloneState(original);
  const old = player(state);
  const successor = state.people[successorId];
  if (!successor) return original;
  old.isPlayer = false;
  successor.isPlayer = true;
  successor.spouseId = successor.spouseId;
  state.playerId = successor.id;
  successor.wealth += Math.round(old.wealth * 0.55);
  successor.wealth = Math.max(successor.wealth, 0);
  if (old.titles.length > 0) {
    const inherited = `Heir of ${old.family}`;
    if (!successor.titles.includes(inherited)) successor.titles.push(inherited);
  }
  successor.reputation = clamp(successor.reputation + 8);
  // An heirloom and an inherited trait carry the previous life forward.
  const heirloom = old.inventory.find((stack) => {
    const item = itemById(stack.itemId);
    return item && ["Artifact", "Collectible", "Book"].includes(item.category);
  });
  if (heirloom && !successor.inventory.some((s) => s.itemId === heirloom.itemId)) {
    successor.inventory.push({ itemId: heirloom.itemId, qty: 1 });
  }
  const inheritedTrait = old.traits.find((t) => !successor.traits.includes(t));
  if (inheritedTrait && successor.traits.length < 5) successor.traits.push(inheritedTrait);
  successor.magic.canUse = successor.magic.canUse || old.magic.canUse;
  if (successor.magic.canUse) {
    successor.magic.school = successor.magic.school ?? old.magic.school;
    successor.magic.affinity = clamp(successor.magic.affinity + 6);
    successor.magic.control = Math.max(successor.magic.control, 4);
    successor.magic.maxMana = Math.max(30, successor.magic.maxMana);
    successor.magic.mana = successor.magic.maxMana;
  }
  for (const siblingId of successor.siblingIds) {
    const sibling = state.people[siblingId];
    if (sibling && sibling.alive && !successor.relations[siblingId]) {
      successor.relations[siblingId] = { personId: siblingId, role: "sibling", since: successor.birthYear, bond: makeBond({ seed: state.seed, rngCursor: state.rngCursor }, 50, 15), note: "Your sibling." };
    }
  }
  state.family.wealth = Math.max(0, Math.round(state.family.wealth + successor.wealth * 0.25));
  old.wealth = 0;
  state.family.reputation = clamp(state.family.reputation + 4);
  state.family.records.push({
    generation: state.generation + 1,
    name: `${successor.given} ${successor.family}`,
    born: successor.birthYear,
    note: `Inherited the chronicle of ${old.given} ${old.family}.`,
  });
  state.generation += 1;
  state.status = "playing";
  state.ending = undefined;
  state.activeEvent = null;
  state.eventCooldowns = {};
  for (const key of Object.keys(state.flags)) {
    if (key.startsWith("evt_") || key.startsWith("edu_")) delete state.flags[key];
  }
  state.achievements = state.achievements;
  state.lastOutcome = {
    text: `The chronicle passes to ${successor.given} ${successor.family}, age ${state.world.year - successor.birthYear}. The world remembers the house, if not yet this name.`,
    year: state.world.year,
  };
  state.totals.decisions += 1;
  state.actionLocks = {};
  state.history.unshift({
    id: makeId(state as unknown as RngSource, "legacy"),
    year: state.world.year,
    title: `The chronicle passes to ${successor.given}`,
    text: `After the death of ${old.given} ${old.family}, the family legacy passed to ${successor.given} ${successor.family}. The household survives; the story continues.`,
    kind: "legacy", importance: 3, personId: successor.id,
  });
  unlockAchievement(state, "legacy_keeper");
  state.updatedAt = Date.now();
  return state;
}

export function newLifeInSameWorld(original: GameState): GameState {
  const state = cloneState(original);
  const rng: RngSource = { seed: state.seed ^ 0x9e3779b9, rngCursor: state.rngCursor + 11 };
  const old = player(state);
  const gender = pick(rng, ["Woman", "Man", "Nonbinary"] as const);
  const race = pick(rng, ["human", "high_elf", "wood_elf", "dark_elf", "dwarf", "beastfolk", "dragonkin", "demon", "celestial", "halfling", "orc"] as const);
  const kingdom = pick(rng, state.world.kingdoms.filter((k) => k.id !== "ancient_order"));
  const city = state.world.cities.find((c) => c.kingdomId === kingdom.id) ?? state.world.cities[0];
  const names = pickName(rng, race, gender);
  const house = pick(rng, HOUSES);
  const socialClass = pick(rng, ["Destitute", "Commoner", "Commoner", "Artisan", "Merchant", "Gentry"] as const);
  const playerPerson = createNpc(rng, {
    race, gender, age: 16, family: house.name, socialClass,
    kingdomId: kingdom.id, cityId: city.id, worldYear: state.world.year,
  });
  playerPerson.isPlayer = true;
  playerPerson.birthYear = state.world.year - 16;
  playerPerson.attributes.magicPotential = clamp(playerPerson.attributes.magicPotential + 4);
  playerPerson.education = "Independent Learning";
  playerPerson.jobId = null;
  playerPerson.wealth = 420;
  playerPerson.titles = [`Of the ${house.name} line`];
  playerPerson.relations = {};
  state.people[playerPerson.id] = playerPerson;
  state.playerId = playerPerson.id;
  state.family = {
    name: house.name, motto: house.motto, crest: raceById(race).sigil,
    colors: [kingdom.color, kingdom.ink], ancestry: raceById(race).name,
    reputation: 22, wealth: 1600, seatKingdomId: kingdom.id,
    founded: state.world.year, records: [
      { generation: state.generation + 1, name: `${names.given} ${house.name}`, born: state.world.year - 16, note: `A new house begins after the passing of ${old.given} ${old.family}.` },
    ], legacyPoints: state.family.legacyPoints + 10,
  };
  state.generation += 1;
  state.status = "playing";
  state.ending = undefined;
  state.activeEvent = null;
  state.flags = {};
  state.eventCooldowns = {};
  state.actionLocks = {};
  state.lastOutcome = {
    text: `${names.given} ${house.name}, age 16, inherits a world shaped by a life now ended. Their story begins in ${city.name}.`,
    year: state.world.year,
  };
  state.history.unshift({
    id: makeId(state as unknown as RngSource, "legacy"),
    year: state.world.year,
    title: `The world turns without ${old.given}`,
    text: `In ${city.name}, a young ${raceById(race).name.toLowerCase()} named ${names.given} ${house.name} begins a new chronicle in a world that outlived the old one.`,
    kind: "legacy", importance: 3, personId: playerPerson.id,
  });
  syncRng(state, rng);
  state.updatedAt = Date.now();
  return state;
}

/* -------------------------------- Player acts ------------------------------- */

export interface ActionResult { state: GameState; error?: string; message?: string }

export function changeCareer(original: GameState, careerId: string): ActionResult {
  const career = careerById(careerId);
  if (!career) return { state: original, error: "That calling is not recorded in any guild." };
  const p = player(original);
  const age = ageOf(p, original.world.year);
  const problem = validateCareer(original, p, career, age);
  if (problem) return { state: original, error: problem };
  const state = cloneState(original);
  const playerNow = player(state);
  playerNow.jobId = career.id;
  playerNow.jobLevel = 0;
  playerNow.jobXp = 0;
  playerNow.reputation = clamp(playerNow.reputation + 2);
  addHistory(state, {
    title: `Began work as a ${career.name}`,
    text: `You took up the calling of ${career.name} in ${state.world.year}, starting as ${career.ranks[0].name}. The guilds keep their own account of this.`,
    kind: "life", importance: 2,
  });
  return { state, message: `You are now a ${career.ranks[0].name}.` };
}

export function validateCareer(_state: GameState, p: Person, career: Career, age: number): string | null {
  if (age < career.requirements.minAge) return `You must be at least ${career.requirements.minAge} to take up this calling.`;
  if (career.requirements.magic && !p.magic.canUse) return "This calling requires a living connection to the Veil.";
  if (career.requirements.reputation && p.reputation < career.requirements.reputation) {
    return `This role requires a reputation of ${career.requirements.reputation} (yours is ${p.reputation}).`;
  }
  if (career.requirements.education && !career.requirements.education.includes(p.education)) {
    return `Requires one of: ${career.requirements.education.join(", ")}. Your education is ${p.education}.`;
  }
  if (career.requirements.attributes) {
    for (const [key, value] of Object.entries(career.requirements.attributes) as [keyof Person["attributes"], number][]) {
      if (p.attributes[key] < value) return `Requires ${key} ${value}; yours is ${p.attributes[key]}.`;
    }
  }
  if (career.id === "monarch") {
    const royal = ["Noble", "Royal"].includes(p.socialClass);
    if (!royal && p.reputation < 75) return "The realm will not accept a commoner on the throne without a legendary reputation.";
  }
  return null;
}

export function takeEducation(original: GameState, educationId: string): ActionResult {
  const entry = EDUCATIONS.find((e) => e.id === educationId);
  if (!entry) return { state: original, error: "No such school." };
  const state = cloneState(original);
  const p = player(state);
  const age = ageOf(p, state.world.year);
  if (age < 6) return { state: original, error: "You are too young for formal schooling." };
  if (age > 42) return { state: original, error: "The schools of the realm are for the young; your education is already written." };
  if (state.flags[`edu_${entry.id}`]) return { state: original, error: "You have already completed that course of study. Its lessons cannot be taken twice." };
  if (p.wealth < entry.tuition) return { state: original, error: `You cannot afford the ${displayMoney(entry.tuition)} tuition.` };
  p.wealth -= entry.tuition;
  p.education = entry.name;
  state.flags[`edu_${entry.id}`] = 1;
  for (const key of Object.keys(entry.boosts) as (keyof typeof entry.boosts)[]) {
    p.attributes[key] = clamp(p.attributes[key] + (entry.boosts[key] ?? 0));
  }
  addHistory(state, {
    title: `Enrolled in ${entry.name}`,
    text: `${entry.description} The tuition was paid, and the year's study left its mark.`,
    kind: "life", importance: 2,
  });
  return { state, message: `${entry.name} is now your education.` };
}

export function practiceMagic(original: GameState): ActionResult {
  const state = cloneState(original);
  const p = player(state);
  if (state.actionLocks.practice === state.world.year) return { state: original, error: "You have already devoted this year's quiet hours to the Veil." };
  const rng: RngSource = { seed: state.seed, rngCursor: state.rngCursor };
  state.actionLocks.practice = state.world.year;
  if (!p.magic.canUse) {
    if (p.attributes.magicPotential < 45) return { state: original, error: "The Veil does not answer you. Your potential is too faint for practice." };
    if (chance(rng, 0.42)) {
      p.magic.canUse = true;
      p.magic.school = p.magic.school ?? pick(rng, raceById(p.race).affinities);
      p.magic.control = clamp(p.magic.control + 5);
      p.magic.maxMana = 28 + Math.round(p.attributes.magicPotential / 2);
      p.magic.mana = p.magic.maxMana;
      addHistory(state, { title: "The Veil answered", text: "After years of failed meditation, a spell finally answered your attention.", kind: "magic", importance: 2 });
      syncRng(state, rng);
      return { state, message: "The Veil opens. You have become a practitioner of magic." };
    }
    syncRng(state, rng);
    return { state, error: "You meditate until your knees ache. The Veil remains closed." };
  }
  const gain = 2 + Math.floor(p.attributes.discipline / 35) + rint(rng, 0, 2);
  p.magic.control = clamp(p.magic.control + gain);
  p.magic.affinity = clamp(p.magic.affinity + 2);
  p.magic.maxMana = 28 + Math.round(p.attributes.magicPotential / 2) + Math.floor(p.magic.control / 3);
  p.magic.mana = p.magic.maxMana;
  const school = p.magic.school ?? "light";
  const schoolData = schoolById(school);
  let learned: string | null = null;
  schoolData.spells.forEach((spell, index) => {
    const id = `${school}_${index}`;
    if (!learned && p.magic.control >= spell.minControl && !p.magic.knownSpells.includes(id)) {
      p.magic.knownSpells.push(id);
      learned = spell.name;
      state.totals.spellsLearned += 1;
    }
  });
  addHistory(state, {
    title: "A season of practice",
    text: `You studied the ${schoolData.name} workings and brought your control to ${p.magic.control}.${learned ? ` In the last week, you mastered ${learned}.` : ""}`,
    kind: "magic", importance: 1,
  });
  syncRng(state, rng);
  checkAchievements(state);
  return { state, message: learned ? `Practice bore fruit: you learned ${learned}.` : `Your control rises to ${p.magic.control}.` };
}

export function socialize(original: GameState, personId: string): ActionResult {
  const state = cloneState(original);
  const p = player(state);
  const other = state.people[personId];
  if (!other) return { state: original, error: "That person is not in your circle." };
  if (!other.alive) return { state: original, error: `${other.given} is no longer living.` };
  if (state.actionLocks.social === state.world.year) return { state: original, error: "You have already set aside this year's time for a visit. The rest of the year has other claims." };
  const relation = p.relations[personId];
  if (!relation) return { state: original, error: "There is no relationship to spend time on." };
  const rng: RngSource = { seed: state.seed, rngCursor: state.rngCursor };
  const warm = 5 + Math.floor(p.attributes.charisma / 18) + (p.traits.includes("Compassionate") ? 2 : 0);
  relation.bond.affection = clamp(relation.bond.affection + warm);
  relation.bond.trust = clamp(relation.bond.trust + Math.max(1, warm - 3));
  relation.bond.familiarity = clamp(relation.bond.familiarity + 3);
  relation.bond.conflict = clamp(relation.bond.conflict - 6);
  if (relation.bond.conflict > 50 && chance(rng, 0.3)) {
    relation.bond.conflict = clamp(relation.bond.conflict - 8);
    syncRng(state, rng);
    return { state, message: `You and ${other.given} finally speak of the old grievance. It does not vanish, but it loosens.` };
  }
  const messages = [
    `You spend long evenings with ${other.given}, sharing news, bread, and the sort of silence that does not need filling.`,
    `${other.given} has been meaning to ask your advice. You give the year's best hours to the conversation.`,
    `A walk, a borrowed book, an argument about a bridge. The bond with ${other.given} grows sturdier.`,
  ];
  addHistory(state, { title: `Time with ${other.given}`, text: pick(rng, messages), kind: "life", importance: 1 });
  syncRng(state, rng);
  state.actionLocks.social = state.world.year;
  state.updatedAt = Date.now();
  return { state, message: `Your bond with ${other.given} deepens.` };
}

export function petitionPromotion(original: GameState): ActionResult {
  const state = cloneState(original);
  const p = player(state);
  const career = careerById(p.jobId);
  if (!career) return { state: original, error: "You have no trade to petition for advancement." };
  if (state.actionLocks.petition === state.world.year) return { state: original, error: "You have already made your case this year. Patience is part of the trade." };
  if (p.jobLevel >= career.ranks.length - 1) return { state: original, error: "You already hold the final rank of your calling." };
  const rng: RngSource = { seed: state.seed, rngCursor: state.rngCursor };
  state.actionLocks.petition = state.world.year;
  const chanceValue = 28 + p.attributes.discipline / 3 + p.reputation / 4 + p.jobXp / 6 + (p.jobLevel > 1 ? 10 : 0);
  if (chanceValue >= 70) {
    p.jobLevel += 1;
    p.jobXp = 0;
    state.totals.promotions += 1;
    addHistory(state, { title: `Advanced to ${career.ranks[p.jobLevel].name}`, text: `Your petition was granted. You are now ${career.ranks[p.jobLevel].name}.`, kind: "life", importance: 2 });
    syncRng(state, rng);
    checkAchievements(state);
    return { state, message: `The petition is granted. You are now ${career.ranks[p.jobLevel].name}.` };
  }
  p.jobXp += 30;
  p.reputation = clamp(p.reputation + 1);
  syncRng(state, rng);
  return { state, message: "Your petition is heard and set aside for a future season. The work itself is not wasted." };
}

export function goOnExpedition(original: GameState, cityId: string): ActionResult {
  const state = cloneState(original);
  const p = player(state);
  const city = state.world.cities.find((c) => c.id === cityId);
  if (!city) return { state: original, error: "That place cannot be found on the map." };
  if (ageOf(p, state.world.year) < 16) return { state: original, error: "You are too young to travel beyond the marker stones." };
  const used = Number(state.flags.expedition_year) === state.world.year ? Number(state.flags.expedition_count ?? 0) : 0;
  if (used >= 2) return { state: original, error: "The year has claimed its portion of adventure. Return in the spring." };
  const rng: RngSource = { seed: state.seed, rngCursor: state.rngCursor };
  state.flags.expedition_year = state.world.year;
  state.flags.expedition_count = used + 1;
  state.actionLocks.expedition = state.world.year;
  state.totals.expeditions += 1;
  const danger = Math.max(1, city.danger ?? 1);
  const equipment = p.inventory
    .filter((stack) => stack.equipped)
    .reduce((sum, stack) => sum + (itemById(stack.itemId)?.bonus ?? 0), 0);
  const test = p.attributes.agility * 0.4 + p.attributes.wisdom * 0.3 + p.attributes.luck * 0.3 + equipment * 2 + (p.traits.includes("Brave") ? 6 : 0);
  const threshold = danger * 22 + 12;
  const success = test + rint(rng, 0, 22) > threshold;
  const place = `${city.name}`;
  if (success) {
    const lootTable = danger >= 3 ? ["runed_blade", "moon_tear", "lexicon_of_ophir", "hollow_compass", "silver_oath_ring"] : ["healers_kit", "moonwater", "shield_pin", "map_of_old_roads", "ember_shard"];
    const lootId = pick(rng, lootTable);
    const gold = 1000 + danger * rint(rng, 400, 1100);
    const existing = p.inventory.find((s) => s.itemId === lootId);
    if (existing) existing.qty += 1; else p.inventory.push({ itemId: lootId, qty: 1 });
    p.wealth += gold;
    state.totals.wealthEarned += gold;
    p.health = clamp(p.health - Math.max(2, danger * 3 - equipment));
    p.reputation = clamp(p.reputation + 3 + danger);
    if (city.type === "Ruin") state.flags.discovered_ruin = 1;
    addHistory(state, {
      title: `Expedition to ${place}`,
      text: `You journeyed beyond the safe roads to ${place}. You returned with ${itemById(lootId)?.name ?? "a find"}, ${displayMoney(gold)}, and a story that improves with each telling.`,
      kind: "discovery", importance: danger >= 3 ? 2 : 1,
    });
    syncRng(state, rng);
    checkAchievements(state);
    return { state, message: `You return safely from ${place} with ${itemById(lootId)?.name ?? "a find"} and ${displayMoney(gold)}.` };
  }
  const lost = Math.min(p.wealth, 600 + danger * 350);
  p.wealth -= lost;
  p.health = clamp(p.health - danger * 6 - rint(rng, 2, 8));
  p.reputation = clamp(p.reputation + 1);
  addHistory(state, {
    title: `Hard road to ${place}`,
    text: `The expedition to ${place} went badly. You came back lighter of purse and heavier of scar. The road keeps its own accounts.`,
    kind: "discovery", importance: 1,
  });
  syncRng(state, rng);
  checkAchievements(state);
  return { state, message: `The road exacts its price. You lose ${displayMoney(lost)} and some health, and return alive.` };
}

export function useItem(original: GameState, itemId: string): ActionResult {
  const item = itemById(itemId);
  const state = cloneState(original);
  const p = player(state);
  const stack = p.inventory.find((s) => s.itemId === itemId);
  if (!item || !stack) return { state: original, error: "You do not carry that." };
  if (item.heal) {
    if (p.health >= 100) return { state: original, error: "You are already in good health." };
    p.health = clamp(p.health + item.heal);
    stack.qty -= 1;
    if (stack.qty <= 0) p.inventory = p.inventory.filter((s) => s.itemId !== itemId);
    return { state, message: `You use the ${item.name} and recover ${item.heal} health.` };
  }
  return { state: original, error: `${item.name} is not something you can use up.` };
}

export function sellItem(original: GameState, itemId: string): ActionResult {
  const item = itemById(itemId);
  const state = cloneState(original);
  const p = player(state);
  const stack = p.inventory.find((s) => s.itemId === itemId);
  if (!item || !stack) return { state: original, error: "You do not carry that." };
  const value = Math.round(item.value * 0.5);
  p.wealth += value;
  stack.qty -= 1;
  if (stack.qty <= 0) p.inventory = p.inventory.filter((s) => s.itemId !== itemId);
  return { state, message: `Sold ${item.name} for ${displayMoney(value)}.` };
}

export function toggleEquip(original: GameState, itemId: string): ActionResult {
  const item = itemById(itemId);
  const state = cloneState(original);
  const p = player(state);
  const stack = p.inventory.find((s) => s.itemId === itemId);
  if (!item || !stack) return { state: original, error: "You do not carry that." };
  if (!["Weapon", "Armor", "Clothing", "Book", "Artifact"].includes(item.category)) {
    return { state: original, error: "That item cannot be equipped." };
  }
  const next = !stack.equipped;
  if (next) {
    for (const other of p.inventory) {
      const otherItem = itemById(other.itemId);
      if (other !== stack && other.equipped && otherItem?.category === item.category) other.equipped = false;
    }
  }
  stack.equipped = next;
  return { state, message: `${item.name} ${next ? "equipped" : "put away"}.` };
}

export function updateSaveName(original: GameState, name: string): GameState {
  const state = cloneState(original);
  state.saveName = name.trim().slice(0, 80) || state.saveName;
  state.updatedAt = Date.now();
  return state;
}

export const ALL_CAREERS = CAREERS;
export const ALL_EDUCATION = EDUCATIONS;
export const ALL_ITEMS = ITEMS;
export const ALL_EVENTS = EVENTS;
export const ALL_SCHOOLS = MAGIC_SCHOOLS;
export const getCareer = careerById;
export const getItem = itemById;
export const getSpouse = (state: GameState, p: Person) => (p.spouseId ? state.people[p.spouseId] : undefined);
export const getRelation = (p: Person, id: string) => p.relations[id];
export const relationRoles: RelationRole[] = ["parent", "sibling", "child", "spouse", "friend", "rival", "mentor", "teacher", "relative", "ally", "acquaintance"];
export const emptyBond: RelationStats = { trust: 0, affection: 0, respect: 0, familiarity: 0, conflict: 0 };
export const getStageFor = (state: GameState, p: Person) => getStage(ageOf(p, state.world.year), p.lifespan);
