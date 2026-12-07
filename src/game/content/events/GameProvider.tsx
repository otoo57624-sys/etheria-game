import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ActionResult } from "./simulation";
import type { GameSettings, GameState, Route, SaveMeta } from "./types";
import {
  advanceYears, checkAchievements, cloneState, continueAs, newLifeInSameWorld, resolveEvent,
} from "./simulation";
import {
  deleteSave, exportSave, getSave, importSave, listSaves, putSave, renameSave,
} from "./saveEngine";
import { playSfx, setAudioVolume, startAmbience, stopAmbience } from "./audio";
import { ACHIEVEMENTS } from "./content/achievements";

type Screen = "boot" | "start" | "creation" | "game";
export interface Toast { id: number; message: string; tone: "info" | "error" | "achievement" }

interface GameContextValue {
  screen: Screen;
  game: GameState | null;
  route: Route;
  saves: SaveMeta[];
  eventOpen: boolean;
  toasts: Toast[];
  currentSlot: string | null;
  setEventOpen: (open: boolean) => void;
  go: (route: Route) => void;
  beginCreation: () => void;
  backToStart: () => void;
  continueLatest: () => Promise<void>;
  startGame: (state: GameState) => Promise<void>;
  loadGame: (id: string) => Promise<void>;
  advance: (years: number) => void;
  choose: (choiceId: string) => void;
  commit: (result: ActionResult | GameState, message?: string) => void;
  saveNow: (name?: string) => Promise<void>;
  removeSave: (id: string) => Promise<void>;
  renameSavedChronicle: (id: string, name: string) => Promise<void>;
  exportCurrent: () => void;
  importFromText: (text: string) => Promise<void>;
  updateSettings: (patch: Partial<GameSettings>) => void;
  finishLegacy: (successorId: string) => void;
  beginNewLife: () => void;
  notify: (message: string, tone?: Toast["tone"]) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

let toastCounter = 0;

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [screen, setScreen] = useState<Screen>("boot");
  const [game, setGame] = useState<GameState | null>(null);
  const [route, setRoute] = useState<Route>("overview");
  const [saves, setSaves] = useState<SaveMeta[]>([]);
  const [eventOpen, setEventOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [currentSlot, setCurrentSlot] = useState<string | null>(null);
  const gameRef = useRef<GameState | null>(null);
  gameRef.current = game;

  const notify = useCallback((message: string, tone: Toast["tone"] = "info") => {
    const id = ++toastCounter;
    setToasts((current) => [...current.slice(-1), { id, message, tone }]);
    window.setTimeout(() => setToasts((current) => current.filter((t) => t.id !== id)), 4200);
  }, []);

  const refreshSaves = useCallback(async () => {
    try {
      setSaves(await listSaves());
    } catch {
      /* archive unavailable; local fallback handles writes */
    }
  }, []);

  useEffect(() => {
    void refreshSaves().finally(() => setScreen("start"));
  }, [refreshSaves]);

  /* Audio follows explicit settings; it never starts on page load. */
  useEffect(() => {
    if (!game) {
      stopAmbience();
      return;
    }
    setAudioVolume(game.settings.volume);
    if (game.settings.ambience && game.settings.sound) startAmbience(game.settings.volume);
    else stopAmbience();
  }, [game?.settings.ambience, game?.settings.sound, game?.settings.volume]);

  const playIfEnabled = useCallback((kind: "click" | "advance" | "choice" | "achievement" | "save") => {
    const g = gameRef.current;
    if (g?.settings.sound) playSfx(kind, g.settings.volume);
  }, []);

  /* Debounced autosave. */
  useEffect(() => {
    if (!game || screen !== "game" || !currentSlot) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        await putSave(currentSlot, game);
        if (!cancelled) await refreshSaves();
      } catch {
        if (!cancelled) notify("The archive could not be written. Export a copy from Settings.", "error");
      }
    }, 850);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [game, screen, currentSlot, refreshSaves, notify]);

  const reportAchievements = useCallback((before: GameState | null, after: GameState) => {
    if (!before) return;
    const existing = new Set(before.achievements.map((a) => a.id));
    const gained = after.achievements.filter((a) => !existing.has(a.id));
    for (const achievement of gained) {
      const definition = ACHIEVEMENTS.find((entry) => entry.id === achievement.id);
      notify(`Achievement earned: ${definition?.name ?? achievement.id.replace(/_/g, " ")}`, "achievement");
    }
  }, [notify]);

  const startGame = useCallback(async (state: GameState) => {
    const prepared = cloneState(state);
    checkAchievements(prepared);
    const id = `slot_${Date.now().toString(36)}_${Math.floor(Math.random() * 9999)}`;
    try {
      await putSave(id, prepared);
    } catch {
      notify("The chronicle could not be archived yet — it is still open in this tab.", "error");
    }
    setCurrentSlot(id);
    setGame(prepared);
    setScreen("game");
    setRoute("overview");
    setEventOpen(false);
    await refreshSaves();
    playIfEnabled("choice");
  }, [notify, playIfEnabled, refreshSaves]);

  const loadGame = useCallback(async (id: string) => {
    try {
      const loaded = await getSave(id);
      if (!loaded) {
        notify("That chronicle could not be recovered.", "error");
        return;
      }
      setGame(loaded);
      setCurrentSlot(id);
      setScreen("game");
      setRoute("overview");
      setEventOpen(false);
      notify(`The chronicle of ${loaded.people[loaded.playerId]?.given ?? "your line"} is open again.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "The save is damaged.", "error");
    }
  }, [notify]);

  const continueLatest = useCallback(async () => {
    const latest = saves[0];
    if (latest) await loadGame(latest.id);
    else setScreen("creation");
  }, [saves, loadGame]);

  const commit = useCallback((result: ActionResult | GameState, message?: string) => {
    const before = gameRef.current;
    if ("state" in result && result.state) {
      if (result.error) {
        notify(result.error, "error");
        return;
      }
      setGame(result.state);
      if (result.message || message) notify(result.message ?? message ?? "");
      reportAchievements(before, result.state);
    } else {
      const next = result as GameState;
      setGame(next);
      if (message) notify(message);
      reportAchievements(before, next);
    }
  }, [notify, reportAchievements]);

  const advance = useCallback((years: number) => {
    const current = gameRef.current;
    if (!current) return;
    if (current.activeEvent) {
      setEventOpen(true);
      notify("The years wait. A decision is required before time can pass.", "info");
      return;
    }
    if (current.status === "ended") return;
    playIfEnabled("advance");
    const result = advanceYears(current, years);
    setGame(result.state);
    setRoute("overview");
    if (result.event) {
      setEventOpen(true);
    } else if (result.state.status === "ended") {
      notify(`The chronicle closes. ${result.state.ending?.title ?? "A life ended."}`, "info");
    } else if (result.yearsPassed > 0) {
      notify(`${result.yearsPassed === 1 ? "One year" : `${result.yearsPassed} years`} pass in Etheria.`, "info");
    }
    if (result.deaths.length > 0) {
      notify(`The household mourns: ${result.deaths.slice(0, 3).join(", ")}.`, "info");
    }
    reportAchievements(current, result.state);
  }, [notify, playIfEnabled, reportAchievements]);

  const choose = useCallback((choiceId: string) => {
    const current = gameRef.current;
    if (!current) return;
    const next = resolveEvent(current, choiceId);
    if (next === current) {
      notify("That choice is not available in your circumstances.", "error");
      return;
    }
    playIfEnabled("choice");
    setGame(next);
    setEventOpen(false);
    if (next.lastOutcome) notify(next.lastOutcome.text.length > 180 ? `${next.lastOutcome.text.slice(0, 177)}…` : next.lastOutcome.text);
    reportAchievements(current, next);
  }, [notify, playIfEnabled, reportAchievements]);

  const saveNow = useCallback(async (name?: string) => {
    const current = gameRef.current;
    if (!current) return;
    const next = cloneState(current);
    if (name) next.saveName = name.trim().slice(0, 80) || next.saveName;
    const id = name ? `slot_${Date.now().toString(36)}_${Math.floor(Math.random() * 9999)}` : currentSlot ?? `slot_${Date.now().toString(36)}`;
    try {
      await putSave(id, next);
      setCurrentSlot(id);
      setGame(next);
      await refreshSaves();
      playIfEnabled("save");
      notify(name ? "A new chronicle slot has been written." : "The chronicle is saved to the archive.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "The save failed.", "error");
    }
  }, [currentSlot, notify, playIfEnabled, refreshSaves]);

  const removeSave = useCallback(async (id: string) => {
    try {
      await deleteSave(id);
      await refreshSaves();
      if (id === currentSlot) {
        setGame(null);
        setCurrentSlot(null);
        setScreen("start");
      }
      notify("The chronicle was removed from the archive.");
    } catch {
      notify("That chronicle could not be removed.", "error");
    }
  }, [currentSlot, notify, refreshSaves]);

  const renameSavedChronicle = useCallback(async (id: string, name: string) => {
    try {
      await renameSave(id, name);
      await refreshSaves();
      setGame((current) => (current && id === currentSlot ? { ...current, saveName: name.trim() } : current));
      notify("The chronicle has been renamed.");
    } catch {
      notify("The rename could not be completed.", "error");
    }
  }, [currentSlot, notify, refreshSaves]);

  const exportCurrent = useCallback(() => {
    if (!gameRef.current) return;
    exportSave(gameRef.current);
    notify("A portable copy of this chronicle has been downloaded.");
  }, [notify]);

  const importFromText = useCallback(async (text: string) => {
    try {
      const imported = importSave(text);
      await startGame(imported);
      notify(`Imported the chronicle of ${imported.people[imported.playerId].given} ${imported.people[imported.playerId].family}.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "The chronicle could not be imported.", "error");
    }
  }, [notify, startGame]);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setGame((current) => {
      if (!current) return current;
      const nextSettings = { ...current.settings, ...patch };
      if (patch.sound === true) playSfx("click", nextSettings.volume);
      return { ...current, settings: nextSettings };
    });
  }, []);

  const finishLegacy = useCallback((successorId: string) => {
    const current = gameRef.current;
    if (!current) return;
    const next = continueAs(current, successorId);
    setGame(next);
    setRoute("overview");
    setEventOpen(false);
    playIfEnabled("achievement");
    notify(`The chronicle continues through ${next.people[next.playerId].given}.`);
  }, [notify, playIfEnabled]);

  const beginNewLife = useCallback(() => {
    const current = gameRef.current;
    if (!current) return;
    const next = newLifeInSameWorld(current);
    setGame(next);
    setRoute("overview");
    setEventOpen(false);
    playIfEnabled("choice");
    notify("A new life begins in the same world. Its history remembers what came before.");
  }, [notify, playIfEnabled]);

  const value = useMemo<GameContextValue>(() => ({
    screen, game, route, saves, eventOpen, toasts, currentSlot,
    setEventOpen, go: (nextRoute) => { setRoute(nextRoute); playIfEnabled("click"); },
    beginCreation: () => setScreen("creation"),
    backToStart: () => { setScreen("start"); void refreshSaves(); },
    continueLatest, startGame, loadGame, advance, choose, commit,
    saveNow, removeSave, renameSavedChronicle, exportCurrent, importFromText,
    updateSettings, finishLegacy, beginNewLife, notify,
  }), [
    screen, game, route, saves, eventOpen, toasts, currentSlot, continueLatest, startGame,
    loadGame, advance, choose, commit, saveNow, removeSave, renameSavedChronicle,
    exportCurrent, importFromText, updateSettings, finishLegacy, beginNewLife, notify, playIfEnabled, refreshSaves,
  ]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const context = useContext(GameContext);
  if (!context) throw new Error("useGame must be used within GameProvider");
  return context;
}
