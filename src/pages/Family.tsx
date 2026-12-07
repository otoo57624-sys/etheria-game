import { useGame } from "../game/GameProvider";
import { eligibleSuccessors } from "../game/simulation";
import { ageOf, displayMoney, getStage } from "../game/format";
import PixelPortrait from "../components/PixelPortrait";
import { IconForName, PageHeader, Pill, StatBar } from "../components/ui";
import type { Person, RelationRole } from "../game/types";

function PersonCard({ person, game, role, compact = false }: { person: Person; game: NonNullable<ReturnType<typeof useGame>["game"]>; role: string; compact?: boolean }) {
  const age = ageOf(person, game.world.year);
  const career = person.jobId ? person.jobId.replace(/_/g, " ") : "No calling yet";
  return (
    <div className={`rounded-lg border ${person.alive ? "border-[var(--line)]" : "border-dashed border-[var(--line-dark)] opacity-65"} bg-white/45 p-3`}>
      <div className="flex items-center gap-2.5">
        <PixelPortrait race={person.race} gender={person.gender} seedKey={person.id} socialClass={person.socialClass} size={compact ? 34 : 41} frame={person.alive} />
        <div className="min-w-0">
          <p className="truncate font-serif text-[14.5px] font-semibold leading-tight">{person.given} {person.family}</p>
          <p className="text-[9.5px] capitalize text-[var(--ink-faint)]">{role} · {person.alive ? `${age} years` : `died ${person.deathYear}`}</p>
          {!compact && <p className="mt-0.5 truncate text-[9px] capitalize text-[var(--ink-soft)]">{career} · {person.socialClass}</p>}
        </div>
      </div>
      {!compact && <div className="mt-2"><StatBar value={person.health} variant={person.health > 60 ? "green" : "rust"} /><div className="mt-1 flex justify-between text-[8px] text-[var(--ink-faint)]"><span>{getStage(age, person.lifespan)}</span><span>{person.alive ? `${person.reputation} renown` : "the register is closed"}</span></div></div>}
    </div>
  );
}

export default function Family() {
  const { game, go, finishLegacy, beginNewLife } = useGame();
  if (!game) return null;
  const player = game.people[game.playerId];
  const parents = player.parentIds.map((id) => game.people[id]).filter(Boolean);
  const siblings = player.siblingIds.map((id) => game.people[id]).filter(Boolean);
  const children = player.childIds.map((id) => game.people[id]).filter(Boolean);
  const spouse = player.spouseId ? game.people[player.spouseId] : undefined;
  const heirs = eligibleSuccessors(game);
  const kingdom = game.world.kingdoms.find((k) => k.id === game.family.seatKingdomId);
  const allHouse = Object.values(game.people).filter((person) => person.family === game.family.name);
  void beginNewLife;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="The Family"
        title={game.family.name}
        description={`“${game.family.motto}” — the words the house keeps, whether or not it lives up to them.`}
        actions={<><button className="btn btn-ghost" onClick={() => go("relationships")}><IconForName name="HeartHandshake" size={14} /> Your circle</button><button className="btn btn-forest" onClick={() => go("character")}><IconForName name="UserRound" size={14} /> Your record</button></>}
      />

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr] page-enter">
        <div className="panel relative overflow-hidden p-5 sm:p-6">
          <div className="absolute -right-8 -top-8 font-serif text-[150px] leading-none text-[rgba(191,160,98,0.09)]">{game.family.crest}</div>
          <div className="relative">
            <div className="mb-4 flex flex-wrap items-center gap-2"><Pill tone="gold"><IconForName name="Home" size={11} /> Generation {game.generation}</Pill><Pill>Founded {game.family.founded} AE</Pill><Pill>{game.family.ancestry}</Pill></div>
            <h2 className="heading-xl">House {game.family.name}</h2>
            <p className="mt-1 font-serif text-[16px] italic text-[var(--ink-soft)]">“{game.family.motto}”</p>
            <p className="mt-3 max-w-xl text-[12px] leading-relaxed text-[var(--ink-soft)]">Seated in {kingdom?.name ?? "a realm"}. A house is not its crest or its coin, though both help. It is the accumulated choices of everyone who agreed to carry the name.</p>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["Standing", `${game.family.reputation}`], ["Fortune", displayMoney(game.family.wealth)],
                ["Legacy", `${game.family.legacyPoints} pts`], ["Names", `${allHouse.length}`],
              ].map(([label, value]) => <div key={label} className="panel-inset px-3 py-2"><div className="label !text-[8px]">{label}</div><div className="mt-0.5 font-serif text-[17px] font-semibold">{value}</div></div>)}
            </div>
          </div>
        </div>
        <div className="panel p-5">
          <div className="mb-3 flex items-center justify-between"><div><div className="eyebrow mb-1">Succession</div><h3 className="heading-md">Heirs of the chronicle</h3></div><IconForName name="GitBranch" size={16} className="text-[var(--gold-deep)]" /></div>
          {heirs.length > 0 ? (
            <div className="space-y-2">
              {heirs.map((heir) => (
                <div key={heir.id} className="flex items-center gap-3 rounded-lg border border-[var(--gold)]/25 bg-[rgba(191,160,98,0.06)] p-2.5">
                  <PixelPortrait race={heir.race} gender={heir.gender} seedKey={heir.id} socialClass={heir.socialClass} size={34} frame={false} />
                  <div className="min-w-0 flex-1"><p className="truncate font-serif text-[14px] font-semibold">{heir.given} {heir.family}</p><p className="text-[9.5px] text-[var(--ink-faint)]">{ageOf(heir, game.world.year)} years · {heir.traits.slice(0, 2).join(", ")}</p></div>
                  {game.status === "ended" ? <button className="btn btn-gold btn-sm" onClick={() => finishLegacy(heir.id)}>Continue</button> : <Pill>In line</Pill>}
                </div>
              ))}
            </div>
          ) : (
            <p className="py-3 font-serif text-[14px] italic text-[var(--ink-faint)]">{game.status === "ended" ? "No heir of age remains. A new life can still begin in this world." : game.generation === 1 ? "No children yet. The future is still a rumor." : "No eligible heirs. Time will have to decide."}</p>
          )}
          {game.status === "ended" && heirs.length === 0 && <button className="btn btn-forest btn-sm mt-2 w-full" onClick={beginNewLife}>Begin a new life in this world</button>}
          <p className="mt-3 border-t border-[var(--line)] pt-3 text-[10px] leading-relaxed text-[var(--ink-faint)]">Children must be at least sixteen to inherit the chronicle. The family fortune passes with the name; the world keeps all of its history.</p>
        </div>
      </div>

      <div className="panel p-5 page-enter">
        <div className="mb-4 flex items-end justify-between"><div><div className="eyebrow mb-1">The household tree</div><h3 className="heading-md">Where you stand</h3></div><span className="text-[9.5px] text-[var(--ink-faint)]">Living names in gold</span></div>
        <div className="space-y-4">
          <div>
            <div className="label mb-2">The elder generation</div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{parents.length ? parents.map((parent) => <PersonCard key={parent.id} person={parent} game={game} role={parent.gender === "Woman" ? "mother" : parent.gender === "Man" ? "father" : "parent"} />) : <p className="text-[11px] italic text-[var(--ink-faint)]">No parents remain in the register.</p>}</div>
          </div>
          <div className="gold-rule"><span className="font-serif text-[13px] italic text-[var(--gold-deep)]">your generation</span></div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border-2 border-[var(--gold)]/55 bg-[rgba(191,160,98,0.09)] p-3">
              <div className="mb-2 flex items-center justify-between"><span className="label !text-[var(--gold-deep)]">You</span><IconForName name="Star" size={11} className="text-[var(--gold-deep)]" /></div>
              <div className="flex items-center gap-2.5"><PixelPortrait race={player.race} gender={player.gender} seedKey={player.id} size={41} socialClass={player.socialClass} /><div><p className="font-serif text-[14.5px] font-semibold">{player.given} {player.family}</p><p className="text-[9.5px] text-[var(--ink-faint)]">{ageOf(player, game.world.year)} years · {getStage(ageOf(player, game.world.year), player.lifespan)}</p></div></div>
            </div>
            {spouse && <PersonCard person={spouse} game={game} role="spouse" />}
            {siblings.map((sibling) => <PersonCard key={sibling.id} person={sibling} game={game} role="sibling" />)}
            {!spouse && siblings.length === 0 && <p className="text-[11px] italic text-[var(--ink-faint)]">No spouse or siblings recorded.</p>}
          </div>
          <div className="gold-rule"><span className="font-serif text-[13px] italic text-[var(--gold-deep)]">the next generation</span></div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {children.length ? children.map((child) => <PersonCard key={child.id} person={child} game={game} role={child.gender === "Woman" ? "daughter" : child.gender === "Man" ? "son" : "child"} />) : <p className="text-[11px] italic text-[var(--ink-faint)]">No children yet. The next branch has not grown.</p>}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr] page-enter">
        <div className="panel p-5">
          <div className="eyebrow mb-1">Generations</div>
          <h3 className="heading-md mb-3">The family register</h3>
          <div>{game.family.records.map((record, index) => (
            <div key={`${record.generation}-${index}`} className="flex gap-3"><div className="flex flex-col items-center pt-1"><span className="timeline-dot" />{index < game.family.records.length - 1 && <span className="timeline-line my-1" />}</div><div className="flex-1 pb-3"><div className="flex flex-wrap items-center gap-2"><span className="font-serif text-[15px] font-semibold">{record.name}</span><Pill>Gen {record.generation}</Pill></div><p className="text-[9.5px] text-[var(--ink-faint)]">{record.born}{record.died ? ` – ${record.died}` : ""} · {record.note}</p></div></div>
          ))}</div>
        </div>
        <div className="panel p-5">
          <div className="eyebrow mb-1">All remembered names</div>
          <h3 className="heading-md mb-3">The house ledger</h3>
          <div className="scroll-thin max-h-[260px] space-y-1 overflow-y-auto pr-1">
            {allHouse.map((member) => {
              const relation = Object.values(player.relations).find((r) => r.personId === member.id);
              const role: RelationRole | "self" = member.id === player.id ? "self" : relation?.role ?? "relative";
              return <div key={member.id} className="flex items-center justify-between gap-2 rounded-md border-b border-[var(--line)] px-1 py-1.5 text-[11px] last:border-0"><span className="flex items-center gap-2"><span className={`h-1.5 w-1.5 rounded-full ${member.alive ? "bg-[var(--sage)]" : "bg-[var(--line-dark)]"}`} /> <span className="font-medium">{member.given} {member.family}</span></span><span className="text-[9px] capitalize text-[var(--ink-faint)]">{role} · {member.alive ? ageOf(member, game.world.year) : "deceased"}</span></div>;
            })}
          </div>
          <button className="btn btn-ghost btn-sm mt-3 w-full" onClick={() => go("history")}><IconForName name="ScrollText" size={12} /> Read the family chronicle</button>
        </div>
      </div>
    </div>
  );
}
