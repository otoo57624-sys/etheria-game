import { useGame } from "../game/GameProvider";
import { ageOf, displayMoney, getStage, lifeProgress, STAGE_ORDER } from "../game/format";
import { careerById } from "../game/content/careers";
import { ITEMS } from "../game/content/items";
import PixelPortrait from "../components/PixelPortrait";
import EndingPanel from "../components/EndingPanel";
import { IconForName, Pill, ProgressRing, SectionTitle, StatBar } from "../components/ui";
import type { HistoryEntry } from "../game/types";

const HISTORY_ICONS: Record<HistoryEntry["kind"], string> = {
  life: "Feather", family: "Home", magic: "Sparkles", discovery: "Compass", war: "Swords",
  politics: "Crown", realm: "Castle", world: "Moon", legacy: "Star", history: "ScrollText",
};
const HISTORY_LABELS: Record<HistoryEntry["kind"], string> = {
  life: "Life", family: "Family", magic: "Arcana", discovery: "Discovery", war: "Conflict",
  politics: "Court", realm: "Realm", world: "World", legacy: "Legacy", history: "History",
};

export default function Overview() {
  const { game, go, advance, setEventOpen, route } = useGame();
  if (!game) return null;
  void route;
  if (game.status === "ended") {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow mb-1">The Chronicle · {game.world.year}</div>
            <h1 className="heading-xl">{game.family.name} of {game.world.kingdoms.find((k) => k.id === game.family.seatKingdomId)?.short}</h1>
            <p className="mt-1 font-serif text-[15px] italic text-[var(--ink-soft)]">A finished life. A world that keeps turning.</p>
          </div>
          <Pill tone="gold"><IconForName name="Crown" size={11} /> Final chapter</Pill>
        </div>
        <EndingPanel />
      </div>
    );
  }

  const player = game.people[game.playerId];
  const age = ageOf(player, game.world.year);
  const stage = getStage(age, player.lifespan);
  const career = careerById(player.jobId);
  const kingdom = game.world.kingdoms.find((k) => k.id === player.kingdomId) ?? game.world.kingdoms[0];
  const city = game.world.cities.find((c) => c.id === player.cityId);
  const livingRelations = Object.values(player.relations)
    .map((relationship) => ({ relationship, person: game.people[relationship.personId] }))
    .filter((entry) => entry.person?.alive && entry.relationship.role !== "rival")
    .sort((a, b) => b.relationship.bond.affection - a.relationship.bond.affection)
    .slice(0, 4);
  const lifeEntries = game.history.filter((entry) => entry.kind !== "realm" || entry.importance >= 2).slice(0, 6);
  const realmEntries = game.history.filter((entry) => ["world", "politics", "realm", "war", "discovery"].includes(entry.kind)).slice(0, 3);
  const currentEvent = game.activeEvent ? game.activeEvent : null;
  const latestAchievements = [...game.achievements].reverse().slice(0, 2);
  const equippedBonus = player.inventory.filter((stack) => stack.equipped).reduce((sum, stack) => sum + (ITEMS.find((i) => i.id === stack.itemId)?.bonus ?? 0), 0);
  const stageIndex = STAGE_ORDER.indexOf(stage);
  const nextStage = STAGE_ORDER[Math.min(stageIndex + 1, STAGE_ORDER.length - 1)];

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end page-enter">
        <div>
          <div className="eyebrow mb-1.5 flex items-center gap-2">The Chronicle of House {game.family.name} <span className="ornament">✦</span> Year {game.world.year}</div>
          <h1 className="heading-xl">{player.given} {player.family}</h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-serif text-[15px] italic text-[var(--ink-soft)]">
            <span>{age} years · {stage}</span>
            <span className="text-[var(--line-dark)]">·</span>
            <span>{career ? `${career.ranks[player.jobLevel]?.name ?? career.name} in ${city?.name ?? kingdom.short}` : `A young ${player.race.replace(/_/g, " ")} in ${city?.name ?? kingdom.short}`}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden rounded-lg border border-[var(--line)] bg-white/35 px-3 py-1.5 text-right sm:block">
            <div className="label !text-[8px]">The realm's temper</div>
            <div className="mt-0.5 flex items-center gap-2"><StatBar value={game.world.tension} variant="rust" className="w-20" /><span className="font-serif text-[12px] font-semibold">{game.world.tension}</span></div>
          </div>
          <button className="btn btn-ghost" onClick={() => go("history")}><IconForName name="ScrollText" size={14} /> Full chronicle</button>
        </div>
      </div>

      {/* Hero: character and time */}
      <div className="grid gap-4 lg:grid-cols-[1.02fr_1.18fr] page-enter">
        <div className="panel relative overflow-hidden p-5">
          <div className="absolute right-0 top-0 h-24 w-24 rounded-bl-[90px] bg-[radial-gradient(circle_at_top_right,rgba(191,160,98,0.16),transparent_70%)]" />
          <div className="flex items-start gap-4">
            <div className="relative">
              <PixelPortrait race={player.race} gender={player.gender} seedKey={player.id} socialClass={player.socialClass} size={88} />
              <span className="absolute -bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--gold)]/40 bg-[var(--paper)] px-2 py-0.5 font-display text-[8px] uppercase tracking-[0.12em] text-[var(--gold-deep)]"><IconForName name="Star" size={8} /> Gen {game.generation}</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                <Pill tone="gold">{stage}</Pill>
                <Pill>{player.socialClass}</Pill>
                <Pill>{player.gender === "Nonbinary" ? "They/them" : player.pronouns}</Pill>
              </div>
              <h2 className="heading-lg truncate">{player.given} {player.family}</h2>
              <p className="mt-0.5 text-[11px] text-[var(--ink-soft)]">{player.race.replace(/_/g, " ")} · {player.titles[0] ?? `Of ${game.family.name}`}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[var(--ink-faint)]">
                <span className="flex items-center gap-1"><IconForName name="Map" size={11} /> {city?.name}</span>
                <span className="flex items-center gap-1"><IconForName name="Home" size={11} /> {kingdom.short}</span>
                <span className="flex items-center gap-1"><IconForName name="Briefcase" size={11} /> {career ? career.name : "No calling yet"}</span>
              </div>
            </div>
            <button className="icon-btn hidden sm:inline-flex" onClick={() => go("character")} title="Open character sheet" aria-label="Open character sheet"><IconForName name="ChevronRight" size={15} /></button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3">
            {([
              ["intelligence", "Intelligence"], ["charisma", "Charisma"],
              ["discipline", "Discipline"], ["magicPotential", "Magic potential"],
            ] as const).map(([key, label]) => (
              <div key={key}>
                <div className="mb-1 flex items-baseline justify-between"><span className="text-[10px] text-[var(--ink-soft)]">{label}</span><span className="font-serif text-[13px] font-semibold">{player.attributes[key]}</span></div>
                <StatBar value={player.attributes[key]} />
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-lg border border-[var(--line)] bg-[#f6f0e4] px-3.5 py-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="label !text-[8.5px]">The arc of a life</span>
              <span className="font-serif text-[11px] italic text-[var(--ink-faint)]">{age} of {player.lifespan} years</span>
            </div>
            <div className="relative">
              <StatBar value={lifeProgress(age, player.lifespan)} />
              <div className="mt-2 flex justify-between">
                {["Birth", "Youth", "Prime", "Later years"].map((marker) => (
                  <span key={marker} className={`text-[8px] uppercase tracking-[0.08em] ${["Birth", "Youth", "Prime"].indexOf(marker) <= ["Birth", "Youth", "Prime"].indexOf(stageIndex < 2 ? "Birth" : stageIndex < 4 ? "Youth" : "Prime") ? "text-[var(--gold-deep)]" : "text-[var(--ink-faint)]"}`}>{marker}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3">
            <div className="flex items-center gap-3">
              <div><div className="label !text-[8px]">Purse</div><div className="font-serif text-[14px] font-semibold">{displayMoney(player.wealth)}</div></div>
              <span className="h-6 w-px bg-[var(--line)]" />
              <div><div className="label !text-[8px]">House standing</div><div className="font-serif text-[14px] font-semibold">{game.family.reputation}/100</div></div>
              <span className="h-6 w-px bg-[var(--line)]" />
              <div><div className="label !text-[8px]">Trained gear</div><div className="font-serif text-[14px] font-semibold">+{equippedBonus}</div></div>
            </div>
            <button className="font-serif text-[11px] italic text-[var(--gold-deep)] hover:underline" onClick={() => go("inventory")}>Open satchel →</button>
          </div>
        </div>

        <div className="panel-dark relative flex min-h-[360px] flex-col justify-between p-5 sm:p-6">
          <img src={currentEvent ? "/images/etheria-dusk.jpg" : "/images/arcane-athenaeum.jpg"} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" style={{ objectPosition: "center 45%" }} />
          <div className="absolute inset-0 bg-gradient-to-br from-[#0f1e1a]/95 via-[#162922]/90 to-[#1c322a]/70" />
          <div className="stars absolute inset-0 opacity-50" />
          <div className="relative">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#c9af78]/40 bg-[#c9af78]/10 text-[#e5d3a7]"><IconForName name={currentEvent ? "Sparkles" : "MoonStar"} size={15} /></span>
                <div>
                  <div className="font-display text-[9px] uppercase tracking-[0.2em] text-[#d6bd8c]">{currentEvent ? "A decision awaits" : "The story continues"}</div>
                  <div className="mt-0.5 font-serif text-[11px] italic text-[#a9b4a8]">{currentEvent ? "Time pauses for your answer." : `Year ${game.world.year} · ${stage}`}</div>
                </div>
              </div>
              <span className="rounded-full border border-[#c9af78]/25 bg-black/20 px-2.5 py-1 font-serif text-[10px] italic text-[#c5b98f]">{currentEvent ? "The Chronicle" : "Awaiting you"}</span>
            </div>
            {currentEvent ? (
              <>
                <h2 className="mt-7 font-serif text-[27px] font-semibold leading-[1.08] text-[#f4ecdb] sm:text-[31px]">Your path reaches a turning.</h2>
                <p className="mt-3 max-w-sm font-serif text-[15px] leading-relaxed text-[#c5c9b7]">A moment has arrived that will not resolve itself. The years have paused at the edge of a choice, and what you decide will be written into the chronicle.</p>
                <button className="btn btn-gold btn-lg mt-6 w-full sm:w-auto" onClick={() => setEventOpen(true)}>
                  <IconForName name="Sparkles" size={15} /> Face the choice <IconForName name="ArrowRight" size={14} />
                </button>
                <p className="mt-3 text-[9.5px] uppercase tracking-[0.14em] text-[#849689]">You cannot advance time until this is resolved.</p>
              </>
            ) : (
              <>
                <h2 className="mt-6 max-w-md font-serif text-[27px] font-semibold leading-[1.08] text-[#f3ecdc] sm:text-[31px]">How will you spend the coming years?</h2>
                <p className="mt-2 max-w-md font-serif text-[14.5px] leading-relaxed text-[#bfc7b7]">Every year changes you. Work, love, magic, and the realm all move whether or not you are watching. Choose how much of your life to pass.</p>
                <div className="mt-4 grid grid-cols-4 gap-2">
                  {[1, 2, 5, 10].map((year) => (
                    <button key={year} onClick={() => advance(year)} className="group rounded-lg border border-[#cfb784]/25 bg-white/[0.045] px-2 py-2.5 text-center transition hover:border-[#d8c393]/70 hover:bg-[#cfb784]/10">
                      <span className="block font-serif text-[22px] font-semibold leading-none text-[#f0e6d1] group-hover:text-[#e6cf9d]">{year}</span>
                      <span className="mt-1 block text-[8px] uppercase tracking-[0.12em] text-[#93a193]">{year === 1 ? "year" : "years"}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[9.5px] text-[#8fa193]">
                  <span className="flex items-center gap-1"><IconForName name="Hourglass" size={10} /> {player.lifespan - age} years remain, by the reckoning of your people</span>
                  {currentEvent === null && <span className="flex items-center gap-1"><IconForName name="ScrollText" size={10} /> Autosaves each passage</span>}
                </div>
              </>
            )}
          </div>
          <div className="relative mt-6 flex items-end justify-between border-t border-white/10 pt-3">
            <div className="flex items-center gap-2 text-[9.5px] text-[#93a293]">
              <span className="flex h-1.5 w-1.5 rounded-full bg-[#a8b78f]" /> Living world · {game.world.kingdoms.length - 1} crowns &amp; states
            </div>
            <div className="font-serif text-[11px] italic text-[#b8a87f]">“Every life is a story.”</div>
          </div>
        </div>
      </div>

      {/* Vitals strip */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 page-enter">
        {[
          { label: "Health", value: `${player.health}`, sub: player.health > 70 ? "In good health" : player.health > 35 ? "A little worn" : "Frail", icon: "HeartPulse", bar: player.health, variant: "rust" as const },
          { label: "House reputation", value: `${game.family.reputation}`, sub: game.family.reputation >= 70 ? "A name of weight" : "A name still growing", icon: "Landmark", bar: game.family.reputation, variant: "gold" as const },
          { label: "Reputation", value: `${player.reputation}`, sub: player.reputation >= 60 ? "Known beyond your street" : "Known to your neighbours", icon: "Star", bar: player.reputation, variant: "green" as const },
          { label: "Next threshold", value: nextStage, sub: stage === "Infancy" ? "Childhood arrives with words and scraped knees" : "Time will carry you there", icon: "Hourglass", bar: lifeProgress(age, player.lifespan), variant: "blue" as const },
        ].map((card) => (
          <div key={card.label} className="panel lift flex items-start gap-3 px-4 py-3.5">
            <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-[rgba(191,160,98,0.09)] text-[var(--gold-deep)]"><IconForName name={card.icon} size={14} /></span>
            <div className="min-w-0 flex-1">
              <div className="label !text-[8px]">{card.label}</div>
              <div className="mt-0.5 truncate font-serif text-[19px] font-semibold leading-tight">{card.value}</div>
              <p className="truncate text-[9.5px] text-[var(--ink-faint)]">{card.sub}</p>
              <StatBar value={card.bar} variant={card.variant} className="mt-2" />
            </div>
          </div>
        ))}
      </div>

      {/* Chronicle and side columns */}
      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr] page-enter">
        <div className="space-y-4">
          <div className="panel p-5">
            <SectionTitle eyebrow="Recent entries" title="The years in brief" icon="Feather" action={<button className="font-serif text-[11px] italic text-[var(--gold-deep)] hover:underline" onClick={() => go("history")}>Read the full chronicle →</button>} />
            <div className="mt-1">
              {lifeEntries.map((entry, index) => (
                <div key={entry.id} className="flex gap-3">
                  <div className="flex flex-col items-center pt-1">
                    <span className="timeline-dot" />
                    {index < lifeEntries.length - 1 && <span className="timeline-line my-1" />}
                  </div>
                  <div className="min-w-0 flex-1 pb-4 last:pb-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-display text-[8.5px] uppercase tracking-[0.15em] text-[var(--gold-deep)]">{entry.year}</span>
                      <span className="text-[8.5px] uppercase tracking-[0.1em] text-[var(--ink-faint)]">· {HISTORY_LABELS[entry.kind]}</span>
                    </div>
                    <div className="mt-0.5 flex items-start gap-1.5">
                      <IconForName name={HISTORY_ICONS[entry.kind]} size={12} className="mt-0.5 flex-shrink-0 text-[var(--sage)]" />
                      <div>
                        <p className="font-serif text-[15.5px] font-semibold leading-snug text-[var(--ink)]">{entry.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[var(--ink-soft)]">{entry.text}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {lifeEntries.length === 0 && <p className="empty-state !py-6">The first page awaits.</p>}
            </div>
          </div>

          <div className="panel p-5">
            <SectionTitle eyebrow="The world at large" title="What the realm is saying" icon="Castle" action={<button className="font-serif text-[11px] italic text-[var(--gold-deep)] hover:underline" onClick={() => go("kingdoms")}>All kingdoms →</button>} />
            <div className="grid gap-2.5 sm:grid-cols-3">
              {realmEntries.map((entry) => (
                <div key={entry.id} className="rounded-lg border border-[var(--line)] bg-[rgba(255,255,255,0.38)] p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <IconForName name={HISTORY_ICONS[entry.kind]} size={13} className="text-[var(--gold-deep)]" />
                    <span className="font-display text-[8px] uppercase tracking-[0.12em] text-[var(--ink-faint)]">{entry.year}</span>
                  </div>
                  <p className="font-serif text-[15px] font-semibold leading-tight">{entry.title}</p>
                  <p className="mt-1 line-clamp-3 text-[10.5px] leading-relaxed text-[var(--ink-soft)]">{entry.text}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-3 rounded-lg border border-[var(--line)] bg-[#f6f0e4] px-3 py-2.5">
              <IconForName name="MoonStar" size={15} className="text-[var(--gold-deep)]" />
              <p className="font-serif text-[12px] italic leading-snug text-[var(--ink-soft)]">“{game.world.prophecy}”</p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="panel p-5">
            <SectionTitle eyebrow="Your circle" title="At your side" icon="HeartHandshake" action={<button className="font-serif text-[11px] italic text-[var(--gold-deep)] hover:underline" onClick={() => go("relationships")}>All bonds →</button>} />
            {livingRelations.length > 0 ? (
              <div className="space-y-1">
                {livingRelations.map(({ relationship, person }) => (
                  <div key={person.id} className="flex items-center gap-3 rounded-lg px-1 py-2 transition hover:bg-[rgba(255,255,255,0.45)]">
                    <PixelPortrait race={person.race} gender={person.gender} seedKey={person.id} socialClass={person.socialClass} size={33} frame={false} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-serif text-[14px] font-semibold">{person.given}</span>
                        <span className="text-[9px] capitalize text-[var(--ink-faint)]">{relationship.role}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2"><StatBar value={relationship.bond.affection} className="flex-1" /><span className="w-6 text-right text-[9px] text-[var(--ink-faint)]">{relationship.bond.affection}</span></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center font-serif text-[14px] italic text-[var(--ink-faint)]">No living bonds are recorded yet.</p>
            )}
            <div className="mt-3 flex items-center justify-between border-t border-[var(--line)] pt-3">
              <div className="flex items-center gap-[3px]">
                {player.relations && Object.values(player.relations).slice(0, 7).map((relationship) => {
                  const person = game.people[relationship.personId];
                  if (!person?.alive) return null;
                  return <PixelPortrait key={relationship.personId} race={person.race} gender={person.gender} seedKey={person.id} size={21} frame={false} />;
                })}
              </div>
              <span className="font-serif text-[10.5px] italic text-[var(--ink-faint)]">{Object.keys(player.relations).length} names remembered</span>
            </div>
          </div>

          <div className="panel p-5">
            <SectionTitle eyebrow="The seat of power" title={kingdom.short} icon={kingdom.emblem} action={<button className="font-serif text-[11px] italic text-[var(--gold-deep)] hover:underline" onClick={() => go("kingdoms")}>The realm →</button>} />
            <div className="flex items-center gap-3 rounded-lg border border-[var(--line)] bg-[#f6f0e4] px-3 py-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--gold)]/40 bg-[rgba(191,160,98,0.12)] font-serif text-[15px] font-semibold text-[var(--gold-deep)]">{kingdom.ruler.split(" ").slice(-1)[0][0]}</span>
              <div className="min-w-0">
                <div className="truncate font-serif text-[14.5px] font-semibold">{kingdom.ruler}</div>
                <div className="text-[9px] text-[var(--ink-faint)]">{kingdom.government.split(";")[0]}</div>
              </div>
            </div>
            <div className="mt-3 space-y-2.5">
              {[["Stability", kingdom.stability], ["Wealth", kingdom.wealth], ["Military", kingdom.military]].map(([label, value]) => (
                <div key={String(label)}>
                  <div className="mb-1 flex justify-between"><span className="label !text-[8px]">{label}</span><span className="font-serif text-[11px] font-semibold">{value}</span></div>
                  <StatBar value={Number(value)} variant={label === "Military" ? "rust" : label === "Wealth" ? "gold" : "green"} />
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[var(--line)] pt-3 text-[10px]">
              <span className="text-[var(--ink-faint)]">{kingdom.population.toLocaleString()} souls · {kingdom.religion}</span>
              <span className="flex items-center gap-1 text-[var(--ink-soft)]"><IconForName name="Flag" size={10} /> {kingdom.continent}</span>
            </div>
          </div>

          <div className="panel p-5">
            <SectionTitle eyebrow="Marks of a life" title="Recent distinctions" icon="Trophy" action={<button className="font-serif text-[11px] italic text-[var(--gold-deep)] hover:underline" onClick={() => go("achievements")}>All marks →</button>} />
            {latestAchievements.length > 0 ? (
              <div className="space-y-2">
                {latestAchievements.map((achievement) => (
                  <div key={achievement.id} className="flex items-center gap-3 rounded-lg border border-[var(--gold)]/25 bg-[rgba(191,160,98,0.07)] px-3 py-2">
                    <IconForName name="Award" size={15} className="text-[var(--gold-deep)]" />
                    <div className="min-w-0 flex-1"><p className="truncate font-serif text-[14px] font-semibold capitalize">{achievement.id.replace(/_/g, " ")}</p><p className="text-[9px] text-[var(--ink-faint)]">Year {achievement.year}</p></div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-2 font-serif text-[13.5px] italic text-[var(--ink-faint)]">The first distinctions are still to be earned. Live, choose, and the marks will follow.</p>
            )}
            <div className="mt-3 flex items-center gap-2.5 border-t border-[var(--line)] pt-3">
              <ProgressRing value={(game.achievements.length / 18) * 100} size={38} />
              <div><div className="text-[10.5px] font-medium">{game.achievements.length} of 18 marks</div><p className="text-[9px] text-[var(--ink-faint)]">The chronicle is still being written.</p></div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center justify-between gap-2 border-t border-[var(--line)] py-4 text-[9.5px] text-[var(--ink-faint)] sm:flex-row page-enter">
        <span className="flex items-center gap-1.5"><IconForName name="ScrollText" size={11} /> House {game.family.name} · {game.family.motto}</span>
        <span className="font-serif italic">“The world does not wait, but it remembers.”</span>
      </div>
    </div>
  );
}
