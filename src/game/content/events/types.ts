/* Core data contracts for Etheria. Everything persisted in a save is JSON-safe. */

export const SAVE_VERSION = 3;

export type RaceId =
  | "human" | "high_elf" | "wood_elf" | "dark_elf" | "dwarf" | "beastfolk"
  | "dragonkin" | "demon" | "celestial" | "halfling" | "orc" | "ancient";

export type Gender = "Woman" | "Man" | "Nonbinary";

export type LifeStage =
  | "Infancy" | "Childhood" | "Adolescence" | "Young Adulthood"
  | "Adulthood" | "Middle Age" | "Old Age";

export type SocialClass =
  | "Destitute" | "Commoner" | "Artisan" | "Merchant" | "Gentry" | "Noble" | "Royal";

export type AttributeKey =
  | "intelligence" | "strength" | "agility" | "wisdom" | "charisma"
  | "creativity" | "discipline" | "luck" | "leadership" | "magicPotential";

export const ATTRIBUTE_LABELS: Record<AttributeKey, string> = {
  intelligence: "Intelligence", strength: "Strength", agility: "Agility",
  wisdom: "Wisdom", charisma: "Charisma", creativity: "Creativity",
  discipline: "Discipline", luck: "Luck", leadership: "Leadership",
  magicPotential: "Magic Potential",
};

export type TraitId =
  | "Brave" | "Curious" | "Ambitious" | "Kind" | "Ruthless" | "Intelligent"
  | "Greedy" | "Loyal" | "Cautious" | "Charismatic" | "Rebellious" | "Disciplined"
  | "Compassionate" | "Arrogant" | "Mysterious";

export const TRAITS: TraitId[] = [
  "Brave", "Curious", "Ambitious", "Kind", "Ruthless", "Intelligent", "Greedy",
  "Loyal", "Cautious", "Charismatic", "Rebellious", "Disciplined", "Compassionate",
  "Arrogant", "Mysterious",
];

export type MagicSchoolId =
  | "fire" | "water" | "wind" | "earth" | "lightning" | "ice" | "light"
  | "darkness" | "nature" | "blood" | "spirit" | "time" | "space" | "void" | "ancient";

export interface Attributes {
  intelligence: number; strength: number; agility: number; wisdom: number;
  charisma: number; creativity: number; discipline: number; luck: number;
  leadership: number; magicPotential: number;
}

export interface Race {
  id: RaceId;
  name: string;
  plural: string;
  homeland: string;
  lifespan: [number, number];
  height: string;
  blurb: string;
  lore: string;
  culture: string;
  strengths: string[];
  weaknesses: string[];
  affinities: MagicSchoolId[];
  traits: TraitId[];
  naturalMagic: number;
  classes: [SocialClass, number][];
  appearance: string[];
  hair: string[];
  skin: string[];
  eye: string[];
  sigil: string;
}

export interface MagicState {
  canUse: boolean;
  school: MagicSchoolId | null;
  affinity: number;
  mana: number;
  maxMana: number;
  control: number;
  knownSpells: string[];
  rareTalent: string | null;
  artifacts: string[];
}

export interface RelationStats {
  trust: number; affection: number; respect: number; familiarity: number; conflict: number;
}

export type RelationRole =
  | "parent" | "sibling" | "child" | "spouse" | "friend" | "rival"
  | "mentor" | "teacher" | "relative" | "ally" | "acquaintance";

export interface Relationship {
  personId: string;
  role: RelationRole;
  since: number;
  bond: RelationStats;
  note: string;
}

export interface ItemStack {
  itemId: string;
  qty: number;
  equipped?: boolean;
}

export interface Person {
  id: string;
  given: string;
  family: string;
  race: RaceId;
  gender: Gender;
  pronouns: string;
  birthYear: number;
  lifespan: number;
  alive: boolean;
  deathYear?: number;
  deathCause?: string;
  appearance: string;
  ancestry: string;
  socialClass: SocialClass;
  kingdomId: string;
  cityId: string;
  attributes: Attributes;
  traits: TraitId[];
  personality: string;
  magic: MagicState;
  health: number;
  reputation: number;
  wealth: number; // copper
  jobId: string | null;
  jobLevel: number;
  jobXp: number;
  education: string;
  titles: string[];
  inventory: ItemStack[];
  relations: Record<string, Relationship>;
  parentIds: string[];
  siblingIds: string[];
  childIds: string[];
  spouseId?: string;
  isPlayer?: boolean;
  epitaph?: string;
  causeOfDeath?: string;
}

export interface CareerRank { name: string; salary: number }

export interface Career {
  id: string;
  name: string;
  category: "Craft" | "Commerce" | "Arcane" | "Martial" | "Learning" | "Faith" | "Wilds" | "Nobility" | "Underworld";
  icon: string;
  description: string;
  ranks: CareerRank[];
  requirements: {
    minAge: number;
    attributes?: Partial<Record<AttributeKey, number>>;
    education?: string[];
    magic?: boolean;
    reputation?: number;
  };
  advanceWith: AttributeKey;
  unique?: boolean;
}

export interface Item {
  id: string;
  name: string;
  category: "Weapon" | "Armor" | "Clothing" | "Potion" | "Material" | "Book" | "Artifact" | "Collectible" | "Quest";
  rarity: "Common" | "Uncommon" | "Rare" | "Legendary";
  value: number;
  description: string;
  icon: string;
  heal?: number;
  bonus?: number;
}

export interface Kingdom {
  id: string;
  name: string;
  short: string;
  epithet: string;
  continent: string;
  government: string;
  ruler: string;
  dynasty: string;
  capital: string;
  religion: string;
  culture: string;
  population: number;
  wealth: number;
  military: number;
  stability: number;
  color: string;
  ink: string;
  emblem: string;
  founded: number;
  lore: string;
  laws: string[];
  allies: string[];
  rivals: string[];
  diplomatic: Record<string, number>;
}

export interface City {
  id: string;
  name: string;
  kingdomId: string;
  type: "Capital" | "City" | "Town" | "Village" | "Ruin" | "Grove" | "Fortress";
  x: number;
  y: number;
  population: number;
  blurb: string;
  danger?: number;
}

export interface God {
  id: string; name: string; domain: string; symbol: string; description: string;
}

export interface Beast {
  id: string; name: string; habitat: string; rarity: "Common" | "Rare" | "Legendary";
  description: string; danger: number;
}

export interface Realm {
  id: string; name: string; subtitle: string; description: string; icon: string;
}

export interface WorldState {
  name: string;
  era: string;
  year: number;
  tension: number;
  kingdoms: Kingdom[];
  cities: City[];
  religions: string[];
  gods: God[];
  beasts: Beast[];
  realms: Realm[];
  prophecy: string;
}

export interface HistoryEntry {
  id: string;
  year: number;
  title: string;
  text: string;
  kind: "life" | "family" | "realm" | "world" | "war" | "discovery" | "legacy" | "magic" | "politics" | "history";
  importance: 1 | 2 | 3;
  personId?: string;
  kingdomId?: string;
}

export interface FamilyState {
  name: string;
  motto: string;
  crest: string;
  colors: [string, string];
  ancestry: string;
  reputation: number;
  wealth: number;
  seatKingdomId: string;
  founded: number;
  records: { generation: number; name: string; born: number; died?: number; note: string }[];
  legacyPoints: number;
}

export type Effect =
  | { t: "attr"; key: AttributeKey; v: number }
  | { t: "health" | "reputation" | "wealth" | "mana" | "control" | "affinity" | "houseRep"; v: number }
  | { t: "trait"; id: TraitId }
  | { t: "flag"; id: string; v?: number }
  | { t: "item"; id: string }
  | { t: "job"; id: string }
  | { t: "title"; name: string }
  | { t: "achievement"; id: string }
  | { t: "education"; name: string }
  | { t: "history"; title: string; text: string; kind?: HistoryEntry["kind"]; importance?: 1 | 2 | 3 }
  | { t: "bond"; personId?: string; role?: RelationRole; v: Partial<RelationStats> }
  | { t: "spawn"; role: RelationRole; note?: string; bond?: Partial<RelationStats>; race?: RaceId; ageDelta?: number }
  | { t: "marry" }
  | { t: "child" }
  | { t: "learnSpell"; count?: number }
  | { t: "world"; stat: "stability" | "wealth" | "military" | "tension"; kingdomId?: string; v: number };

export type EventCategory =
  | "Birth" | "Childhood" | "Education" | "Friendship" | "Family" | "Romance"
  | "Career" | "Magic" | "Adventure" | "Politics" | "Faith" | "Wealth"
  | "History" | "Old Age" | "Legacy" | "Discovery";

export interface EventOutcome {
  text: string;
  effects: Effect[];
}

export interface EventChoice {
  id: string;
  label: string;
  hint: string;
  test?: { attribute: AttributeKey; difficulty: number };
  requires?: {
    canUseMagic?: boolean;
    minWealth?: number;
    married?: boolean;
    minReputation?: number;
    minAge?: number;
    trait?: TraitId;
    hasEducation?: string;
  };
  success: EventOutcome;
  failure?: EventOutcome;
}

export interface EventTemplate {
  id: string;
  title: string;
  subtitle: string;
  category: EventCategory;
  icon: string;
  description: string;
  major: boolean;
  weight: number;
  once?: boolean;
  cooldown?: number;
  minAge?: number;
  maxAge?: number;
  stages?: LifeStage[];
  races?: RaceId[];
  requireMagic?: boolean;
  trait?: TraitId;
  condition?: (ctx: EventContext, state: GameState) => boolean;
  choices: EventChoice[];
}

export interface EventContext {
  state: GameState;
  p: Person;
  kingdom: Kingdom;
  city: City;
  spouse?: Person;
  stage: LifeStage;
}

export interface Ending {
  title: string;
  flavor: string;
  epitaph: string;
  cause: string;
  age: number;
}

export interface GameSettings {
  sound: boolean;
  volume: number;
  ambience: boolean;
  reducedMotion: boolean;
  eventFrequency: "Sparse" | "Balanced" | "Rich";
}

export interface GameState {
  version: number;
  seed: number;
  rngCursor: number;
  createdAt: number;
  updatedAt: number;
  saveName: string;
  world: WorldState;
  playerId: string;
  people: Record<string, Person>;
  family: FamilyState;
  history: HistoryEntry[];
  achievements: { id: string; year: number }[];
  flags: Record<string, number>;
  eventCooldowns: Record<string, number>;
  activeEvent: { templateId: string; firedYear: number } | null;
  generation: number;
  status: "playing" | "ended";
  ending?: Ending;
  lastOutcome?: { text: string; year: number };
  totals: {
    decisions: number; expeditions: number; promotions: number;
    spellsLearned: number; yearsLived: number; wealthEarned: number;
  };
  actionLocks: { social?: number; practice?: number; expedition?: number; petition?: number };
  settings: GameSettings;
}

export interface SaveMeta {
  id: string;
  saveName: string;
  characterName: string;
  race: string;
  age: number;
  worldYear: number;
  generation: number;
  updatedAt: number;
  version: number;
}

export type Route =
  | "overview" | "character" | "family" | "relationships" | "career" | "magic"
  | "inventory" | "map" | "kingdoms" | "history" | "achievements" | "settings";
