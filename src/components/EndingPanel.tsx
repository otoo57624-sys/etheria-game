import { useGame } from "../game/GameProvider";
import { eligibleSuccessors } from "../game/simulation";
import { ageOf, displayMoney } from "../game/format";
import PixelPortrait from "./PixelPortrait";
import { IconForName, Pill } from "./ui";

export default function EndingPanel() {
  const { game, go, finishLegacy, beginNewLife } = useGame();
  if (!game || !game.ending) return null;
  const player = game.people[game.playerId];
  const successors = eligibleSuccessors(game);
  const kingdom = game.world.kingdoms.find((k) => k.id === player.kingdomId);

  return (
    <div className="page-enter space-y-4">
      <div className="panel-dark overflow-hidden">
        <div className="relative min-h-[240px]">
          <img src="/images/etheria-dusk.jpg" alt="" className="art absolute inset-0 opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0d1a17] via-[#12231f]/90 to-[#12231f]/30" />
          <div className="stars absolute inset-0 opacity-60" />
          <div className="relative max-w-2xl px-5 py-8 sm:px-8 sm:py-10">
            <div className="eyebrow mb-3 text-[#d3bb8b]">The Final Chapter</div>
            <h2 className="heading-xl text-[#f5ecd9]">{game.ending.title}</h2>
            <p className="mt-3 font-serif text-[17px] italic leading-relaxed text-[#d8d2be]">“{game.ending.flavor}”</p>
            <div className="mt-5 border-l-2 border-[#c5a76a]/60 pl-4">
              <p className="font-serif text-[16px] text-[#eee5d2]">{game.ending.epitaph}</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-[#a7a48e]">Year {player.deathYear} · {game.ending.age} years · {game.ending.cause}</p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-px border-t border-white/10 bg-white/10 sm:grid-cols-4">
          {[
            { label: "Life lived", value: `${game.ending.age} years`, icon: "Hourglass" },
            { label: "Final reputation", value: `${player.reputation}`, icon: "Star" },
            { label: "House legacy", value: `${game.family.legacyPoints} pts`, icon: "Home" },
            { label: "Estate passed on", value: displayMoney(Math.round(player.wealth * 0.55)), icon: "Coins" },
          ].map((stat) => (
            <div key={stat.label} className="bg-[#152621] px-5 py-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-[#a4b0a4]"><IconForName name={stat.icon} size={12} /><span className="label !text-[#9aa79b]">{stat.label}</span></div>
              <p className="font-serif text-[18px] text-[#eee6d4]">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="panel p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="eyebrow mb-1">The next chronicle</div>
              <h3 className="heading-md">Who carries the name?</h3>
            </div>
            <Pill tone="gold"><IconForName name="GitBranch" size={11} /> Generation {game.generation}</Pill>
          </div>
          {successors.length > 0 ? (
            <div className="space-y-2.5">
              {successors.map((successor) => (
                <div key={successor.id} className="flex flex-col gap-3 rounded-lg border border-[var(--line)] bg-white/45 p-3 sm:flex-row sm:items-center">
                  <PixelPortrait race={successor.race} gender={successor.gender} seedKey={successor.id} socialClass={successor.socialClass} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-[17px] font-semibold">{successor.given} {successor.family}</span>
                      <Pill>{ageOf(successor, game.world.year)} years</Pill>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--ink-soft)]">{successor.appearance} · {successor.jobId ? successor.jobId.replace(/_/g, " ") : "no calling yet"} · Reputation {successor.reputation}</p>
                  </div>
                  <button className="btn btn-gold btn-sm" onClick={() => finishLegacy(successor.id)}>Continue as {successor.given}</button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-[var(--line-dark)] bg-[rgba(191,160,98,0.06)] p-5">
              <p className="font-serif text-[18px] font-semibold text-[var(--ink)]">No eligible heir remains.</p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--ink-soft)]">Children must be at least sixteen to inherit the chronicle. The world will continue regardless — a new life can begin in {kingdom?.short}, carrying the legacy points of the house that came before.</p>
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--line)] pt-4">
            <button className="btn btn-forest" onClick={beginNewLife}><IconForName name="Sprout" size={14} /> Begin a new life in this world</button>
            <button className="btn btn-ghost" onClick={() => go("family")}><IconForName name="Home" size={14} /> Family register</button>
            <button className="btn btn-ghost" onClick={() => go("achievements")}><IconForName name="Trophy" size={14} /> Life marks</button>
          </div>
        </div>

        <div className="panel p-5">
          <div className="eyebrow mb-1">A life in numbers</div>
          <h3 className="heading-md mb-3">What remains</h3>
          <div className="space-y-2">
            {[
              ["Years lived", game.totals.yearsLived, "Hourglass"],
              ["Decisions recorded", game.totals.decisions, "ScrollText"],
              ["Expeditions taken", game.totals.expeditions, "Compass"],
              ["Spells mastered", game.totals.spellsLearned, "Sparkles"],
              ["Promotions earned", game.totals.promotions, "TrendingUp"],
              ["Children", player.childIds.length, "Users"],
              ["Achievements", game.achievements.length, "Trophy"],
            ].map(([label, value, icon]) => (
              <div key={String(label)} className="flex items-center justify-between border-b border-[var(--line)] py-1.5 last:border-0">
                <span className="flex items-center gap-2 text-[11px] text-[var(--ink-soft)]"><IconForName name={String(icon)} size={12} className="text-[var(--gold-deep)]" /> {label}</span>
                <span className="font-serif text-[15px] font-semibold">{value}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 border-t border-[var(--line)] pt-3 font-serif text-[13px] italic text-[var(--ink-faint)]">The world does not reset. Its history keeps your name, and the next chronicle begins in the world you shaped.</p>
        </div>
      </div>
    </div>
  );
}
