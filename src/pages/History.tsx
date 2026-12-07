import { useMemo, useState } from "react";
import { useGame } from "../game/GameProvider";
import { IconForName, PageHeader, Pill } from "../components/ui";
import type { HistoryEntry } from "../game/types";

type Filter = "all" | "personal" | "realm" | "world" | "magic" | "legacy";

const KIND_META: Record<HistoryEntry["kind"], { label: string; icon: string }> = {
  life: { label: "Life", icon: "Feather" }, family: { label: "Family", icon: "Home" },
  magic: { label: "Magic", icon: "Sparkles" }, discovery: { label: "Discovery", icon: "Compass" },
  war: { label: "War", icon: "Swords" }, politics: { label: "Politics", icon: "Crown" },
  realm: { label: "Realm", icon: "Castle" }, world: { label: "World", icon: "Moon" },
  legacy: { label: "Legacy", icon: "Star" }, history: { label: "History", icon: "ScrollText" },
};

const matches = (entry: HistoryEntry, filter: Filter, playerId: string) => {
  if (filter === "all") return true;
  if (filter === "personal") return entry.personId === playerId || ["life", "family"].includes(entry.kind);
  if (filter === "magic") return entry.kind === "magic" || entry.kind === "discovery";
  if (filter === "legacy") return entry.kind === "legacy" || (entry.personId === playerId && entry.importance >= 2);
  if (filter === "world") return ["world", "war", "discovery"].includes(entry.kind);
  return ["realm", "politics"].includes(entry.kind);
};

export default function History() {
  const { game, go } = useGame();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(50);
  if (!game) return null;
  const player = game.people[game.playerId];
  const filtered = useMemo(() => game.history
    .filter((entry) => matches(entry, filter, game.playerId))
    .filter((entry) => search.trim().length === 0 || `${entry.title} ${entry.text} ${entry.kind}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.year - a.year), [game.history, game.playerId, filter, search]);
  const visible = filtered.slice(0, limit);
  const worldEvents = game.history.filter((entry) => ["world", "politics", "war"].includes(entry.kind)).length;
  const personalEvents = game.history.filter((entry) => entry.personId === player.id).length;
  const mostImportant = [...game.history].sort((a, b) => b.importance - a.importance)[0];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="The Chronicle"
        title="A history of lives, crowns, and weather"
        description="The permanent record of your line and the world that carried it. Nothing here is reset by a new life."
        actions={<><Pill tone="gold"><IconForName name="ScrollText" size={11} /> {game.history.length} entries</Pill><Pill>Year {game.world.year}</Pill></>}
      />

      <div className="panel-dark relative overflow-hidden p-5 page-enter">
        <div className="stars absolute inset-0 opacity-40" />
        <div className="relative grid gap-5 sm:grid-cols-[1.4fr_1fr]">
          <div>
            <div className="eyebrow mb-1 text-[#d4be8f]">The present age</div>
            <h2 className="heading-lg text-[#f2e9d8]">{game.world.era}</h2>
            <p className="mt-2 max-w-xl font-serif text-[14px] leading-relaxed text-[#c4cbb9]">The world is in its {game.world.year - 1}th recorded year of this era. Your line has contributed {personalEvents} entries to its ledger. Beyond your family, the crowns have written their own account: succession, scandal, harvest, and the slow arithmetic of the eastern silence.</p>
            <div className="mt-3 flex flex-wrap gap-2"><Pill tone="dark"><IconForName name="Users" size={10} /> {personalEvents} personal entries</Pill><Pill tone="dark"><IconForName name="Castle" size={10} /> {worldEvents} realm events</Pill><Pill tone="dark"><IconForName name="Crown" size={10} /> Generation {game.generation}</Pill></div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/20 p-3.5">
            <div className="label mb-1 !text-[#a5b0a2]">Most significant entry</div>
            {mostImportant ? <><p className="font-serif text-[16px] font-semibold text-[#f0e7d5]">{mostImportant.title}</p><p className="mt-1 line-clamp-3 text-[10.5px] leading-relaxed text-[#bcc5b7]">{mostImportant.text}</p><p className="mt-2 font-display text-[8px] uppercase tracking-[0.14em] text-[#c9b482]">Year {mostImportant.year} · {KIND_META[mostImportant.kind].label}</p></> : <p className="text-[11px] text-[#b8c2b3]">The first entry is yet to be written.</p>}
          </div>
        </div>
      </div>

      <div className="panel p-5 page-enter">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-1">
            {([["all", "All"], ["personal", "My Life"], ["realm", "Realm"], ["world", "World"], ["magic", "Arcana"], ["legacy", "Legacy"]] as [Filter, string][]).map(([id, label]) => <button key={id} onClick={() => { setFilter(id); setLimit(50); }} className={`tab-pill ${filter === id ? "active" : ""}`}>{label}</button>)}
          </div>
          <div className="relative sm:w-64">
            <IconForName name="Search" size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-faint)]" />
            <input className="input !py-2 !pl-8 !text-[11px]" placeholder="Search the chronicle…" value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search chronicle" />
          </div>
        </div>

        <div className="mb-3 flex items-center justify-between text-[9.5px] text-[var(--ink-faint)]"><span>{filtered.length} entries found</span><span>Showing {Math.min(limit, filtered.length)} · newest first</span></div>
        {visible.length > 0 ? (
          <div>
            {visible.map((entry, index) => {
              const meta = KIND_META[entry.kind];
              const showYear = index === 0 || visible[index - 1].year !== entry.year;
              return (
                <div key={entry.id} className={`flex gap-3 ${showYear ? "mt-4 first:mt-0" : ""}`}>
                  <div className="w-10 flex-shrink-0 pt-0.5 text-right">
                    {showYear && <span className="font-display text-[10px] font-semibold tracking-[0.04em] text-[var(--gold-deep)]">{entry.year}</span>}
                  </div>
                  <div className="flex flex-col items-center pt-1"><span className={`timeline-dot ${entry.importance === 3 ? "!h-2 !w-2 !bg-[var(--gold-deep)]" : ""}`} />{index < visible.length - 1 && <span className="timeline-line my-1" />}</div>
                  <div className="min-w-0 flex-1 pb-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="chip !px-1.5 !py-0.5 !text-[8px]"><IconForName name={meta.icon} size={9} /> {meta.label}</span>
                      {entry.personId === player.id && <span className="text-[8px] uppercase tracking-[0.1em] text-[var(--gold-deep)]">Your life</span>}
                      {entry.importance === 3 && <IconForName name="Star" size={9} className="text-[var(--gold-deep)]" />}
                      {Array.from({ length: entry.importance }).map((_, starIndex) => <span key={starIndex} className="h-1 w-1 rounded-full bg-[var(--gold)]" />)}
                    </div>
                    <p className="mt-1 font-serif text-[16.5px] font-semibold leading-snug text-[var(--ink)]">{entry.title}</p>
                    <p className="mt-0.5 max-w-3xl text-[11.5px] leading-relaxed text-[var(--ink-soft)]">{entry.text}</p>
                  </div>
                </div>
              );
            })}
            {filtered.length > limit && <div className="mt-2 flex justify-center"><button className="btn btn-ghost" onClick={() => setLimit((value) => value + 60)}>Read earlier entries <IconForName name="ChevronDown" size={13} /></button></div>}
          </div>
        ) : (
          <div className="empty-state"><IconForName name="ScrollText" size={25} className="mx-auto mb-2 text-[var(--gold-deep)]" /><p className="font-serif text-[18px] font-semibold">No entry matches that reading.</p><p className="mt-1 text-[11px]">Clear the search or choose another chapter of the record.</p></div>
        )}
      </div>

      <div className="flex flex-col items-center justify-between gap-2 border-t border-[var(--line)] py-4 text-[9.5px] text-[var(--ink-faint)] sm:flex-row page-enter">
        <span>The chronicle is permanent. Even a new life begins in the world the last one made.</span>
        <button className="font-serif text-[11px] italic text-[var(--gold-deep)] hover:underline" onClick={() => go("achievements")}>See what this line has earned →</button>
      </div>
    </div>
  );
}
