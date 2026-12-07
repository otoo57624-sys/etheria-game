import { useMemo, useState } from "react";
import { useGame } from "../game/GameProvider";
import { socialize } from "../game/simulation";
import { ageOf, getStage, relationWord } from "../game/format";
import PixelPortrait from "../components/PixelPortrait";
import { IconForName, PageHeader, Pill, StatBar, Tabs } from "../components/ui";
import type { Relationship } from "../game/types";

type Filter = "all" | "family" | "friends" | "rivals" | "mentors";

export default function Relationships() {
  const { game, commit } = useGame();
  const [filter, setFilter] = useState<Filter>("all");
  const [showDead, setShowDead] = useState(false);
  if (!game) return null;
  const player = game.people[game.playerId];
  const entries = useMemo(() => Object.values(player.relations)
    .map((relationship) => ({ relationship, person: game.people[relationship.personId] }))
    .filter((entry): entry is { relationship: Relationship; person: NonNullable<typeof entry.person> } => !!entry.person)
    .sort((a, b) => {
      const priority: Record<string, number> = { spouse: 0, child: 1, parent: 2, sibling: 3, friend: 4, mentor: 5, ally: 6, teacher: 7, relative: 8, rival: 9, acquaintance: 10 };
      return (priority[a.relationship.role] ?? 10) - (priority[b.relationship.role] ?? 10) || b.relationship.bond.affection - a.relationship.bond.affection;
    }), [player.relations, game.people]);

  const filtered = entries.filter(({ relationship, person }) => {
    if (!showDead && !person.alive) return false;
    const role = relationship.role;
    if (filter === "family") return ["parent", "sibling", "child", "spouse", "relative"].includes(role);
    if (filter === "friends") return ["friend", "ally", "acquaintance"].includes(role);
    if (filter === "rivals") return role === "rival";
    if (filter === "mentors") return ["mentor", "teacher"].includes(role);
    return true;
  });
  const living = entries.filter(({ person }) => person.alive);
  const visitUsed = game.actionLocks.social === game.world.year;
  const spouseEntry = entries.find(({ relationship }) => relationship.role === "spouse");
  const nearest = living.filter(({ relationship }) => relationship.role !== "rival").slice(0, 1)[0];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Bonds & Company"
        title="The people who make a life"
        description="Trust is built in ordinary hours. Devotion is not a number, but it leaves a record all the same."
        actions={<><Pill tone="gold"><IconForName name="HeartHandshake" size={11} /> {living.length} living bonds</Pill><Pill><IconForName name="Hourglass" size={11} /> {visitUsed ? "This year's visit made" : "A visit is available this year"}</Pill></>}
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr] page-enter">
        <div className="panel p-5">
          <div className="mb-3 flex items-center justify-between"><div><div className="eyebrow mb-1">Closest bond</div><h3 className="heading-md">{spouseEntry ? "Marriage & partnership" : nearest ? `In ${nearest.person.given}'s company` : "The company you keep"}</h3></div><IconForName name="Heart" size={16} className="text-[var(--gold-deep)]" /></div>
          {spouseEntry ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <PixelPortrait race={spouseEntry.person.race} gender={spouseEntry.person.gender} seedKey={spouseEntry.person.id} socialClass={spouseEntry.person.socialClass} size={62} />
              <div className="min-w-0 flex-1"><p className="font-serif text-[20px] font-semibold">{spouseEntry.person.given} {spouseEntry.person.family}</p><p className="text-[10.5px] text-[var(--ink-faint)]">Spouse · {ageOf(spouseEntry.person, game.world.year)} years · {relationWord(spouseEntry.relationship.bond.affection)}</p><div className="mt-2 flex gap-4 text-[10px] text-[var(--ink-soft)]"><span>Trust {spouseEntry.relationship.bond.trust}</span><span>Affection {spouseEntry.relationship.bond.affection}</span><span>Respect {spouseEntry.relationship.bond.respect}</span></div></div>
              <button className="btn btn-ghost btn-sm" disabled={!spouseEntry.person.alive || visitUsed} onClick={() => commit(socialize(game, spouseEntry.person.id))}><IconForName name="HeartHandshake" size={12} /> Spend the year together</button>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-[var(--line-dark)] bg-[rgba(191,160,98,0.05)] p-4"><p className="font-serif text-[17px] font-semibold">No marriage bond yet.</p><p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-soft)]">Courtships arise through events, circumstance, and the willingness to be known. A life shared is not guaranteed; it is chosen.</p></div>
          )}
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--line)] pt-3">
            <div><div className="label !text-[8px]">Family bonds</div><div className="font-serif text-[17px] font-semibold">{entries.filter(({ relationship }) => ["parent", "sibling", "child", "spouse", "relative"].includes(relationship.role)).length}</div></div>
            <div><div className="label !text-[8px]">Friends &amp; allies</div><div className="font-serif text-[17px] font-semibold">{entries.filter(({ relationship }) => ["friend", "ally"].includes(relationship.role)).length}</div></div>
            <div><div className="label !text-[8px]">Rivals</div><div className="font-serif text-[17px] font-semibold">{entries.filter(({ relationship }) => relationship.role === "rival").length}</div></div>
          </div>
        </div>
        <div className="panel p-5">
          <div className="eyebrow mb-1">The social record</div><h3 className="heading-md mb-2">How a year with someone works</h3>
          <p className="text-[11px] leading-relaxed text-[var(--ink-soft)]">You may give one year's unhurried time to a person in your circle. That visit raises affection, trust, and familiarity, and can soften old conflict. It cannot repair everything, and it does not stop the world.</p>
          <div className="mt-3 space-y-2">
            {entries.slice(0, 3).map(({ relationship, person }) => <div key={person.id} className="flex items-center gap-2 text-[10.5px]"><PixelPortrait race={person.race} gender={person.gender} seedKey={person.id} size={22} frame={false} /><span className="flex-1">{person.given}</span><span className="text-[var(--ink-faint)]">{relationWord(relationship.bond.affection)}</span></div>)}
          </div>
          <p className="mt-3 flex items-center gap-1.5 border-t border-[var(--line)] pt-3 text-[9.5px] text-[var(--ink-faint)]"><IconForName name="Info" size={10} /> Bonds can also shift through events, neglect, marriage, children, and grief.</p>
        </div>
      </div>

      <div className="panel p-5 page-enter">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Tabs<Filter> tabs={[
            { id: "all", label: "All bonds", count: entries.length },
            { id: "family", label: "Family" }, { id: "friends", label: "Friends" },
            { id: "rivals", label: "Rivals" }, { id: "mentors", label: "Mentors" },
          ]} active={filter} onChange={setFilter} />
          <button className={`btn btn-sm ${showDead ? "btn-forest" : "btn-ghost"}`} onClick={() => setShowDead((value) => !value)}><IconForName name="Skull" size={12} /> {showDead ? "Hide the departed" : "Show the departed"}</button>
        </div>
        {filtered.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map(({ relationship, person }) => {
              const age = ageOf(person, game.world.year);
              const bondAverage = Math.round((relationship.bond.trust + relationship.bond.affection + relationship.bond.respect) / 3);
              return (
                <div key={person.id} className={`lift rounded-xl border bg-[rgba(255,255,255,0.38)] p-4 ${person.alive ? "border-[var(--line)]" : "border-dashed border-[var(--line-dark)] opacity-65"}`}>
                  <div className="flex items-start gap-3">
                    <PixelPortrait race={person.race} gender={person.gender} seedKey={person.id} socialClass={person.socialClass} size={48} frame={person.alive} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1"><p className="truncate font-serif text-[16.5px] font-semibold leading-tight">{person.given} {person.family}</p><span className="chip !px-1.5 !py-0.5 !text-[8.5px] capitalize">{relationship.role}</span></div>
                      <p className="text-[9.5px] capitalize text-[var(--ink-faint)]">{person.race.replace(/_/g, " ")} · {person.alive ? `${age} years · ${getStage(age, person.lifespan)}` : `died ${person.deathYear}`}</p>
                      <p className="mt-1 line-clamp-2 font-serif text-[11.5px] italic leading-snug text-[var(--ink-soft)]">{relationship.note || person.personality}</p>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1.5">
                    {([["Trust", relationship.bond.trust, "gold"], ["Affection", relationship.bond.affection, "green"], ["Respect", relationship.bond.respect, "blue"], ["Unresolved conflict", relationship.bond.conflict, "rust"]] as const).map(([label, value, variant]) => (
                      <div key={label} className="flex items-center gap-2"><span className="w-[100px] text-[8.5px] text-[var(--ink-faint)]">{label}</span><StatBar value={value} variant={variant} className="flex-1" /><span className="w-5 text-right text-[8.5px] tabular-nums text-[var(--ink-faint)]">{value}</span></div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[var(--line)] pt-2.5">
                    <span className="font-serif text-[11px] italic text-[var(--ink-faint)]">{relationWord(bondAverage)} · familiar {relationship.bond.familiarity}</span>
                    <button className="btn btn-ghost btn-sm" disabled={!person.alive || visitUsed} onClick={() => commit(socialize(game, person.id))}>{person.alive ? (visitUsed ? "Year's visit made" : "Spend time") : "Remembered"}</button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state"><IconForName name="HeartHandshake" size={26} className="mx-auto mb-2 text-[var(--gold-deep)]" /><p className="font-serif text-[19px] font-semibold">No bonds in this chapter yet.</p><p className="mt-1 text-[11px]">{{ all: "Your circle grows through events and decisions.", family: "You may be the first branch of this family.", friends: "Friendships appear through choices and the passage of years.", rivals: "No lasting rival has been made. That can change.", mentors: "A mentor may yet see something in you." }[filter]}</p></div>
        )}
      </div>
    </div>
  );
}
