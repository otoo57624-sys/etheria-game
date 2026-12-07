import { useRef } from "react";
import { useGame } from "../game/GameProvider";
import { IconForName, Pill } from "../components/ui";

export default function StartScreen() {
  const { saves, beginCreation, continueLatest, loadGame, importFromText, notify } = useGame();
  const importRef = useRef<HTMLInputElement>(null);

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      await importFromText(text);
    } catch {
      notify("That file could not be read.", "error");
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0d1a17] text-[#f1ead9]">
      <img src="/images/etheria-dusk.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-[0.78]" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#091411]/95 via-[#0f1f1a]/80 to-[#0f1d19]/35" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#08110f] via-transparent to-[#08120f]/55" />
      <div className="stars absolute inset-0 opacity-60" />

      <div className="relative mx-auto flex min-h-screen max-w-[1320px] flex-col px-5 sm:px-8">
        <header className="flex items-center justify-between border-b border-white/10 py-5">
          <div className="flex items-center gap-3">
            <span className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#d8c18e]/45 bg-[#d8c18e]/10">
              <span className="absolute h-[24px] w-[24px] rotate-45 border border-[#d8c18e]/20" />
              <span className="font-serif text-[21px] text-[#ead7a6]">E</span>
            </span>
            <div>
              <div className="font-display text-[19px] font-semibold tracking-[0.25em] text-[#f3ead8]">ETHERIA</div>
              <div className="font-serif text-[10.5px] italic tracking-[0.08em] text-[#a9b4a9]">The Living Fantasy World</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Pill tone="dark" className="hidden sm:inline-flex"><IconForName name="Sparkles" size={10} /> A life simulation</Pill>
            <button className="btn btn-dark-ghost btn-sm" onClick={() => importRef.current?.click()}><IconForName name="Upload" size={12} /> Import</button>
            <input ref={importRef} type="file" accept=".json,application/json" className="hidden" onChange={(event) => void handleImport(event.target.files?.[0])} />
          </div>
        </header>

        <main className="flex flex-1 flex-col justify-center gap-8 py-10 lg:grid lg:grid-cols-[1.25fr_0.75fr] lg:items-center lg:gap-14">
          <div className="max-w-[640px]">
            <div className="mb-5 flex items-center gap-3">
              <span className="h-px w-10 bg-[#c9b17d]/60" />
              <span className="font-display text-[9px] uppercase tracking-[0.32em] text-[#d3bd8c]">Every life is a story</span>
            </div>
            <h1 className="font-display text-[clamp(52px,9vw,92px)] font-normal leading-[0.88] tracking-[0.08em] text-[#f5eddc]" style={{ textShadow: "0 4px 40px rgba(0,0,0,0.35)" }}>ETHERIA</h1>
            <div className="mt-3 flex items-center gap-3">
              <span className="h-px w-16 bg-[#c9b17d]/60" />
              <p className="font-serif text-[13px] uppercase tracking-[0.28em] text-[#d4c7a8]">A living fantasy world</p>
            </div>
            <p className="mt-7 max-w-lg font-serif text-[clamp(20px,2.4vw,26px)] font-normal italic leading-[1.35] text-[#e1dac6]">
              “Begin as a newborn. Live through love, craft, magic, and the turning of crowns. Leave a name the world keeps.”
            </p>
            <p className="mt-4 max-w-lg text-[12px] leading-relaxed text-[#a9b5a9]">An original fantasy life simulation. Twelve ancestries, thirteen seats of power, and a world that continues its own history whether or not you are watching.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button className="btn btn-gold btn-lg !px-6 !py-3" onClick={beginCreation}>
                <IconForName name="Feather" size={16} /> Begin a new life
              </button>
              {saves.length > 0 && <button className="btn btn-dark-ghost btn-lg !px-5 !py-3" onClick={() => void continueLatest()}><IconForName name="Play" size={14} /> Continue latest chronicle</button>}
            </div>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[9px] uppercase tracking-[0.14em] text-[#8fa193]">
              <span className="flex items-center gap-1.5"><IconForName name="Dna" size={11} /> 12 ancestries</span>
              <span className="flex items-center gap-1.5"><IconForName name="Crown" size={11} /> 13 crowns &amp; states</span>
              <span className="flex items-center gap-1.5"><IconForName name="Sparkles" size={11} /> 15 schools of magic</span>
              <span className="flex items-center gap-1.5"><IconForName name="Hourglass" size={11} /> A world that remembers</span>
            </div>
          </div>

          <div className="w-full max-w-[400px] justify-self-end">
            <div className="overflow-hidden rounded-2xl border border-[#d4be8e]/25 bg-[#0f211c]/75 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
                <div>
                  <div className="font-display text-[8.5px] uppercase tracking-[0.2em] text-[#cdb88b]">The archive</div>
                  <h2 className="mt-0.5 font-serif text-[18px] text-[#f1e8d6]">Saved chronicles</h2>
                </div>
                <IconForName name="ScrollText" size={17} className="text-[#cbb480]" />
              </div>
              <div className="space-y-1.5 p-3">
                {saves.slice(0, 3).map((save) => (
                  <button key={save.id} onClick={() => void loadGame(save.id)} className="group flex w-full items-center gap-3 rounded-lg border border-transparent px-2.5 py-2.5 text-left transition hover:border-[#d3bc8a]/30 hover:bg-white/5">
                    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-[#cdb785]/30 bg-[#cdb785]/10 font-serif text-[13px] text-[#ddc998]">{save.characterName.charAt(0)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-serif text-[14px] font-semibold text-[#efe6d3]">{save.characterName}</span>
                      <span className="block text-[9px] text-[#92a295]">{save.race} · age {save.age} · Year {save.worldYear} · Gen {save.generation}</span>
                    </span>
                    <IconForName name="ChevronRight" size={13} className="text-[#809489] group-hover:text-[#ddc998]" />
                  </button>
                ))}
                {saves.length === 0 && (
                  <div className="px-2.5 py-5 text-center">
                    <IconForName name="Feather" size={21} className="mx-auto mb-2 text-[#bda876]" />
                    <p className="font-serif text-[15px] italic text-[#d8cfbb]">The archive is waiting for its first name.</p>
                    <p className="mt-1 text-[9.5px] leading-relaxed text-[#92a295]">Every chronicle is stored in this browser and autosaved as you play.</p>
                  </div>
                )}
                {saves.length > 3 && <p className="px-2 pb-1 text-center text-[9px] text-[#92a295]">+{saves.length - 3} more in the archive</p>}
              </div>
              <div className="border-t border-white/10 px-4 py-3">
                <button className="flex w-full items-center justify-between text-[10px] text-[#c9b481] transition hover:text-[#e5d4aa]" onClick={beginCreation}>
                  <span>Begin the first page of a new chronicle</span><IconForName name="ArrowRight" size={12} />
                </button>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3.5 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-[#d3bd8d]"><IconForName name="MoonStar" size={12} /><span className="font-display text-[8px] uppercase tracking-[0.18em]">The world is already in motion</span></div>
              <p className="mt-1.5 font-serif text-[13px] italic leading-snug text-[#c1c9b9]">A ruler can fall while you are a child. A war can begin in a year you sleep through. History will happen to you, and you will happen to history.</p>
            </div>
          </div>
        </main>

        <footer className="grid gap-3 border-t border-white/10 py-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: "Dna", title: "Choose an ancestry", text: "Human, elf, dragonkin, ancient blood — each life begins differently." },
            { icon: "Hourglass", title: "Live an entire life", text: "From first words to final pages, with decisions that matter." },
            { icon: "Castle", title: "A world that moves", text: "Kingdoms shift and dynasties fall in a permanent history." },
            { icon: "GitBranch", title: "Leave a legacy", text: "Continue through an heir. The world does not reset." },
          ].map((feature) => (
            <div key={feature.title} className="flex items-start gap-2.5">
              <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border border-[#cdb785]/25 text-[#cfb985]"><IconForName name={feature.icon} size={12} /></span>
              <div><p className="font-serif text-[13px] font-semibold text-[#e7ddca]">{feature.title}</p><p className="mt-0.5 text-[9px] leading-relaxed text-[#8fa093]">{feature.text}</p></div>
            </div>
          ))}
        </footer>
      </div>
    </div>
  );
}
