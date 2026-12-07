import { useGame } from "../game/GameProvider";
import { ATTRIBUTE_LABELS, type AttributeKey } from "../game/types";
import { raceById } from "../game/content/races";
import { careerById } from "../game/content/careers";
import { schoolById } from "../game/content/magic";
import { ageOf, displayMoney, getStage, lifeProgress } from "../game/format";
import { ACHIEVEMENTS } from "../game/content/achievements";
import PixelPortrait from "../components/PixelPortrait";
import { AttributeRow, IconForName, KeyValue, PageHeader, Pill, StatBar } from "../components/ui";

const ATTRIBUTE_ORDER: AttributeKey[] = [
  "intelligence", "strength", "agility", "wisdom", "charisma",
  "creativity", "discipline", "luck", "leadership", "magicPotential",
];

const ATTRIBUTE_HINTS: Record<AttributeKey, string> = {
  intelligence: "Books, deduction, and the ability to read a room's hidden ledger.",
  strength: "The body's argument with the world. Soldiers, smiths, and farmers live by it.",
  agility: "Speed, balance, and the knack of being elsewhere when the blade arrives.",
  wisdom: "Patience, judgment, and knowing which questions should not be answered.",
  charisma: "The dangerous gift of being believed.",
  creativity: "The ability to make something that was not there before.",
  discipline: "The quiet accumulation of small, difficult choices.",
  luck: "The world's unexplained partiality.",
  leadership: "The willingness to be responsible for other people's courage.",
  magicPotential: "The depth of the well and the width of the door.",
};

export default function Character() {
  const { game, go } = useGame();
  if (!game) return null;
  const player = game.people[game.playerId];
  const age = ageOf(player, game.world.year);
  const stage = getStage(age, player.lifespan);
  const race = raceById(player.race);
  const career = careerById(player.jobId);
  const kingdom = game.world.kingdoms.find((k) => k.id === player.kingdomId) ?? game.world.kingdoms[0];
  const city = game.world.cities.find((c) => c.id === player.cityId);
  const school = player.magic.canUse ? schoolById(player.magic.school) : null;
  const personalHistory = game.history.filter((entry) => entry.personId === player.id).slice(0, 6);
  const earned = ACHIEVEMENTS.filter((a) => game.achievements.some((x) => x.id === a.id));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="The Character"
        title="The person behind the name"
        description="A life is not a ledger, but a ledger helps. Everything that has shaped you is recorded here."
        actions={
          <>
            <button className="btn btn-ghost" onClick={() => go("family")}><IconForName name="Home" size={14} /> Family register</button>
            <button className="btn btn-forest" onClick={() => go("history")}><IconForName name="ScrollText" size={14} /> Personal chronicle</button>
          </>
        }
      />

      <div className="panel-dark relative overflow-hidden p-5 sm:p-6 page-enter">
        <img src="/images/etheria-dusk.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0e1c19]/95 via-[#152823]/90 to-[#1b2e27]/65" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <PixelPortrait race={player.race} gender={player.gender} seedKey={player.id} socialClass={player.socialClass} size={112} />
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              <Pill tone="dark">{race.name}</Pill>
              <Pill tone="dark">{stage}</Pill>
              <Pill tone="dark">{player.gender} · {player.pronouns}</Pill>
              {player.titles[0] && <Pill tone="gold">{player.titles[0]}</Pill>}
            </div>
            <h2 className="heading-xl text-[#f4ecda]">{player.given} {player.family}</h2>
            <p className="mt-1 font-serif text-[15px] italic text-[#c7c9b6]">{player.personality}. {player.appearance}</p>
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
              {[
                ["Born", `${player.birthYear} AE`], ["Age", `${age} years`],
                ["Lifespan", `${player.lifespan} years`], ["Home", `${city?.name ?? kingdom.capital}`],
              ].map(([label, value]) => (
                <div key={label}><div className="label !text-[#93a194]">{label}</div><div className="mt-0.5 font-serif text-[15px] text-[#eee4d1]">{value}</div></div>
              ))}
            </div>
          </div>
          <div className="hidden w-40 flex-shrink-0 rounded-lg border border-white/10 bg-black/15 p-3 md:block">
            <div className="label !text-[#99a595]">Life lived</div>
            <div className="mt-1 flex items-baseline gap-1"><span className="font-serif text-[26px] text-[#efe5d2]">{Math.round(lifeProgress(age, player.lifespan))}</span><span className="text-[10px] text-[#9eaa9d]">%</span></div>
            <StatBar value={lifeProgress(age, player.lifespan)} className="mt-1 !bg-white/15" />
            <p className="mt-2 font-serif text-[10.5px] italic leading-snug text-[#a7b0a1]">{player.lifespan - age > 0 ? `${player.lifespan - age} years remain by the reckoning of the ${race.plural.toLowerCase()}.` : "The final pages are being written."}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr] page-enter">
        <div className="space-y-4">
          <div className="panel p-5">
            <div className="mb-4 flex items-end justify-between">
              <div><div className="eyebrow mb-1">The measure of a person</div><h3 className="heading-md">Attributes</h3></div>
              <span className="text-[9px] text-[var(--ink-faint)]">Traits and choices reshape these over a lifetime</span>
            </div>
            <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {ATTRIBUTE_ORDER.map((key) => <AttributeRow key={key} label={ATTRIBUTE_LABELS[key]} value={player.attributes[key]} hint={ATTRIBUTE_HINTS[key]} />)}
            </div>
          </div>

          <div className="panel p-5">
            <div className="eyebrow mb-1">The grain of a soul</div>
            <h3 className="heading-md mb-3">Character &amp; temperament</h3>
            <div className="flex flex-wrap gap-1.5">
              {player.traits.map((trait) => <span key={trait} className="chip chip-gold !px-2.5 !py-1 !text-[10.5px]"><IconForName name="Sparkle" size={10} /> {trait}</span>)}
            </div>
            <p className="mt-3 font-serif text-[15px] italic leading-relaxed text-[var(--ink-soft)]">“A {player.personality} {race.name.toLowerCase()}, shaped by {player.ancestry.split(".")[0].toLowerCase()}.”</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="panel-inset p-3">
                <div className="label mb-1.5">Strengths of your people</div>
                <ul className="space-y-1">{race.strengths.map((strength) => <li key={strength} className="flex items-start gap-1.5 text-[11px] text-[var(--ink-soft)]"><IconForName name="Check" size={10} className="mt-0.5 text-[var(--sage)]" /> {strength}</li>)}</ul>
              </div>
              <div className="panel-inset p-3">
                <div className="label mb-1.5">The old warnings</div>
                <ul className="space-y-1">{race.weaknesses.map((weakness) => <li key={weakness} className="flex items-start gap-1.5 text-[11px] text-[var(--ink-soft)]"><IconForName name="AlertCircle" size={10} className="mt-0.5 text-[var(--rust)]" /> {weakness}</li>)}</ul>
              </div>
            </div>
          </div>

          <div className="panel p-5">
            <div className="mb-3 flex items-center justify-between"><div><div className="eyebrow mb-1">Written in your own time</div><h3 className="heading-md">Recent personal entries</h3></div><button className="font-serif text-[11px] italic text-[var(--gold-deep)] hover:underline" onClick={() => go("history")}>All entries →</button></div>
            <div>{personalHistory.map((entry, index) => (
              <div key={entry.id} className="flex gap-3">
                <div className="flex flex-col items-center pt-1"><span className="timeline-dot" />{index < personalHistory.length - 1 && <span className="timeline-line my-1" />}</div>
                <div className="min-w-0 flex-1 pb-3">
                  <div className="font-display text-[8.5px] uppercase tracking-[0.14em] text-[var(--gold-deep)]">Year {entry.year} · {entry.kind}</div>
                  <p className="font-serif text-[15px] font-semibold leading-snug">{entry.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[var(--ink-soft)]">{entry.text}</p>
                </div>
              </div>
            ))}
            {personalHistory.length === 0 && <p className="empty-state !py-4">Your first decisions are yet to be recorded.</p>}</div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="panel p-5">
            <div className="mb-2 flex items-center justify-between"><div><div className="eyebrow mb-1">Particulars</div><h3 className="heading-md">The record</h3></div><span className="ornament">{race.sigil}</span></div>
            <div className="divide-y divide-[var(--line)]">
              <KeyValue label="Ancestry" value={race.name} icon="Dna" />
              <KeyValue label="Social class" value={player.socialClass} icon="Crown" />
              <KeyValue label="Education" value={player.education} icon="BookOpen" />
              <KeyValue label="Calling" value={career ? `${career.ranks[player.jobLevel].name}` : "None yet"} icon="Briefcase" />
              <KeyValue label="Household" value={`${player.spouseId ? `${game.people[player.spouseId]?.given ?? "—"} (spouse)` : "Unmarried"}`} icon="Heart" />
              <KeyValue label="Purse" value={displayMoney(player.wealth)} icon="Wallet" />
              <KeyValue label="Family fortune" value={displayMoney(game.family.wealth)} icon="Coins" />
              <KeyValue label="Titles" value={player.titles.length ? player.titles.join(", ") : "None recorded"} icon="Star" />
            </div>
          </div>

          <div className="panel p-5">
            <div className="mb-3 flex items-center justify-between"><div><div className="eyebrow mb-1">A quiet inheritance</div><h3 className="heading-md">Race &amp; ancestry</h3></div><span className="font-serif text-[22px] text-[var(--gold-deep)]">{race.sigil}</span></div>
            <p className="font-serif text-[14px] leading-relaxed text-[var(--ink-soft)]">{race.lore}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{race.affinities.map((affinity) => <Pill key={affinity}>{affinity.replace(/_/g, " ")} affinity</Pill>)}</div>
          </div>

          <div className="panel p-5">
            <div className="mb-3 flex items-center justify-between"><div><div className="eyebrow mb-1">The other inheritance</div><h3 className="heading-md">Magic &amp; the Veil</h3></div><IconForName name="Sparkles" size={17} className="text-[var(--gold-deep)]" /></div>
            {player.magic.canUse && school ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div><div className="font-serif text-[18px] font-semibold">{school.name} magic</div><p className="text-[10.5px] italic text-[var(--ink-faint)]">{school.whisper}</p></div>
                  <div className="font-serif text-[23px] font-semibold text-[var(--gold-deep)]">{player.magic.control}</div>
                </div>
                <div className="mt-3 space-y-2">
                  <div><div className="mb-1 flex justify-between"><span className="label !text-[8px]">Control</span><span className="text-[10px]">{player.magic.control}/100</span></div><StatBar value={player.magic.control} /></div>
                  <div><div className="mb-1 flex justify-between"><span className="label !text-[8px]">Affinity</span><span className="text-[10px]">{player.magic.affinity}/100</span></div><StatBar value={player.magic.affinity} variant="blue" /></div>
                </div>
                <p className="mt-2.5 text-[10.5px] text-[var(--ink-soft)]">{player.magic.knownSpells.length} workings known{player.magic.rareTalent ? ` · ${player.magic.rareTalent.split("—")[0]}` : ""}</p>
              </>
            ) : (
              <div><p className="font-serif text-[15px] italic text-[var(--ink-soft)]">The Veil has not answered you. {player.attributes.magicPotential >= 45 ? "Potential remains, unawakened." : "Your path lies elsewhere."}</p><div className="mt-2"><StatBar value={player.attributes.magicPotential} variant="blue" /></div></div>
            )}
            <button className="btn btn-ghost btn-sm mt-3 w-full" onClick={() => go("magic")}>Enter the arcane study <IconForName name="ArrowRight" size={12} /></button>
          </div>

          <div className="panel p-5">
            <div className="mb-3 flex items-center justify-between"><div><div className="eyebrow mb-1">Marks of the life</div><h3 className="heading-md">Distinctions</h3></div><Pill tone="gold">{earned.length}/18</Pill></div>
            {earned.slice(-4).map((achievement) => (
              <div key={achievement.id} className="flex items-center gap-2.5 border-b border-[var(--line)] py-2 last:border-0">
                <IconForName name={achievement.icon} size={14} className="text-[var(--gold-deep)]" />
                <div className="min-w-0 flex-1"><p className="truncate font-serif text-[13.5px] font-semibold">{achievement.name}</p><p className="text-[9px] text-[var(--ink-faint)]">Earned year {game.achievements.find((a) => a.id === achievement.id)?.year}</p></div>
              </div>
            ))}
            {earned.length === 0 && <p className="font-serif text-[13.5px] italic text-[var(--ink-faint)]">No distinctions yet. The ledger is patient.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
