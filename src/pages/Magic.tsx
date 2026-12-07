import { useState } from "react";
import { useGame } from "../game/GameProvider";
import { MAGIC_SCHOOLS, schoolById } from "../game/content/magic";
import { raceById } from "../game/content/races";
import { practiceMagic } from "../game/simulation";
import { IconForName, PageHeader, Pill, ProgressRing, StatBar } from "../components/ui";

export default function Magic() {
  const { game, commit } = useGame();
  if (!game) return null;
  const player = game.people[game.playerId];
  const race = raceById(player.race);
  const activeSchool = schoolById(player.magic.school);
  const [viewSchool, setViewSchool] = useState(activeSchool.id);
  const school = schoolById(viewSchool);
  const isOwnSchool = player.magic.school === viewSchool;
  const practiceUsed = game.actionLocks.practice === game.world.year;
  const knownCount = player.magic.knownSpells.length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="The Veil"
        title={player.magic.canUse ? `${activeSchool.name} Calling` : "The Unanswered Door"}
        description={player.magic.canUse ? `${activeSchool.whisper} Magic is a relationship, not a possession. It grows through discipline, risk, and the willingness to be changed.` : "Not every hand can open the Veil. Potential is not destiny, but it is a door."}
        actions={<><Pill tone="gold"><IconForName name="Sparkles" size={11} /> {knownCount} workings known</Pill><Pill><IconForName name="Hourglass" size={11} /> {practiceUsed ? "Practice made this year" : "This year's practice unused"}</Pill></>}
      />

      <div className="panel-dark relative overflow-hidden page-enter">
        <img src="/images/arcane-athenaeum.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" style={{ objectPosition: "center 42%" }} />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0c1a17]/95 via-[#12231f]/85 to-[#1c2d26]/65" />
        <div className="stars absolute inset-0 opacity-40" />
        <div className="relative grid gap-5 p-5 sm:p-6 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              <Pill tone="gold"><IconForName name="Sparkles" size={10} /> {player.magic.canUse ? "Practitioner" : "Unawakened"}</Pill>
              {player.magic.rareTalent && <Pill tone="dark">Rare talent</Pill>}
              {activeSchool.forbidden && player.magic.canUse && <Pill tone="dark">Forbidden knowledge</Pill>}
            </div>
            <h2 className="heading-xl text-[#f5ecd9]">{player.magic.canUse ? activeSchool.name : "The Veil is quiet."}</h2>
            <p className="mt-2 max-w-xl font-serif text-[15px] italic leading-relaxed text-[#c8cdbb]">{player.magic.canUse ? activeSchool.description : `Your magic potential is ${player.attributes.magicPotential}. ${player.attributes.magicPotential >= 45 ? "Something in you may still answer, with patience and the right circumstance." : "The path before you lies in other gifts. Not all power is arcane."}`}</p>
            {player.magic.rareTalent && (
              <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#d4bb85]/25 bg-black/20 p-3">
                <IconForName name="Diamond" size={15} className="mt-0.5 flex-shrink-0 text-[#e2cb98]" />
                <div><div className="font-display text-[8.5px] uppercase tracking-[0.18em] text-[#cdb783]">A rare inheritance</div><p className="mt-0.5 font-serif text-[14px] text-[#efe7d5]">{player.magic.rareTalent}</p></div>
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="btn btn-gold" disabled={practiceUsed} onClick={() => commit(practiceMagic(game))}><IconForName name={player.magic.canUse ? "BookOpen" : "MoonStar"} size={14} /> {practiceUsed ? "This year's practice is spent" : player.magic.canUse ? "Devote the year to practice" : "Seek the Veil"}</button>
              <span className="flex items-center gap-1.5 text-[9.5px] text-[#9dab9e]"><IconForName name="Info" size={10} /> {player.magic.canUse ? "Practice raises control, affinity, and may teach a new working." : player.attributes.magicPotential >= 45 ? "A latent potential may yet answer." : "Atheneum lore may reveal another path."}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 self-center">
            {[
              { label: "Magical control", value: `${player.magic.control}`, icon: "Wand2" },
              { label: "Affinity", value: `${player.magic.affinity}`, icon: "Sparkles" },
              { label: "Mana well", value: `${player.magic.maxMana}`, icon: "Droplets" },
              { label: "Workings", value: `${knownCount}`, icon: "BookOpen" },
            ].map((stat) => <div key={stat.label} className="rounded-lg border border-white/10 bg-black/20 p-3"><div className="label !text-[#94a193]">{stat.label}</div><div className="mt-1 flex items-center gap-1.5"><IconForName name={stat.icon} size={13} className="text-[#d8c18e]" /><span className="font-serif text-[23px] leading-none text-[#f0e7d4]">{stat.value}</span></div></div>)}
            <div className="col-span-2 flex items-center gap-4 rounded-lg border border-white/10 bg-black/20 p-3">
              <ProgressRing value={player.magic.control} size={46} />
              <div><p className="font-serif text-[13px] text-[#eee5d3]">Control of the Veil</p><p className="text-[9.5px] leading-relaxed text-[#9dab9d]">{player.magic.control >= 65 ? "Your workings are steady enough to be dangerous." : player.magic.control >= 30 ? "The Veil answers, but not always on the first word." : "Each spell still feels borrowed from someone larger."}</p></div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.5fr] page-enter">
        <div className="panel p-5">
          <div className="mb-3 flex items-end justify-between"><div><div className="eyebrow mb-1">Paths of the Veil</div><h3 className="heading-md">The fifteen schools</h3></div><IconForName name="Book" size={16} className="text-[var(--gold-deep)]" /></div>
          <p className="mb-3 text-[10.5px] leading-relaxed text-[var(--ink-soft)]">Inhabitants of Etheria say there are fifteen ways to ask the world for something. Each school costs differently, and some are forbidden by every sane crown.</p>
          <div className="scroll-thin max-h-[420px] space-y-1 overflow-y-auto pr-1">
            {MAGIC_SCHOOLS.map((entry) => (
              <button key={entry.id} onClick={() => setViewSchool(entry.id)} className={`flex w-full items-center gap-2.5 rounded-md border px-2.5 py-2 text-left transition ${viewSchool === entry.id ? "border-[var(--gold)]/55 bg-[rgba(191,160,98,0.1)]" : "border-transparent hover:border-[var(--line)] hover:bg-white/45"}`}>
                <span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ backgroundColor: entry.color }} />
                <span className="flex-1 truncate font-serif text-[13.5px] font-semibold">{entry.name}</span>
                {player.magic.school === entry.id && <Pill tone="gold">Attuned</Pill>}
                {entry.forbidden && <span className="text-[8px] uppercase tracking-[0.08em] text-[var(--rust)]">forbidden</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="panel p-5">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div><div className="eyebrow mb-1" style={{ color: school.color }}>{school.forbidden ? "Forbidden knowledge" : "School of the Veil"}</div><h3 className="heading-lg">{school.name} Magic</h3><p className="mt-0.5 font-serif text-[13px] italic text-[var(--ink-soft)]">{school.whisper}</p></div>
            {isOwnSchool && player.magic.canUse ? <Pill tone="gold"><IconForName name="Sparkles" size={10} /> Your path</Pill> : <Pill>{school.spells.length} workings</Pill>}
          </div>
          <p className="text-[11.5px] leading-relaxed text-[var(--ink-soft)]">{school.description}</p>
          <div className="mt-4 space-y-2">
            {school.spells.map((spell, index) => {
              const id = `${school.id}_${index}`;
              const known = player.magic.knownSpells.includes(id);
              const reachable = isOwnSchool && player.magic.canUse && player.magic.control >= spell.minControl;
              return (
                <div key={spell.name} className={`rounded-lg border p-3 ${known ? "border-[var(--gold)]/45 bg-[rgba(191,160,98,0.07)]" : "border-[var(--line)] bg-white/35"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <span className={`mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border ${known ? "border-[var(--gold)]/55 bg-[rgba(191,160,98,0.12)] text-[var(--gold-deep)]" : "border-[var(--line-dark)] text-[var(--ink-faint)]"}`}><IconForName name={known ? "Check" : "Lock"} size={11} /></span>
                      <div><p className="font-serif text-[15px] font-semibold leading-tight">{spell.name}</p><p className="mt-0.5 text-[10.5px] leading-relaxed text-[var(--ink-soft)]">{spell.description}</p></div>
                    </div>
                    <span className="whitespace-nowrap text-[9px] text-[var(--ink-faint)]">{known ? "Known" : `Control ${spell.minControl}`}</span>
                  </div>
                  {!known && isOwnSchool && <div className="mt-2"><StatBar value={(player.magic.control / spell.minControl) * 100} variant={reachable ? "green" : "gold"} /></div>}
                </div>
              );
            })}
          </div>
          {!isOwnSchool && <p className="mt-3 border-t border-[var(--line)] pt-2.5 text-[9.5px] italic text-[var(--ink-faint)]">You are attuned to {activeSchool.name}. Other schools may be studied through rare events, teachers, and forbidden books — never by wishing.</p>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 page-enter">
        <div className="panel p-4"><div className="eyebrow mb-1">Your inheritance</div><h4 className="heading-sm">{race.name} affinity</h4><p className="mt-1.5 text-[10.5px] leading-relaxed text-[var(--ink-soft)]">{race.strengths[0]} and {race.weaknesses[0].toLowerCase()} shape how the Veil sees you.</p><div className="mt-2 flex flex-wrap gap-1">{race.affinities.map((entry) => <Pill key={entry}>{schoolById(entry).name}</Pill>)}</div></div>
        <div className="panel p-4"><div className="eyebrow mb-1">Artifacts</div><h4 className="heading-sm">Old things with opinions</h4>{player.magic.artifacts.length ? <ul className="mt-1.5 space-y-1">{player.magic.artifacts.map((artifact) => <li key={artifact} className="flex items-center gap-1.5 text-[10.5px]"><IconForName name="Diamond" size={10} className="text-[var(--gold-deep)]" /> {artifact}</li>)}</ul> : <p className="mt-1.5 text-[10.5px] italic leading-relaxed text-[var(--ink-faint)]">No artifacts have chosen your company. The right ruin may change that.</p>}<p className="mt-2 text-[9px] text-[var(--ink-faint)]">Artifacts are recorded automatically when found.</p></div>
        <div className="panel p-4"><div className="eyebrow mb-1">The far side</div><h4 className="heading-sm">Forbidden arts</h4><p className="mt-1.5 text-[10.5px] leading-relaxed text-[var(--ink-soft)]">Blood, Time, Void, and Ancient magic remain proscribed in most realms. Knowledge of them is never without a witness.</p><div className="mt-2 flex flex-wrap gap-1">{MAGIC_SCHOOLS.filter((entry) => entry.forbidden).map((entry) => <Pill key={entry.id} className="!text-[8.5px]">{entry.name}</Pill>)}</div></div>
      </div>
    </div>
  );
}
