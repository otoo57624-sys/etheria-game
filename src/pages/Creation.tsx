import { useState } from "react";
import { useGame } from "../game/GameProvider";
import { RACES, raceById } from "../game/content/races";
import { PLAYABLE_KINGDOMS } from "../game/worldEngine";
import { MAGIC_SCHOOLS } from "../game/content/magic";
import { TRAITS, type Gender, type MagicSchoolId, type RaceId, type SocialClass, type TraitId } from "../game/types";
import { newGame, SOCIAL_CLASSES, type Focus } from "../game/characterEngine";
import PixelPortrait from "../components/PixelPortrait";
import { IconForName, KingdomFlag, Pill } from "../components/ui";

const FOCUSES: { id: Focus; label: string; attribute: string; description: string; icon: string }[] = [
  { id: "mind", label: "Scholarship", attribute: "Intelligence", description: "Books, patterns, and the patience to understand.", icon: "BookOpen" },
  { id: "body", label: "Endurance", attribute: "Strength", description: "Work that shapes the hands and the will.", icon: "Shield" },
  { id: "presence", label: "Presence", attribute: "Charisma", description: "Rooms turn. People listen. Doors open.", icon: "Sparkles" },
  { id: "spirit", label: "Insight", attribute: "Wisdom", description: "The long view, and the courage to be quiet.", icon: "Moon" },
  { id: "fortune", label: "Fortune", attribute: "Luck", description: "The world's unexplained partiality.", icon: "Dice5" },
];

const CLASS_HINTS: Record<SocialClass, string> = {
  Destitute: "Little but a name. Every rise is your own.",
  Commoner: "A tenant's cottage, honest work, a full table on good weeks.",
  Artisan: "A trade in the family and a workshop with a good roof.",
  Merchant: "A ledger, a cart, and contacts in three ports.",
  Gentry: "Land, manners, and an old but minor name.",
  Noble: "A great house, expectations, and a family tree full of eyes.",
  Royal: "A cradle in a palace and a crown that is not yet yours.",
};

const STEP_LABELS = ["A people", "An origin", "A self"];

export default function Creation() {
  const { startGame, backToStart, notify } = useGame();
  const [step, setStep] = useState(0);
  const [race, setRace] = useState<RaceId>("human");
  const [gender, setGender] = useState<Gender>("Woman");
  const [kingdomId, setKingdomId] = useState("aeloria");
  const [socialClass, setSocialClass] = useState<SocialClass>("Commoner");
  const [focus, setFocus] = useState<Focus>("mind");
  const [affinity, setAffinity] = useState<MagicSchoolId | null>(null);
  const [traits, setTraits] = useState<TraitId[]>(["Curious", "Kind"]);
  const [given, setGiven] = useState("");
  const [family, setFamily] = useState("");
  const [seed, setSeed] = useState(() => Math.random().toString(36).slice(2, 11));
  const [busy, setBusy] = useState(false);
  const raceData = raceById(race);
  const kingdom = PLAYABLE_KINGDOMS.find((entry) => entry.id === kingdomId) ?? PLAYABLE_KINGDOMS[0];
  const city = kingdom.capital;

  const toggleTrait = (trait: TraitId) => {
    setTraits((current) => current.includes(trait) ? current.filter((entry) => entry !== trait) : current.length >= 2 ? current : [...current, trait]);
  };

  const randomize = () => {
    const pickedRace = RACES[Math.floor(Math.random() * RACES.length)];
    const pickedClass = weightedClass(pickedRace.classes);
    const pickedKingdom = PLAYABLE_KINGDOMS[Math.floor(Math.random() * PLAYABLE_KINGDOMS.length)];
    const pickedFocus = FOCUSES[Math.floor(Math.random() * FOCUSES.length)];
    setRace(pickedRace.id);
    setGender(["Woman", "Man", "Nonbinary"][Math.floor(Math.random() * 3)] as Gender);
    setSocialClass(pickedClass);
    setKingdomId(pickedKingdom.id);
    setFocus(pickedFocus.id);
    setAffinity(Math.random() > 0.45 ? MAGIC_SCHOOLS[Math.floor(Math.random() * MAGIC_SCHOOLS.length)].id : null);
    setTraits([TRAITS[Math.floor(Math.random() * TRAITS.length)], TRAITS[Math.floor(Math.random() * TRAITS.length)]].filter((v, i, a) => a.indexOf(v) === i));
    setGiven("");
    setFamily("");
    setSeed(Math.random().toString(36).slice(2, 11));
  };

  const begin = async () => {
    setBusy(true);
    try {
      const state = newGame({
        seedText: seed.trim() || Math.random().toString(36),
        race, gender, kingdomId, socialClass, affinity, traits, focus,
        given: given.trim() || undefined, family: family.trim() || undefined,
      });
      await startGame(state);
    } catch {
      notify("The world could not be generated. Try another fate seed.", "error");
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--parchment)] lg:grid lg:grid-cols-[0.82fr_1.18fr]">
      {/* Immersive left panel */}
      <aside className="relative hidden min-h-screen overflow-hidden bg-[#0d1b17] text-[#eee6d4] lg:flex lg:flex-col">
        <img src="/images/etheria-dusk.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b1714]/85 via-[#0e1d18]/65 to-[#0b1613]/95" />
        <div className="stars absolute inset-0 opacity-50" />
        <div className="relative flex flex-1 flex-col p-8 xl:p-10">
          <div className="flex items-center justify-between">
            <button className="flex items-center gap-2.5 text-left" onClick={backToStart}>
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#d6bf8d]/40 bg-[#d6bf8d]/10 font-serif text-[17px] text-[#e7d4a5]">E</span>
              <span className="font-display text-[14px] tracking-[0.2em] text-[#f0e7d4]">ETHERIA</span>
            </button>
            <span className="font-display text-[8px] uppercase tracking-[0.16em] text-[#9daa9d]">Character creation</span>
          </div>

          <div className="mt-auto max-w-xl">
            <div className="mb-4 flex items-center gap-2"><PixelPortrait race={race} gender={gender} seedKey={`${race}-${seed}`} socialClass={socialClass} size={54} /><span className="font-display text-[8.5px] uppercase tracking-[0.2em] text-[#cdb78b]">Your chosen people</span></div>
            <h1 className="font-serif text-[clamp(38px,4.5vw,54px)] font-medium leading-none text-[#f5eddb]">{raceData.name}</h1>
            <p className="mt-1 flex items-center gap-2 font-serif text-[14px] italic text-[#c4cbb9]">{raceData.sigil} {raceData.homeland} · lifespan {raceData.lifespan[0]}–{raceData.lifespan[1]} years</p>
            <p className="mt-4 max-w-md font-serif text-[15px] leading-relaxed text-[#d3d3c1]">{raceData.blurb}</p>
            <p className="mt-3 max-w-md text-[10.5px] leading-relaxed text-[#97a69a]">{raceData.lore}</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-white/10 bg-black/20 p-3"><div className="label !text-[#9da99b]">Strengths</div><ul className="mt-1 space-y-0.5">{raceData.strengths.slice(0, 3).map((strength) => <li key={strength} className="text-[10px] text-[#d6d4c2]">· {strength}</li>)}</ul></div>
              <div className="rounded-lg border border-white/10 bg-black/20 p-3"><div className="label !text-[#9da99b]">The old warnings</div><ul className="mt-1 space-y-0.5">{raceData.weaknesses.map((weakness) => <li key={weakness} className="text-[10px] text-[#d6d4c2]">· {weakness}</li>)}</ul></div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">{raceData.affinities.map((entry) => <Pill key={entry} tone="dark">{MAGIC_SCHOOLS.find((school) => school.id === entry)?.name} affinity</Pill>)}</div>
            <div className="mt-7 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between text-[10px] text-[#b5bfb2]"><span>Born into <span className="text-[#e7d6ab]">{socialClass}</span></span><span>{kingdom.short} · {city}</span></div>
              <p className="mt-1 font-serif text-[12px] italic text-[#93a397]">“{CLASS_HINTS[socialClass]}”</p>
            </div>
          </div>

          <div className="mt-auto pt-8 text-[9px] uppercase tracking-[0.16em] text-[#7f9185]">The world does not know your name yet.</div>
        </div>
      </aside>

      {/* Creation form */}
      <main className="flex min-h-screen flex-col bg-[var(--parchment)]">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button className="icon-btn" onClick={backToStart} aria-label="Back to title"><IconForName name="ArrowLeft" size={15} /></button>
            <div><div className="eyebrow">Begin a new life</div><h2 className="font-serif text-[19px] font-semibold leading-tight">Who will you become?</h2></div>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn btn-ghost btn-sm" onClick={randomize}><IconForName name="Dice5" size={13} /> Surprise me</button>
            <span className="hidden text-[9px] text-[var(--ink-faint)] sm:inline">Fate seed · {seed}</span>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[860px] flex-1 px-5 py-6 sm:px-8 sm:py-8">
          <div className="mb-7 flex items-center gap-2">
            {STEP_LABELS.map((label, index) => (
              <div key={label} className="flex flex-1 items-center gap-2">
                <button onClick={() => setStep(index)} className={`flex items-center gap-2 rounded-full border px-2.5 py-1.5 transition ${index === step ? "border-[var(--gold-deep)] bg-[rgba(191,160,98,0.1)]" : index < step ? "border-[rgba(100,120,100,0.35)] bg-[rgba(100,120,100,0.07)]" : "border-[var(--line)] bg-white/30"}`}>
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-semibold ${index === step ? "bg-[var(--gold-deep)] text-white" : index < step ? "bg-[var(--sage)] text-white" : "bg-[var(--line)] text-[var(--ink-faint)]"}`}>{index < step ? <IconForName name="Check" size={10} /> : index + 1}</span>
                  <span className={`hidden text-[10px] font-medium sm:block ${index === step ? "text-[var(--ink)]" : "text-[var(--ink-faint)]"}`}>{label}</span>
                </button>
                {index < STEP_LABELS.length - 1 && <span className="h-px flex-1 bg-[var(--line)]" />}
              </div>
            ))}
          </div>

          {step === 0 && (
            <div className="page-enter">
              <div className="eyebrow mb-1">Step one · Ancestry</div>
              <h1 className="heading-xl">Choose a people.</h1>
              <p className="mt-1 max-w-xl font-serif text-[15px] italic text-[var(--ink-soft)]">Your ancestry is not your fate, but it is your first inheritance: a lifespan, a homeland, a way the world looks at you.</p>
              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {RACES.map((entry) => {
                  const selected = entry.id === race;
                  return (
                    <button key={entry.id} onClick={() => setRace(entry.id)} className={`relative rounded-xl border p-3 text-left transition ${selected ? "border-[var(--gold-deep)] bg-[rgba(191,160,98,0.09)] shadow-sm" : "border-[var(--line)] bg-white/40 hover:border-[var(--line-dark)] hover:bg-white/70"}`}>
                      {selected && <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--gold-deep)] text-white"><IconForName name="Check" size={9} /></span>}
                      <div className="flex items-center gap-2.5">
                        <PixelPortrait race={entry.id} gender={gender} seedKey={`${entry.id}-${seed}`} size={38} frame={false} />
                        <div className="min-w-0"><p className="truncate font-serif text-[15px] font-semibold leading-tight">{entry.name}</p><p className="text-[8.5px] text-[var(--ink-faint)]">{entry.lifespan[0]}–{entry.lifespan[1]} yrs · <span className="text-[var(--gold-deep)]">{entry.sigil}</span></p></div>
                      </div>
                      <p className="mt-2 line-clamp-2 text-[9.5px] leading-relaxed text-[var(--ink-soft)]">{entry.blurb}</p>
                      <div className="mt-2 flex items-center gap-1 text-[8px] text-[var(--ink-faint)]"><IconForName name="Sparkles" size={9} className="text-[var(--gold-deep)]" /> {entry.affinities.map((entryAffinity) => MAGIC_SCHOOLS.find((school) => school.id === entryAffinity)?.name).join(" · ")}</div>
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 grid gap-2 sm:hidden">
                <div className="rounded-lg border border-[var(--line)] bg-white/40 p-3"><div className="eyebrow mb-1">{raceData.name}</div><p className="text-[11px] leading-relaxed text-[var(--ink-soft)]">{raceData.lore}</p></div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="page-enter">
              <div className="eyebrow mb-1">Step two · Origin</div>
              <h1 className="heading-xl">Where does your story begin?</h1>
              <p className="mt-1 max-w-xl font-serif text-[15px] italic text-[var(--ink-soft)]">A cradle in a palace and a cradle in a tenant cottage are both beginnings. Neither guarantees an ending.</p>
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between"><span className="label">The realm of your birth</span><span className="text-[9px] text-[var(--ink-faint)]">{PLAYABLE_KINGDOMS.length} realms</span></div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PLAYABLE_KINGDOMS.map((entry) => (
                    <button key={entry.id} onClick={() => setKingdomId(entry.id)} className={`flex items-center gap-2.5 rounded-lg border p-2.5 text-left transition ${kingdomId === entry.id ? "border-[var(--gold-deep)] bg-[rgba(191,160,98,0.09)]" : "border-[var(--line)] bg-white/35 hover:bg-white/65"}`}>
                      <KingdomFlag kingdom={entry} size={24} />
                      <span className="min-w-0"><span className="block truncate font-serif text-[13px] font-semibold">{entry.short}</span><span className="block truncate text-[8px] text-[var(--ink-faint)]">{entry.epithet}</span></span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between"><span className="label">The station of your house</span><span className="text-[9px] text-[var(--ink-faint)]">Believable, not guaranteed</span></div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {SOCIAL_CLASSES.map((entry) => {
                    const chance = raceData.classes.find(([name]) => name === entry)?.[1] ?? 0;
                    return (
                      <button key={entry} onClick={() => setSocialClass(entry)} className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition ${socialClass === entry ? "border-[var(--gold-deep)] bg-[rgba(191,160,98,0.09)]" : "border-[var(--line)] bg-white/35 hover:bg-white/65"}`}>
                        <span><span className="block font-serif text-[14px] font-semibold">{entry}</span><span className="block text-[9px] leading-snug text-[var(--ink-faint)]">{CLASS_HINTS[entry]}</span></span>
                        <span className="flex-shrink-0 text-[8px] tabular-nums text-[var(--ink-faint)]">{chance}%</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between"><span className="label">The gift you cultivated</span><span className="text-[9px] text-[var(--ink-faint)]">+10 to one attribute</span></div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {FOCUSES.map((entry) => (
                    <button key={entry.id} onClick={() => setFocus(entry.id)} className={`rounded-lg border p-2.5 text-left transition ${focus === entry.id ? "border-[var(--gold-deep)] bg-[rgba(191,160,98,0.09)]" : "border-[var(--line)] bg-white/35 hover:bg-white/65"}`}>
                      <IconForName name={entry.icon} size={14} className="text-[var(--gold-deep)]" />
                      <p className="mt-1.5 font-serif text-[13px] font-semibold leading-tight">{entry.label}</p>
                      <p className="text-[8px] text-[var(--ink-faint)]">{entry.attribute}</p>
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[10px] text-[var(--ink-soft)]"><span className="font-medium">{FOCUSES.find((entry) => entry.id === focus)?.label}:</span> {FOCUSES.find((entry) => entry.id === focus)?.description}</p>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="page-enter">
              <div className="eyebrow mb-1">Step three · The self</div>
              <h1 className="heading-xl">Make the name your own.</h1>
              <p className="mt-1 max-w-xl font-serif text-[15px] italic text-[var(--ink-soft)]">Leave any field blank and fate will name you. Nothing here locks your future, but some choices open different doors.</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="block"><span className="label">Given name</span><input className="input mt-1" placeholder="Fate decides" value={given} maxLength={22} onChange={(event) => setGiven(event.target.value)} /></label>
                <label className="block"><span className="label">Family name</span><input className="input mt-1" placeholder="Fate decides" value={family} maxLength={24} onChange={(event) => setFamily(event.target.value)} /></label>
              </div>
              <div className="mt-4">
                <span className="label">Gender presentation</span>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {(["Woman", "Man", "Nonbinary"] as Gender[]).map((entry) => <button key={entry} onClick={() => setGender(entry)} className={`rounded-lg border px-2 py-2 text-[11px] font-medium transition ${gender === entry ? "border-[var(--gold-deep)] bg-[rgba(191,160,98,0.1)]" : "border-[var(--line)] bg-white/35 hover:bg-white/65"}`}>{entry}</button>)}
                </div>
              </div>
              <div className="mt-5">
                <div className="mb-1.5 flex items-center justify-between"><span className="label">Magical affinity</span><span className="text-[9px] text-[var(--ink-faint)]">Optional · {affinity ? MAGIC_SCHOOLS.find((school) => school.id === affinity)?.name : "unbidden"}</span></div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  <button onClick={() => setAffinity(null)} className={`rounded-md border px-2 py-1.5 text-left text-[10px] transition ${affinity === null ? "border-[var(--gold-deep)] bg-[rgba(191,160,98,0.1)]" : "border-[var(--line)] bg-white/35 hover:bg-white/65"}`}><span className="font-medium">Unbidden</span><span className="block text-[8px] text-[var(--ink-faint)]">let potential decide</span></button>
                  {MAGIC_SCHOOLS.map((school) => (
                    <button key={school.id} onClick={() => setAffinity(school.id)} className={`rounded-md border px-2 py-1.5 text-left transition ${affinity === school.id ? "border-[var(--gold-deep)] bg-[rgba(191,160,98,0.1)]" : "border-[var(--line)] bg-white/35 hover:bg-white/65"}`}>
                      <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: school.color }} /><span className="truncate text-[10px] font-medium">{school.name}</span></span>
                      {school.forbidden && <span className="block text-[7.5px] uppercase tracking-[0.08em] text-[var(--rust)]">forbidden</span>}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-5">
                <div className="mb-1.5 flex items-center justify-between"><span className="label">Inherited temperament</span><span className="text-[9px] text-[var(--ink-faint)]">{traits.length}/2 chosen · one racial trait added at birth</span></div>
                <div className="flex flex-wrap gap-1.5">
                  {TRAITS.map((trait) => <button key={trait} onClick={() => toggleTrait(trait)} className={`rounded-full border px-2.5 py-1 text-[10px] transition ${traits.includes(trait) ? "border-[var(--gold-deep)] bg-[rgba(191,160,98,0.12)] font-semibold text-[var(--ink)]" : "border-[var(--line)] bg-white/35 text-[var(--ink-soft)] hover:bg-white/65"}`}>{trait}</button>)}
                </div>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
                <label className="block"><span className="label">Fate seed</span><input className="input mt-1 font-mono !text-[11px]" value={seed} maxLength={40} onChange={(event) => setSeed(event.target.value)} /><span className="mt-1 block text-[8.5px] text-[var(--ink-faint)]">The same seed and choices generate the same world. Keep it if you want a story you can revisit.</span></label>
                <button className="btn btn-ghost self-start sm:mt-5" onClick={() => setSeed(Math.random().toString(36).slice(2, 11))}><IconForName name="Dice5" size={13} /> New fate</button>
              </div>
              <div className="mt-5 rounded-xl border border-[var(--gold)]/35 bg-[rgba(191,160,98,0.07)] p-4">
                <div className="flex items-start gap-3">
                  <PixelPortrait race={race} gender={gender} seedKey={`preview-${race}-${given}-${family}-${seed}`} socialClass={socialClass} size={48} />
                  <div><div className="eyebrow mb-0.5">The first page waits</div><p className="font-serif text-[17px] font-semibold leading-tight">{given.trim() || "A child"} {family.trim() || "of an unclaimed name"}</p><p className="mt-0.5 text-[10px] leading-relaxed text-[var(--ink-soft)]">{raceData.name} · {socialClass} · born in {city}, {kingdom.short}. {affinity ? `Touched by ${MAGIC_SCHOOLS.find((school) => school.id === affinity)?.name} affinity.` : "No school claims you yet."} The rest is decided in living.</p></div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="sticky bottom-0 border-t border-[var(--line)] bg-[rgba(242,236,223,0.94)] px-5 py-3 backdrop-blur-sm sm:px-8">
          <div className="mx-auto flex max-w-[860px] items-center justify-between gap-3">
            <button className="btn btn-ghost" disabled={step === 0} onClick={() => setStep((value) => Math.max(0, value - 1))}><IconForName name="ArrowLeft" size={14} /> <span className="hidden sm:inline">Back</span></button>
            <div className="flex items-center gap-2">
              <span className="font-serif text-[11px] italic text-[var(--ink-faint)]">Year 847 of the Wandering Stars</span>
              {step < 2 ? (
                <button className="btn btn-gold btn-lg" onClick={() => setStep((value) => Math.min(2, value + 1))}>Continue <IconForName name="ArrowRight" size={14} /></button>
              ) : (
                <button className="btn btn-gold btn-lg" disabled={busy} onClick={() => void begin()}>{busy ? "Writing the first page…" : "Begin your life"} <IconForName name="Feather" size={14} /></button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function weightedClass(classes: [SocialClass, number][]): SocialClass {
  const total = classes.reduce((sum, [, chance]) => sum + chance, 0);
  let roll = Math.random() * total;
  for (const [name, chance] of classes) {
    roll -= chance;
    if (roll <= 0) return name;
  }
  return classes[0][0];
}
