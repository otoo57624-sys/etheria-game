import { useState } from "react";
import { useGame } from "../game/GameProvider";
import { ACHIEVEMENTS } from "../game/content/achievements";
import { IconForName, PageHeader, Pill, ProgressRing, StatBar, Tabs } from "../components/ui";

const TIER_STYLES = {
  Bronze: { border: "rgba(153,112,70,0.4)", bg: "rgba(153,112,70,0.08)", color: "#8b6645" },
  Silver: { border: "rgba(126,132,129,0.4)", bg: "rgba(126,132,129,0.08)", color: "#69746f" },
  Gold: { border: "rgba(191,160,98,0.5)", bg: "rgba(191,160,98,0.1)", color: "#94763b" },
  Mythic: { border: "rgba(120,94,140,0.45)", bg: "rgba(120,94,140,0.08)", color: "#6f5a7c" },
};

const ENDINGS = [
  { title: "The Quiet Chronicle", hint: "A life lived mostly outside the histories, and no less real for it." },
  { title: "A Name That Stays", hint: "Great reputation or a legendary title at the end of a life." },
  { title: "The Crown Remembered", hint: "Die holding a throne. Reigns outlive the person." },
  { title: "A House, Not a Life", hint: "Raise a powerful family and let the name carry what the body cannot." },
  { title: "The Last Light in the Athenaeum", hint: "Master the Veil deeply enough that spells remember you." },
  { title: "A Ledger Written in Gold", hint: "Accumulate half a fortune of gold or more." },
  { title: "The Master's Hands", hint: "Reach the higher ranks of a craft, calling, or guild." },
];

export default function Achievements() {
  const { game, go } = useGame();
  const [filter, setFilter] = useState<"all" | "unlocked" | "locked">("all");
  if (!game) return null;
  const unlockedIds = new Set(game.achievements.map((entry) => entry.id));
  const completion = Math.round((unlockedIds.size / ACHIEVEMENTS.length) * 100);
  const filtered = ACHIEVEMENTS.filter((achievement) => filter === "all" || (filter === "unlocked" ? unlockedIds.has(achievement.id) : !unlockedIds.has(achievement.id)));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Marks of a Life"
        title="What the world remembers"
        description="Not a score, but a record of the things that made a life distinct. Some marks carry to the next generation."
        actions={<><Pill tone="gold"><IconForName name="GitBranch" size={11} /> Legacy {game.family.legacyPoints} pts</Pill><Pill><IconForName name="Trophy" size={11} /> {unlockedIds.size} of {ACHIEVEMENTS.length}</Pill></>}
      />

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr] page-enter">
        <div className="panel-dark relative overflow-hidden p-5">
          <div className="stars absolute inset-0 opacity-40" />
          <div className="relative flex items-center gap-5">
            <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-full border border-[#d5be8e]/35 bg-black/20"><ProgressRing value={completion} size={66} stroke={4} label={`${completion}%`} /></div>
            <div>
              <div className="eyebrow mb-1 text-[#cdb88d]">The measure of a line</div>
              <h2 className="heading-lg text-[#f2e9d8]">{unlockedIds.size === ACHIEVEMENTS.length ? "Nothing left unmarked." : `${unlockedIds.size} distinctions written.`}</h2>
              <p className="mt-1 max-w-md font-serif text-[13px] leading-relaxed text-[#b9c4b6]">Marks stay with the family line, even when a new life begins. The world remembers deeds; a chronicle remembers names.</p>
            </div>
          </div>
        </div>
        <div className="panel p-5">
          <div className="eyebrow mb-1">The next mark</div>
          <h3 className="heading-md">{ACHIEVEMENTS.filter((a) => !unlockedIds.has(a.id))[0]?.name ?? "Every mark earned"}</h3>
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-soft)]">{ACHIEVEMENTS.filter((a) => !unlockedIds.has(a.id))[0]?.description ?? "The chronicle of house " + game.family.name + " is marked by every distinction the age can offer."}</p>
          {(() => { const next = ACHIEVEMENTS.filter((a) => !unlockedIds.has(a.id))[0]; if (!next) return null; const progress = next.progress?.(game); return progress ? <div className="mt-3"><div className="mb-1 flex justify-between text-[9.5px]"><span className="text-[var(--ink-faint)]">{progress.label}</span><span>{progress.value}/{progress.target}</span></div><StatBar value={(progress.value / progress.target) * 100} /></div> : null; })()}
          <button className="btn btn-ghost btn-sm mt-3" onClick={() => go("character")}><IconForName name="UserRound" size={12} /> Review your attributes</button>
        </div>
      </div>

      <div className="panel p-5 page-enter">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Tabs tabs={[{ id: "all", label: "All marks", count: ACHIEVEMENTS.length }, { id: "unlocked", label: "Earned", count: unlockedIds.size }, { id: "locked", label: "Still to come", count: ACHIEVEMENTS.length - unlockedIds.size }]} active={filter} onChange={setFilter} />
          <span className="text-[9.5px] text-[var(--ink-faint)]">Current generation {game.generation} · {game.achievements.filter((a) => a.year === game.world.year).length} earned this year</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((achievement) => {
            const earned = unlockedIds.has(achievement.id);
            const record = game.achievements.find((entry) => entry.id === achievement.id);
            const progress = achievement.progress?.(game);
            const style = TIER_STYLES[achievement.tier];
            return (
              <div key={achievement.id} className={`relative flex flex-col rounded-xl border p-4 ${earned ? "" : "opacity-80"}`} style={{ borderColor: earned ? style.border : "var(--line)", background: earned ? style.bg : "rgba(255,255,255,0.3)" }}>
                <div className="flex items-start justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border" style={{ borderColor: style.border, color: earned ? style.color : "var(--ink-faint)", background: earned ? "rgba(255,255,255,0.45)" : "transparent" }}>
                    <IconForName name={earned ? achievement.icon : achievement.secret ? "Lock" : achievement.icon} size={18} />
                  </span>
                  <div className="flex flex-col items-end gap-1"><span className="text-[8px] font-semibold uppercase tracking-[0.14em]" style={{ color: style.color }}>{achievement.tier}</span>{earned ? <Pill tone="gold">Earned</Pill> : <span className="text-[8px] uppercase tracking-[0.1em] text-[var(--ink-faint)]">Unearned</span>}</div>
                </div>
                <h4 className="mt-2.5 font-serif text-[17px] font-semibold leading-tight">{achievement.secret && !earned ? "A hidden distinction" : achievement.name}</h4>
                <p className="mt-1 flex-1 text-[10.5px] leading-relaxed text-[var(--ink-soft)]">{achievement.secret && !earned ? "The chronicle does not reveal this mark until it is earned." : achievement.description}</p>
                {earned ? <p className="mt-2 border-t border-[var(--line)] pt-2 text-[9px] uppercase tracking-[0.1em] text-[var(--gold-deep)]">Recorded in year {record?.year}</p> : progress ? <div className="mt-2"><div className="mb-1 flex justify-between text-[8.5px] text-[var(--ink-faint)]"><span>{progress.label}</span><span>{progress.value}/{progress.target}</span></div><StatBar value={(progress.value / progress.target) * 100} /></div> : <p className="mt-2 border-t border-[var(--line)] pt-2 text-[9px] italic text-[var(--ink-faint)]">Still unwritten.</p>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel p-5 page-enter">
        <div className="mb-3"><div className="eyebrow mb-1">The many last pages</div><h3 className="heading-md">Ways a life can end</h3><p className="mt-0.5 text-[10.5px] text-[var(--ink-faint)]">There is no single correct ending. The chronicle may close on a crown, a workshop, a quiet afternoon, or a name that outlives every witness.</p></div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {ENDINGS.map((ending) => <div key={ending.title} className={`rounded-lg border p-3 ${game.ending?.title === ending.title ? "border-[var(--gold)]/55 bg-[rgba(191,160,98,0.08)]" : "border-[var(--line)] bg-white/30"}`}><div className="flex items-center justify-between gap-2"><span className="font-serif text-[14px] font-semibold">{ending.title}</span>{game.ending?.title === ending.title && <Pill tone="gold">Reached</Pill>}</div><p className="mt-0.5 text-[10px] leading-relaxed text-[var(--ink-soft)]">{ending.hint}</p></div>)}
        </div>
      </div>
    </div>
  );
}
