import { useState } from "react";
import { useGame } from "../game/GameProvider";
import { CAREERS, EDUCATIONS, careerById } from "../game/content/careers";
import { changeCareer, petitionPromotion, takeEducation, validateCareer } from "../game/simulation";
import { ageOf, displayMoney } from "../game/format";
import { IconForName, PageHeader, Pill, StatBar } from "../components/ui";

const CATEGORIES = ["All", "Craft", "Commerce", "Arcane", "Martial", "Learning", "Faith", "Wilds", "Nobility", "Underworld"] as const;

export default function Career() {
  const { game, commit } = useGame();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  if (!game) return null;
  const player = game.people[game.playerId];
  const age = ageOf(player, game.world.year);
  const career = careerById(player.jobId);
  const rank = career?.ranks[Math.min(player.jobLevel, career.ranks.length - 1)];
  const petitionUsed = game.actionLocks.petition === game.world.year;
  const nextThreshold = 90 + player.jobLevel * 110;
  const filtered = CAREERS.filter((entry) => category === "All" || entry.category === category);
  const availableCount = CAREERS.filter((entry) => !validateCareer(game, player, entry, age)).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="A Calling"
        title={career ? rank?.name ?? career.name : "What will you do with your years?"}
        description={career ? `${career.description} Your present standing in the ${career.name.toLowerCase()}'s calling.` : "A trade is not merely a wage. It is the shape your days take, the people who know your name, and the work the world will remember you by."}
        actions={<><Pill tone="gold"><IconForName name="Wallet" size={11} /> {displayMoney(player.wealth)}</Pill><Pill><IconForName name="TrendingUp" size={11} /> Reputation {player.reputation}</Pill></>}
      />

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr] page-enter">
        <div className="panel p-5">
          {career && rank ? (
            <>
              <div className="flex items-start gap-4">
                <span className="flex h-14 w-14 items-center justify-center rounded-xl border border-[var(--gold)]/35 bg-[rgba(191,160,98,0.1)] text-[var(--gold-deep)]"><IconForName name={career.icon} size={25} /></span>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap gap-1.5"><Pill tone="gold">{career.category}</Pill><Pill>{career.name}</Pill></div>
                  <h2 className="heading-lg">{rank.name}</h2>
                  <p className="mt-0.5 text-[11px] text-[var(--ink-faint)]">Annual wage {displayMoney(rank.salary)} · {career.ranks.length} ranks to a calling's summit</p>
                </div>
              </div>
              <div className="mt-5">
                <div className="mb-1.5 flex items-end justify-between"><span className="label">Advancement</span><span className="font-serif text-[11px] italic text-[var(--ink-faint)]">{player.jobXp}/{nextThreshold} toward the next rank</span></div>
                <StatBar value={(player.jobXp / nextThreshold) * 100} />
                <div className="mt-2 flex justify-between">{career.ranks.map((entry, index) => <div key={entry.name} className="flex flex-col items-center gap-1" title={entry.name}><span className={`h-2 w-2 rounded-full ${index <= player.jobLevel ? "bg-[var(--gold)]" : "bg-[var(--line-dark)]"}`} /><span className={`hidden text-[8px] sm:block ${index === player.jobLevel ? "font-semibold text-[var(--ink)]" : "text-[var(--ink-faint)]"}`}>{index === player.jobLevel ? "You" : index + 1}</span></div>)}</div>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[["Wage", displayMoney(rank.salary)], ["Experience", `${player.jobXp}`], ["Education", player.education], ["Since age", `${Math.max(0, Math.min(age, 18))}`]].map(([label, value]) => (
                  <div key={label} className="panel-inset px-3 py-2"><div className="label !text-[8px]">{label}</div><div className="mt-0.5 truncate font-serif text-[14px] font-semibold">{value}</div></div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--line)] pt-4">
                <button className="btn btn-gold" disabled={petitionUsed || player.jobLevel >= career.ranks.length - 1} onClick={() => commit(petitionPromotion(game))}>
                  <IconForName name="TrendingUp" size={14} /> Petition for advancement
                </button>
                <span className="text-[9.5px] text-[var(--ink-faint)]">{petitionUsed ? "You have already made your case this year." : player.jobLevel >= career.ranks.length - 1 ? "You already hold the highest rank." : "Requires an audience with the guild or your superior. One petition per year."}</span>
              </div>
            </>
          ) : (
            <div>
              <div className="flex items-start gap-4">
                <span className="flex h-14 w-14 items-center justify-center rounded-xl border border-[var(--line-dark)] bg-[rgba(191,160,98,0.07)] text-[var(--gold-deep)]"><IconForName name="Compass" size={25} /></span>
                <div><div className="eyebrow mb-1">No calling taken</div><h2 className="heading-lg">Your hands are still unclaimed.</h2><p className="mt-1 max-w-lg text-[11.5px] leading-relaxed text-[var(--ink-soft)]">{age < 14 ? "Childhood has its own work — lessons, chores, and the long business of becoming. A formal calling waits until you are at least fourteen." : "Below are the callings open to you. Requirements are not suggestions; they are the shape of opportunity. Education, attributes, reputation, and magic all decide which doors open."}</p></div>
              </div>
              <div className="mt-4 rounded-lg border border-dashed border-[var(--line-dark)] bg-[rgba(191,160,98,0.05)] p-3 text-[11px] text-[var(--ink-soft)]"><IconForName name="Info" size={12} className="mr-1 inline text-[var(--gold-deep)]" /> You may take up available callings at any time. Your first rank begins at apprentice level, with a corresponding wage.</div>
            </div>
          )}
        </div>

        <div className="panel p-5">
          <div className="mb-3 flex items-center justify-between"><div><div className="eyebrow mb-1">Education</div><h3 className="heading-md">{player.education}</h3></div><IconForName name="BookOpen" size={17} className="text-[var(--gold-deep)]" /></div>
          <p className="text-[11px] leading-relaxed text-[var(--ink-soft)]">Schooling and apprenticeship shape what a person is allowed to attempt. Further study can be taken at a price, then it is part of your record for good.</p>
          <div className="mt-3 space-y-1.5">
            {EDUCATIONS.slice(0, 5).map((education) => {
              const current = education.name === player.education;
              const completed = !!game.flags[`edu_${education.id}`];
              return (
                <div key={education.id} className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 ${current ? "border-[var(--gold)]/45 bg-[rgba(191,160,98,0.08)]" : "border-[var(--line)] bg-white/35"}`}>
                  <div className="min-w-0"><p className="truncate font-serif text-[13px] font-semibold">{education.name}</p><p className="text-[9px] text-[var(--ink-faint)]">{education.tuition === 0 ? "No tuition" : displayMoney(education.tuition)} · {Object.keys(education.boosts).slice(0, 2).join(", ")}</p></div>
                  <button className="btn btn-ghost btn-sm" disabled={current || completed || player.wealth < education.tuition} onClick={() => commit(takeEducation(game, education.id))}>{current ? "Current" : completed ? "Studied" : "Enrol"}</button>
                </div>
              );
            })}
          </div>
          <details className="mt-2"><summary className="cursor-pointer text-[10px] font-medium text-[var(--gold-deep)]">All schooling paths</summary><div className="mt-2 space-y-1">{EDUCATIONS.slice(5).map((education) => <button key={education.id} className="flex w-full items-center justify-between rounded-md border border-[var(--line)] px-2 py-1.5 text-left text-[10px] hover:bg-white/60" disabled={!!game.flags[`edu_${education.id}`] || player.wealth < education.tuition} onClick={() => commit(takeEducation(game, education.id))}><span>{education.name}</span><span className="text-[var(--ink-faint)]">{game.flags[`edu_${education.id}`] ? "studied" : education.tuition ? displayMoney(education.tuition) : "free"}</span></button>)}</div></details>
        </div>
      </div>

      <div className="panel p-5 page-enter">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div><div className="eyebrow mb-1">The world of work</div><h3 className="heading-lg">Callings of the realm</h3><p className="mt-0.5 text-[10.5px] text-[var(--ink-faint)]"><span className="font-medium text-[var(--sage)]">{availableCount} callings</span> currently meet your circumstances. Each has its own ranks, wages, and expectations.</p></div>
          <div className="flex gap-1.5 rounded-lg border border-[var(--line)] bg-[rgba(255,255,255,0.35)] p-1">
            <select className="select !w-auto !border-0 !bg-transparent !py-1.5 !pl-2 !pr-7 !text-[11px] !shadow-none" value={category} onChange={(event) => setCategory(event.target.value as (typeof CATEGORIES)[number])} aria-label="Career category">
              {CATEGORIES.map((entry) => <option key={entry}>{entry}</option>)}
            </select>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((entry) => {
            const problem = validateCareer(game, player, entry, age);
            const isCurrent = player.jobId === entry.id;
            return (
              <div key={entry.id} className={`lift flex flex-col rounded-xl border bg-[rgba(255,255,255,0.38)] p-4 ${isCurrent ? "border-[var(--gold)]/50" : "border-[var(--line)]"}`}>
                <div className="flex items-start justify-between gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--line)] bg-[rgba(191,160,98,0.08)] text-[var(--gold-deep)]"><IconForName name={entry.icon} size={17} /></span>
                  <div className="flex flex-wrap justify-end gap-1">{isCurrent && <Pill tone="gold">Current</Pill>}<Pill>{entry.category}</Pill></div>
                </div>
                <h4 className="mt-2.5 font-serif text-[18px] font-semibold">{entry.name}</h4>
                <p className="mt-1 flex-1 text-[10.5px] leading-relaxed text-[var(--ink-soft)]">{entry.description}</p>
                <div className="mt-2.5 flex items-center justify-between border-t border-[var(--line)] pt-2 text-[9.5px]">
                  <span className="text-[var(--ink-faint)]">First rank: {entry.ranks[0].name}</span>
                  <span className="font-serif font-semibold text-[var(--ink)]">{displayMoney(entry.ranks[0].salary)}/yr</span>
                </div>
                <div className="mt-2 min-h-[16px] text-[9px] leading-relaxed">
                  {problem ? <span className="flex items-start gap-1 text-[var(--ink-faint)]"><IconForName name="Lock" size={9} className="mt-0.5 flex-shrink-0" /> {problem}</span> : <span className="flex items-center gap-1 text-[var(--sage)]"><IconForName name="Check" size={9} /> Requirements met</span>}
                </div>
                <button className={`btn btn-sm mt-2 w-full ${isCurrent ? "btn-ghost" : "btn-forest"}`} disabled={!!problem || isCurrent} onClick={() => commit(changeCareer(game, entry.id))}>{isCurrent ? "Present calling" : "Take up this calling"}</button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
