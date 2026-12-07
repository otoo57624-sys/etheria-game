import { useMemo } from "react";
import { useGame } from "../game/GameProvider";
import { EVENTS } from "../game/content/events";
import { availableChoices, formatTokens, successChance } from "../game/simulation";
import { ageOf, displayMoney } from "../game/format";
import PixelPortrait from "./PixelPortrait";
import { IconForName, Modal, Pill } from "./ui";

const CATEGORY_LABEL: Record<string, string> = {
  Birth: "A life begins", Childhood: "The early years", Education: "Learning", Friendship: "Bonds",
  Family: "Family", Romance: "The heart", Career: "A calling", Magic: "The Veil",
  Adventure: "The road", Politics: "The realm", Faith: "Faith", Wealth: "A matter of coin",
  History: "The world turns", "Old Age": "The later years", Legacy: "Legacy", Discovery: "Discovery",
};

function unavailableReason(choice: import("../game/types").EventChoice, game: import("../game/types").GameState): string | null {
  const r = choice.requires;
  if (!r) return null;
  const player = game.people[game.playerId];
  if (r.canUseMagic && !player.magic.canUse) return "Requires an open connection to the Veil";
  if (r.minWealth !== undefined && player.wealth < r.minWealth) return `Requires a purse of ${displayMoney(r.minWealth)}`;
  if (r.married && !player.spouseId) return "Requires a spouse";
  if (r.minReputation !== undefined && player.reputation < r.minReputation) return `Requires reputation ${r.minReputation}`;
  if (r.minAge !== undefined && ageOf(player, game.world.year) < r.minAge) return `Requires age ${r.minAge}`;
  if (r.trait && !player.traits.includes(r.trait)) return `Requires the ${r.trait} trait`;
  if (r.hasEducation && player.education !== r.hasEducation) return `Requires ${r.hasEducation}`;
  return null;
}

export default function EventModal() {
  const { game, eventOpen, setEventOpen, choose } = useGame();
  const template = useMemo(
    () => (game?.activeEvent ? EVENTS.find((event) => event.id === game.activeEvent?.templateId) : undefined),
    [game?.activeEvent],
  );
  if (!game || !template || !eventOpen) return null;
  const player = game.people[game.playerId];
  const available = availableChoices(game, template);
  const image = ["Magic"].includes(template.category) ? "/images/arcane-athenaeum.jpg" : "/images/etheria-dusk.jpg";
  const isFinalEvent = game.status === "ended";

  return (
    <Modal open={eventOpen} onClose={() => setEventOpen(false)} labelledBy="event-title">
      <div className="event-shell scroll-thin">
        <div className="relative h-[148px] overflow-hidden sm:h-[172px]">
          <img src={image} alt="" className="art" style={{ objectPosition: template.category === "Magic" ? "center 42%" : "center 58%" }} />
          <div className="art-overlay absolute inset-0" />
          <div className="stars absolute inset-0 opacity-60" />
          <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4 sm:p-5">
            <div className="flex items-center gap-2 rounded-full border border-white/20 bg-black/25 px-3 py-1.5 backdrop-blur-sm">
              <IconForName name={template.icon} size={13} className="text-[#e8d4a3]" />
              <span className="font-display text-[9px] uppercase tracking-[0.18em] text-[#e9dfc8]">{CATEGORY_LABEL[template.category] ?? template.category}</span>
            </div>
            <button className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/25 text-white/85 transition hover:bg-black/50" onClick={() => setEventOpen(false)} aria-label="Close event">
              <IconForName name="X" size={15} />
            </button>
          </div>
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
            <p className="font-serif text-[11px] italic tracking-wide text-[#dfcfaa]">{template.subtitle}</p>
            <h2 id="event-title" className="mt-0.5 font-serif text-[27px] font-semibold leading-none text-[#f7f1e4] sm:text-[32px]">{template.title}</h2>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          <div className="mb-5 flex items-start gap-3.5">
            <PixelPortrait race={player.race} gender={player.gender} seedKey={player.id} socialClass={player.socialClass} size={44} />
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                <Pill tone="gold">{game.world.year}</Pill>
                <Pill>{ageOf(player, game.world.year)} years</Pill>
                <Pill>{player.socialClass}</Pill>
              </div>
              <p className="font-serif text-[16.5px] leading-[1.55] text-[#2d3b36] sm:text-[18px]">{formatTokens(template.description, game)}</p>
            </div>
          </div>

          <div className="mb-3 flex items-end justify-between">
            <span className="eyebrow">Your decision</span>
            <span className="text-[9.5px] text-[var(--ink-faint)]">{available.length} path{available.length === 1 ? "" : "s"} open to you</span>
          </div>
          <div className="space-y-2.5">
            {template.choices.map((choice, index) => {
              const reason = unavailableReason(choice, game);
              const chance = successChance(game, choice);
              return (
                <button
                  key={choice.id}
                  className="choice-card group"
                  disabled={!!reason}
                  onClick={() => choose(choice.id)}
                >
                  <span className="choice-numeral">{["I", "II", "III", "IV"][index]}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-[17px] font-semibold leading-tight text-[var(--ink)] group-hover:text-[var(--forest)]">{choice.label}</span>
                      {choice.test && <span className="chip chip-gold !py-0.5 !text-[9px]"><IconForName name="Dice5" size={10} /> {choice.test.attribute} · {chance}%</span>}
                    </span>
                    <span className="mt-1 block text-[11.5px] leading-relaxed text-[var(--ink-soft)]">{reason ?? choice.hint}</span>
                  </span>
                  <span className="mt-1 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--line)] text-[var(--ink-faint)] transition group-hover:border-[var(--gold)] group-hover:bg-[rgba(191,160,98,0.12)] group-hover:text-[var(--gold-deep)]">
                    <IconForName name={reason ? "Lock" : "ChevronRight"} size={13} />
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3.5 text-[9.5px] text-[var(--ink-faint)]">
            <span className="flex items-center gap-1.5"><IconForName name="ScrollText" size={11} /> This choice will be written into your chronicle.</span>
            <span>Some outcomes are uncertain. Traits, preparation, and luck all matter.</span>
          </div>
          {isFinalEvent && (
            <div className="mt-3 rounded-md border border-[var(--gold)]/40 bg-[rgba(191,160,98,0.1)] px-3 py-2 text-[11px]">This is the final entry of this life. The chronicle will close after the choice.</div>
          )}
        </div>
      </div>
    </Modal>
  );
}
