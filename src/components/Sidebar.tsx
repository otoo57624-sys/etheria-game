import type { Route } from "../game/types";
import { useGame } from "../game/GameProvider";
import { ageOf, getStage, lifeProgress } from "../game/format";
import PixelPortrait from "./PixelPortrait";
import { IconForName } from "./ui";

const NAV_GROUPS: { label: string; items: { id: Route; label: string; icon: string }[] }[] = [
  {
    label: "The Chronicle",
    items: [
      { id: "overview", label: "Overview", icon: "LayoutDashboard" },
      { id: "character", label: "Character", icon: "UserRound" },
      { id: "family", label: "Family", icon: "Home" },
      { id: "relationships", label: "Relationships", icon: "HeartHandshake" },
    ],
  },
  {
    label: "The Path",
    items: [
      { id: "career", label: "Career", icon: "Briefcase" },
      { id: "magic", label: "Magic", icon: "Sparkles" },
      { id: "inventory", label: "Inventory", icon: "Backpack" },
    ],
  },
  {
    label: "The Realm",
    items: [
      { id: "map", label: "World Map", icon: "Map" },
      { id: "kingdoms", label: "Kingdoms", icon: "Crown" },
      { id: "history", label: "History", icon: "ScrollText" },
      { id: "achievements", label: "Achievements", icon: "Trophy" },
    ],
  },
];

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { route, go, game, saves, screen } = useGame();
  if (!game || screen !== "game") return null;
  const player = game.people[game.playerId];
  const age = ageOf(player, game.world.year);
  const stage = getStage(age, player.lifespan);
  const progress = lifeProgress(age, player.lifespan);
  const currentSave = saves.find((save) => save.saveName === game.saveName);
  const kingdom = game.world.kingdoms.find((k) => k.id === player.kingdomId);

  return (
    <>
      {open && <button className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] lg:hidden" onClick={onClose} aria-label="Close navigation" />}
      <aside
        className={`panel-nav fixed inset-y-0 left-0 z-50 flex w-[244px] flex-col border-r border-black/20 text-[#e9e2d3] transition-transform duration-200 lg:translate-x-0 ${open ? "translate-x-0 nav-drawer shadow-2xl" : "-translate-x-full"}`}
        aria-label="Main navigation"
      >
        <div className="flex items-center justify-between px-5 pb-4 pt-5">
          <button className="flex items-center gap-3 text-left" onClick={() => go("overview")}>
            <span className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[rgba(219,192,135,0.45)] bg-[rgba(219,192,135,0.08)]">
              <span className="absolute h-[22px] w-[22px] rotate-45 border border-[rgba(219,192,135,0.22)]" />
              <span className="font-serif text-[19px] leading-none text-[#e7d3a4]">E</span>
            </span>
            <span>
              <span className="font-display block text-[17px] font-semibold tracking-[0.22em] text-[#f0e6d0]">ETHERIA</span>
              <span className="mt-1 block font-serif text-[10.5px] italic tracking-[0.06em] text-[#a9b4aa]">The Living Fantasy World</span>
            </span>
          </button>
          <button className="icon-btn border-white/10 bg-white/5 text-[#c9d3c5] lg:hidden" onClick={onClose} aria-label="Close navigation">
            <IconForName name="X" size={15} />
          </button>
        </div>

        <div className="mx-4 mb-5 border-y border-[rgba(235,225,202,0.09)] py-3">
          <button className="group flex w-full items-center gap-3 text-left" onClick={() => go("character")}>
            <PixelPortrait race={player.race} gender={player.gender} seedKey={player.id} socialClass={player.socialClass} size={41} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-serif text-[16.5px] font-semibold leading-tight text-[#f4eee1] group-hover:text-[#e7d3a4]">{player.given} {player.family}</span>
              <span className="mt-0.5 block truncate text-[10px] text-[#93a298]">{kingdom?.short} · {player.socialClass}</span>
              <span className="mt-1 flex items-center gap-1.5 text-[9.5px] text-[#c6b98e]">
                <span className="h-1 w-1 rounded-full bg-[#c8ad70]" /> {stage} · {age} yrs
              </span>
            </span>
          </button>
          <div className="mt-3">
            <div className="mb-1.5 flex justify-between text-[8.5px] uppercase tracking-[0.14em] text-[#7f8f85]"><span>Life story</span><span>{Math.round(progress)}%</span></div>
            <div className="h-[3px] overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-[#8d784a] to-[#d7c08d]" style={{ width: `${Math.max(3, progress)}%` }} />
            </div>
          </div>
        </div>

        <nav className="scroll-thin flex-1 overflow-y-auto px-3 pb-3">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-4">
              <div className="nav-section mb-2">{group.label}</div>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    className={`nav-link ${route === item.id ? "active" : ""}`}
                    onClick={() => { go(item.id); onClose(); }}
                    aria-current={route === item.id ? "page" : undefined}
                  >
                    <IconForName name={item.icon} size={15} className="nav-icon" />
                    <span>{item.label}</span>
                    {item.id === "overview" && game.activeEvent && <span className="nav-badge">!</span>}
                    {item.id === "family" && player.childIds.length > 0 && <span className="nav-badge">{player.childIds.length}</span>}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="nav-section mb-2">Chronicle</div>
          <button className={`nav-link ${route === "settings" ? "active" : ""}`} onClick={() => { go("settings"); onClose(); }}>
            <IconForName name="Settings" size={15} className="nav-icon" />
            <span>Settings & Saves</span>
          </button>
        </nav>

        <div className="px-4 pb-4">
          <div className="relative overflow-hidden rounded-lg border border-[rgba(214,189,133,0.22)] bg-[rgba(211,183,123,0.06)] px-3 py-3">
            <div className="stars absolute inset-0 opacity-40" />
            <div className="relative">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[8px] uppercase tracking-[0.18em] text-[#c5b17f]">{game.world.era}</span>
                <IconForName name="MoonStar" size={12} className="text-[#cbb785]" />
              </div>
              <p className="font-serif text-[15px] leading-tight text-[#ece4d3]">Year {game.world.year}</p>
              <p className="mt-1 text-[9.5px] leading-relaxed text-[#93a298]">Generation {game.generation} · {currentSave ? "archived locally" : "archive pending"}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between px-1 text-[9px] text-[#76877c]">
            <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#7d9a7e]" /> Autosave on</span>
            <span className="font-serif italic text-[#a49b82]">v3.0</span>
          </div>
        </div>
      </aside>
    </>
  );
}
