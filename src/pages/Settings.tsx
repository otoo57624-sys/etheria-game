import { useRef, useState } from "react";
import { useGame } from "../game/GameProvider";
import { playSfx } from "../game/audio";
import { displayMoney } from "../game/format";
import { IconForName, PageHeader, Pill } from "../components/ui";

export default function Settings() {
  const {
    game, saves, currentSlot, saveNow, removeSave, renameSavedChronicle, loadGame,
    exportCurrent, importFromText, updateSettings, beginCreation, backToStart, notify,
  } = useGame();
  const [copyName, setCopyName] = useState("");
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [busy, setBusy] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  if (!game) return null;
  const player = game.people[game.playerId];

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      await importFromText(text);
    } finally {
      setBusy(false);
      if (importRef.current) importRef.current.value = "";
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="The Archive & The Rules"
        title="Settings, saves, and the shape of the world"
        description="Your chronicle is kept in this browser's own archive. It is your world; keep a portable copy if it matters to you."
        actions={<><Pill tone="gold"><IconForName name="Save" size={11} /> Autosave on</Pill><Pill>Archive v{game.version}</Pill></>}
      />

      <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr] page-enter">
        <div className="space-y-4">
          <div className="panel p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div><div className="eyebrow mb-1">The chronicle</div><h3 className="heading-md">{game.saveName}</h3><p className="mt-0.5 text-[10px] text-[var(--ink-faint)]">{player.given} {player.family} · {game.world.year} · Generation {game.generation} · {saves.length} saved {saves.length === 1 ? "chronicle" : "chronicles"} in the archive</p></div>
              <button className="btn btn-gold" onClick={() => void saveNow()}><IconForName name="Save" size={14} /> Save now</button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-white/35 px-3 py-2"><IconForName name="Coins" size={13} className="text-[var(--gold-deep)]" /><div><div className="label !text-[8px]">Purse</div><div className="font-serif text-[13px] font-semibold">{displayMoney(player.wealth)}</div></div></div>
              <div className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-white/35 px-3 py-2"><IconForName name="Home" size={13} className="text-[var(--gold-deep)]" /><div><div className="label !text-[8px]">House fortune</div><div className="font-serif text-[13px] font-semibold">{displayMoney(game.family.wealth)}</div></div></div>
            </div>
            <div className="mt-4 rounded-lg border border-[var(--line)] bg-[#f6f0e4] p-3">
              <div className="label mb-1.5">Save a separate chronicle slot</div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input className="input" placeholder="Name this saved chapter (optional)" value={copyName} maxLength={80} onChange={(event) => setCopyName(event.target.value)} />
                <button className="btn btn-forest whitespace-nowrap" onClick={() => { void saveNow(copyName || `${game.saveName} · Year ${game.world.year}`); setCopyName(""); }}><IconForName name="Plus" size={13} /> Save as copy</button>
              </div>
              <p className="mt-1.5 text-[9px] text-[var(--ink-faint)]">A copy creates a new slot. Your current chronicle keeps autosaving to its existing slot.</p>
            </div>
          </div>

          <div className="panel p-5">
            <div className="mb-3 flex items-center justify-between"><div><div className="eyebrow mb-1">Multiple lives</div><h3 className="heading-md">The save archive</h3></div><span className="text-[9.5px] text-[var(--ink-faint)]">Newest first</span></div>
            {saves.length === 0 && <p className="rounded-md border border-dashed border-[var(--line-dark)] p-4 text-center font-serif text-[14px] italic text-[var(--ink-faint)]">No saved chronicles yet. Autosave will create one as you play.</p>}
            <div className="space-y-2">
              {saves.map((save) => (
                <div key={save.id} className={`rounded-lg border p-3 ${save.id === currentSlot ? "border-[var(--gold)]/50 bg-[rgba(191,160,98,0.06)]" : "border-[var(--line)] bg-white/35"}`}>
                  {renameId === save.id ? (
                    <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); void renameSavedChronicle(save.id, renameValue); setRenameId(null); }}>
                      <input className="input !py-1.5 !text-[11px]" value={renameValue} onChange={(event) => setRenameValue(event.target.value)} autoFocus maxLength={80} />
                      <button className="btn btn-forest btn-sm" type="submit">Rename</button>
                      <button className="btn btn-ghost btn-sm" type="button" onClick={() => setRenameId(null)}>Cancel</button>
                    </form>
                  ) : (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5"><span className="truncate font-serif text-[15px] font-semibold">{save.saveName}</span>{save.id === currentSlot && <Pill tone="gold">Open now</Pill>}</div>
                        <p className="mt-0.5 text-[9px] text-[var(--ink-faint)]">{save.characterName} · {save.race} · age {save.age} · Year {save.worldYear} · Gen {save.generation} · {new Date(save.updatedAt).toLocaleString()}</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {save.id !== currentSlot && <button className="btn btn-forest btn-sm" onClick={() => void loadGame(save.id)}>Load</button>}
                        <button className="btn btn-ghost btn-sm" onClick={() => { setRenameId(save.id); setRenameValue(save.saveName); }}><IconForName name="Pencil" size={11} /> Rename</button>
                        {save.id !== currentSlot && <button className="btn btn-danger btn-sm" onClick={() => { if (window.confirm("Delete this chronicle permanently from the archive?")) void removeSave(save.id); }}><IconForName name="Trash2" size={11} /></button>}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="panel p-5">
            <div className="eyebrow mb-1">Portable copies</div><h3 className="heading-md mb-2">Export &amp; import</h3>
            <p className="text-[11px] leading-relaxed text-[var(--ink-soft)]">A portable chronicle is a readable JSON file containing the world, every person, and every decision. Imports are validated and migrated to the current archive version. This is the surest way to keep a story safe.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn btn-forest" onClick={exportCurrent}><IconForName name="Download" size={14} /> Export this chronicle</button>
              <button className="btn btn-ghost" onClick={() => importRef.current?.click()} disabled={busy}><IconForName name="Upload" size={14} /> {busy ? "Reading…" : "Import a chronicle"}</button>
              <input ref={importRef} type="file" accept=".json,application/json" className="hidden" onChange={(event) => void handleImport(event.target.files?.[0])} />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="panel p-5">
            <div className="eyebrow mb-1">Sound &amp; atmosphere</div><h3 className="heading-md mb-3">The hall around you</h3>
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span><span className="block text-[12px] font-medium">Interface &amp; event sounds</span><span className="block text-[9.5px] text-[var(--ink-faint)]">Soft tones for choices, saves, and advances.</span></span>
                <input type="checkbox" className="sr-only peer" checked={game.settings.sound} onChange={(event) => updateSettings({ sound: event.target.checked, ambience: event.target.checked ? game.settings.ambience : false })} />
                <span className="relative h-5 w-9 rounded-full bg-[var(--line-dark)] transition peer-checked:bg-[var(--forest)]"><span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition peer-checked:translate-x-4" /></span>
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span><span className="block text-[12px] font-medium">Atmospheric ambience</span><span className="block text-[9.5px] text-[var(--ink-faint)]">A low, slow chord. Never begins without your consent.</span></span>
                <input type="checkbox" className="sr-only peer" checked={game.settings.ambience} onChange={(event) => updateSettings({ sound: true, ambience: event.target.checked })} />
                <span className="relative h-5 w-9 rounded-full bg-[var(--line-dark)] transition peer-checked:bg-[var(--forest)]"><span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition peer-checked:translate-x-4" /></span>
              </label>
              <div>
                <div className="mb-1 flex justify-between"><span className="text-[11px] font-medium">Volume</span><span className="text-[10px] text-[var(--ink-faint)]">{Math.round(game.settings.volume * 100)}%</span></div>
                <input type="range" min={0} max={1} step={0.05} value={game.settings.volume} onChange={(event) => updateSettings({ volume: Number(event.target.value) })} className="w-full accent-[#9a7b3e]" aria-label="Audio volume" />
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => { updateSettings({ sound: true, volume: Math.max(0.2, game.settings.volume) }); playSfx("achievement", Math.max(0.2, game.settings.volume)); notify("A chime, if the hall permits it."); }}><IconForName name="Volume2" size={12} /> Test a chime</button>
            </div>
          </div>

          <div className="panel p-5">
            <div className="eyebrow mb-1">The pacing of fate</div><h3 className="heading-md mb-3">Simulation preferences</h3>
            <label className="block text-[10px] font-medium text-[var(--ink-soft)]">Event frequency
              <select className="select mt-1" value={game.settings.eventFrequency} onChange={(event) => updateSettings({ eventFrequency: event.target.value as "Sparse" | "Balanced" | "Rich" })}>
                <option value="Sparse">Sparse — longer quiet years</option>
                <option value="Balanced">Balanced — the intended chronicle</option>
                <option value="Rich">Rich — a life of constant incident</option>
              </select>
            </label>
            <p className="mt-1.5 text-[9px] leading-relaxed text-[var(--ink-faint)]">Changes the chance that a year offers a decision. It does not affect the world's own history, income, or the passage of time.</p>
            <label className="mt-3 flex cursor-pointer items-center justify-between gap-3">
              <span><span className="block text-[12px] font-medium">Reduced motion</span><span className="block text-[9.5px] text-[var(--ink-faint)]">Remove page and modal animations.</span></span>
              <input type="checkbox" className="sr-only peer" checked={game.settings.reducedMotion} onChange={(event) => updateSettings({ reducedMotion: event.target.checked })} />
              <span className="relative h-5 w-9 rounded-full bg-[var(--line-dark)] transition peer-checked:bg-[var(--forest)]"><span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition peer-checked:translate-x-4" /></span>
            </label>
            <div className="mt-3 rounded-lg border border-[var(--line)] bg-[#f6f0e4] p-2.5 text-[9.5px] leading-relaxed text-[var(--ink-soft)]"><IconForName name="Info" size={10} className="mr-1 inline text-[var(--gold-deep)]" /> The game autosaves after every meaningful change, with a short delay. You can close the tab and return through the title screen.</div>
          </div>

          <div className="panel p-5">
            <div className="eyebrow mb-1">The world beneath</div><h3 className="heading-md mb-2">Chronicle details</h3>
            <div className="space-y-1.5 text-[10.5px]">
              {[
                ["World", `${game.world.name} · Year ${game.world.year}`], ["Era", game.world.era],
                ["Fate seed", String(game.seed)], ["Generation", String(game.generation)],
                ["People in record", String(Object.keys(game.people).length)],
                ["Historical entries", String(game.history.length)],
                ["Save format", `Etheria v${game.version}`], ["Archive", "IndexedDB (local fallback)"],
              ].map(([label, value]) => <div key={label} className="flex justify-between gap-3 border-b border-[var(--line)] py-1 last:border-0"><span className="text-[var(--ink-faint)]">{label}</span><span className="truncate text-right font-medium">{value}</span></div>)}
            </div>
          </div>

          <div className="panel p-5">
            <div className="eyebrow mb-1">How a life unfolds</div><h3 className="heading-md mb-2">The shape of play</h3>
            <ol className="space-y-1.5 text-[10.5px] leading-relaxed text-[var(--ink-soft)]">
              {["Advance time in 1, 2, 5, or 10 year passages.", "When an important choice arrives, time pauses until you decide.", "Work, study, practise magic, visit bonds, and mount expeditions between passages.", "The world advances its own history and rulers whether or not you act.", "At the end of a life, continue through an heir or begin anew in the same world."].map((step, index) => <li key={step} className="flex gap-2"><span className="font-serif text-[13px] font-semibold text-[var(--gold-deep)]">{index + 1}.</span>{step}</li>)}
            </ol>
          </div>

          <div className="panel p-5">
            <div className="eyebrow mb-1">Begin again</div><h3 className="heading-md mb-2">New lives &amp; the title screen</h3>
            <p className="mb-3 text-[10.5px] leading-relaxed text-[var(--ink-soft)]">Begin a new character in a newly generated Etheria, or return to the title screen to continue a different chronicle. Your current autosave remains in the archive.</p>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-forest" onClick={beginCreation}><IconForName name="Feather" size={13} /> Begin a new chronicle</button>
              <button className="btn btn-ghost" onClick={backToStart}><IconForName name="ArrowLeft" size={13} /> Title screen</button>
            </div>
          </div>

          <p className="px-1 text-center font-serif text-[11px] italic text-[var(--ink-faint)]">Etheria: The Living Fantasy World · a complete browser life simulation. Every world is generated from a seed; every choice is kept.</p>
        </div>
      </div>
    </div>
  );
}
