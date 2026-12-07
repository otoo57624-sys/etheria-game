import type { GameState, SaveMeta } from "./types";
import { SAVE_VERSION } from "./types";
import { raceName } from "./format";

const DB_NAME = "etheria_chronicles";
const DB_VERSION = 1;
const STORE = "saves";
const FALLBACK_KEY = "etheria_save_fallback_v3";

export interface StoredSave { id: string; meta: SaveMeta; state: GameState }

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is unavailable in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open the save archive."));
  });
}

function readFallback(): StoredSave[] {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    return raw ? (JSON.parse(raw) as StoredSave[]) : [];
  } catch {
    return [];
  }
}

function writeFallback(rows: StoredSave[]) {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(rows));
  } catch {
    /* storage may be full or blocked */
  }
}

async function withStore<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const store = tx.objectStore(STORE);
    const req = operation(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("The save archive could not be read."));
    tx.oncomplete = () => db.close();
  });
}

export function makeMeta(state: GameState): SaveMeta {
  const p = state.people[state.playerId];
  return {
    id: state.saveName,
    saveName: state.saveName,
    characterName: p ? `${p.given} ${p.family}` : "Unknown",
    race: p ? raceName(p.race) : "Unknown",
    age: p ? Math.max(0, state.world.year - p.birthYear) : 0,
    worldYear: state.world.year,
    generation: state.generation,
    updatedAt: state.updatedAt,
    version: state.version,
  };
}

export async function listSaves(): Promise<SaveMeta[]> {
  try {
    const rows = await withStore<StoredSave[]>("readonly", (store) => store.getAll() as IDBRequest<StoredSave[]>);
    return rows.map((r) => r.meta).sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return readFallback().map((r) => r.meta).sort((a, b) => b.updatedAt - a.updatedAt);
  }
}

export async function putSave(id: string, state: GameState): Promise<StoredSave> {
  state.updatedAt = Date.now();
  const row: StoredSave = { id, meta: { ...makeMeta(state), id }, state };
  try {
    await withStore("readwrite", (store) => store.put(row));
  } catch {
    const rows = readFallback().filter((r) => r.id !== id);
    rows.push(row);
    writeFallback(rows);
  }
  return row;
}

export function validateAndMigrate(raw: unknown): GameState {
  if (!raw || typeof raw !== "object") throw new Error("The chronicle file is empty or unreadable.");
  const candidate = raw as Record<string, unknown>;
  const source = (candidate.state && typeof candidate.state === "object" ? candidate.state : candidate) as Partial<GameState>;
  if (!source.people || !source.playerId || !source.world) throw new Error("The chronicle is missing its people, world, or player record.");
  if (!source.people[source.playerId]) throw new Error("The player named in this chronicle does not exist in its records.");
  if (!source.world.kingdoms || !Array.isArray(source.world.kingdoms) || source.world.kingdoms.length === 0) {
    throw new Error("This chronicle's world map is damaged.");
  }
  const version = Number(source.version ?? 1);
  const state = structuredClone(source) as GameState;
  // Migration path for earlier chronicles.
  state.version = SAVE_VERSION;
  if (!state.settings) state.settings = { sound: false, volume: 0.35, ambience: false, reducedMotion: false, eventFrequency: "Balanced" };
  if (!state.totals) state.totals = { decisions: 0, expeditions: 0, promotions: 0, spellsLearned: 0, yearsLived: 0, wealthEarned: 0 };
  if (!state.actionLocks) state.actionLocks = {};
  if (!state.flags) state.flags = {};
  if (!state.eventCooldowns) state.eventCooldowns = {};
  if (!state.achievements) state.achievements = [];
  if (!state.history) state.history = [];
  if (!state.family) {
    const p = state.people[state.playerId];
    state.family = {
      name: p.family, motto: "Every life is a story.", crest: "✦", colors: ["#b9964e", "#243c36"],
      ancestry: raceName(p.race), reputation: 20, wealth: 0, seatKingdomId: p.kingdomId,
      founded: p.birthYear, records: [{ generation: 1, name: `${p.given} ${p.family}`, born: p.birthYear, note: "Chronicle recovered." }],
      legacyPoints: 0,
    };
  }
  if (typeof state.family.wealth !== "number") state.family.wealth = 0;
  if (!state.saveName) state.saveName = `The Chronicle of ${state.people[state.playerId].given}`;
  if (!state.status) state.status = state.people[state.playerId].alive ? "playing" : "ended";
  state.generation = state.generation || 1;
  const p = state.people[state.playerId];
  if (!p.relations) p.relations = {};
  if (!p.inventory) p.inventory = [];
  if (!p.magic) p.magic = { canUse: false, school: null, affinity: 0, mana: 0, maxMana: 0, control: 0, knownSpells: [], rareTalent: null, artifacts: [] };
  if (!Array.isArray(p.titles)) p.titles = [];
  if (version < SAVE_VERSION) {
    state.history.unshift({
      id: `migration_${Date.now()}`,
      year: state.world.year,
      title: "The chronicle was rebound",
      text: `This record was carried forward from an earlier archive (version ${version}) to version ${SAVE_VERSION}. Nothing was lost.`,
      kind: "history",
      importance: 1,
      personId: state.playerId,
    });
  }
  return state;
}

export async function getSave(id: string): Promise<GameState | null> {
  let row: StoredSave | undefined;
  try {
    row = await withStore<StoredSave | undefined>("readonly", (store) => store.get(id) as IDBRequest<StoredSave | undefined>);
  } catch {
    row = readFallback().find((r) => r.id === id);
  }
  if (!row) return null;
  return validateAndMigrate(row.state);
}

export async function deleteSave(id: string): Promise<void> {
  try {
    await withStore("readwrite", (store) => store.delete(id));
  } catch {
    writeFallback(readFallback().filter((r) => r.id !== id));
  }
}

export async function renameSave(id: string, saveName: string): Promise<GameState | null> {
  const state = await getSave(id);
  if (!state) return null;
  state.saveName = saveName.trim().slice(0, 80) || state.saveName;
  await putSave(id, state);
  return state;
}

export function exportSave(state: GameState) {
  const payload = JSON.stringify({ exportedAt: new Date().toISOString(), kind: "etheria-chronicle", state }, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeName = `${state.people[state.playerId]?.given ?? "chronicle"}-${state.world.year}`.replace(/[^a-z0-9-_]/gi, "");
  link.href = url;
  link.download = `etheria-${safeName}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function importSave(text: string): GameState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("That file is not valid JSON.");
  }
  return validateAndMigrate(parsed);
}
