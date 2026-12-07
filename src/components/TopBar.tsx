import { useGame } from "../game/GameProvider";
import { ageOf, getStage } from "../game/format";
import PixelPortrait from "./PixelPortrait";
import { IconForName } from "./ui";

const ROUTE_LABELS: Record<string, string> = {
  overview: "Overview", character: "Character", family: "Family", relationships: "Relationships",
  career: "Career", magic: "Magic", inventory: "Inventory", map: "World Map",
  kingdoms: "Kingdoms", history: "History", achievements: "Achievements", settings: "Settings & Saves",
};

export default function TopBar({ onMenu }: { onMenu: () => void }) {
  const { game, route, advance, go, updateSettings, setEventOpen } = useGame();
  if (!game) return null;
  const player = game.people[game.playerId];
  const age = ageOf(player, game.world.year);
  const stage = getStage(age, player.lifespan);
  const ended = game.status === "ended";
  const blocked = !!game.activeEvent || ended;
  const soundOn = game.settings.sound;
  const kingdom = game.world.kingdoms.find((k) => k.id === player.kingdomId);

  const advanceButton = (years: number, label: string) => (
    <button
      key={years}
      className={`btn btn-sm ${years === 1 ? "btn-gold" : "btn-ghost"} ${blocked ? "opacity-40" : ""}`}
      disabled={blocked}
      onClick={() => advance(years)}
      title={blocked ? "A decision must be resolved first" : `Advance ${years} year${years > 1 ? "s" : ""}`}
    >
      {label}
    </button>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-[rgba(200,188,163,0.65)] bg-[rgba(242,236,223,0.9)] backdrop-blur-md">
      <div className="flex h-[58px] items-center justify-between gap-3 px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <button className="icon-btn lg:hidden" onClick={onMenu} aria-label="Open navigation">
            <IconForName name="Menu" size={16} />
          </button>
          <div className="hidden items-center gap-2 text-[10.5px] text-[var(--ink-faint)] sm:flex">
            <span className="font-serif italic text-[12px]">The Chronicle</span>
            <span className="text-[var(--line-dark)]">/</span>
            <span className="font-display text-[10px] uppercase tracking-[0.12em] text-[var(--ink)]">{ROUTE_LABELS[route] ?? "Overview"}</span>
          </div>
          <span className="sm:hidden font-display text-[12px] uppercase tracking-[0.14em] text-[var(--ink)]">Etheria</span>
          <span className="hidden h-4 w-px bg-[var(--line-dark)] md:block" />
          <div className="hidden items-center gap-2 text-[10px] text-[var(--ink-faint)] md:flex">
            <span className="flex h-1.5 w-1.5 rounded-full bg-[#829a7c]" />
            <span>Era of Wandering Stars</span>
            <span className="text-[var(--line-dark)]">·</span>
            <span className="font-medium text-[var(--ink-soft)]">Year {game.world.year}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!ended && (
            <div className="hidden items-center gap-1.5 rounded-lg border border-[var(--line)] bg-white/35 px-1.5 py-1 md:flex">
              <span className="px-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-faint)]">Pass time</span>
              {[1, 2, 5, 10].map((year) => advanceButton(year, year === 1 ? "+1 yr" : `+${year}`))}
            </div>
          )}
          {game.activeEvent && (
            <button className="btn btn-gold" onClick={() => setEventOpen(true)}>
              <IconForName name="Sparkles" size={13} /> <span className="hidden sm:inline">Decision awaits</span><span className="sm:hidden">Decide</span>
            </button>
          )}
          {!game.activeEvent && !ended && (
            <div className="md:hidden">
              <button className="btn btn-gold btn-sm" disabled={blocked} onClick={() => advance(1)}>
                <IconForName name="Clock" size={13} /> +1 year
              </button>
            </div>
          )}
          {ended && <span className="chip chip-gold">Final chapter</span>}
          <div className="hidden items-center gap-2 lg:flex">
            <div className="text-right">
              <div className="text-[9px] uppercase tracking-[0.12em] text-[var(--ink-faint)]">{kingdom?.short}</div>
              <div className="font-serif text-[12px] font-semibold leading-tight">{age} years · {stage}</div>
            </div>
          </div>
          <span className="mx-0.5 hidden h-5 w-px bg-[var(--line)] sm:block" />
          <button
            className="icon-btn"
            title={soundOn ? "Mute sounds" : "Enable sound and ambience"}
            aria-label={soundOn ? "Mute sounds" : "Enable sound and ambience"}
            onClick={() => updateSettings({ sound: !soundOn, ambience: !soundOn })}
          >
            <IconForName name={soundOn ? "Volume2" : "VolumeX"} size={15} />
          </button>
          <button className="flex items-center gap-2 rounded-full border border-[var(--gold)]/40 bg-white/45 p-0.5 pr-2.5 transition hover:bg-white/80" onClick={() => go("character")} title="Open character sheet">
            <PixelPortrait race={player.race} gender={player.gender} seedKey={player.id} socialClass={player.socialClass} size={28} frame={false} />
            <span className="hidden font-serif text-[12px] font-semibold sm:block">{player.given}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
