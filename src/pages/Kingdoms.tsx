import { useState } from "react";
import { useGame } from "../game/GameProvider";
import { IconForName, KingdomFlag, PageHeader, Pill, SectionTitle, StatBar } from "../components/ui";

export default function Kingdoms() {
  const { game, go } = useGame();
  if (!game) return null;
  const player = game.people[game.playerId];
  const [selectedId, setSelectedId] = useState(player.kingdomId);
  const selected = game.world.kingdoms.find((kingdom) => kingdom.id === selectedId) ?? game.world.kingdoms[0];
  const totalPopulation = game.world.kingdoms.reduce((sum, kingdom) => sum + kingdom.population, 0);
  const alliances = game.world.kingdoms.reduce((sum, kingdom) => sum + kingdom.allies.length, 0) / 2;
  const cities = game.world.cities.filter((city) => city.kingdomId === selected.id);
  const isHollowing = selected.id === "ancient_order";
  const knownKingdoms = game.world.kingdoms.filter((kingdom) => kingdom.id !== "ancient_order");

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="The Crowns of Etheria"
        title="Thirteen seats of power"
        description="Some crowns are inherited, some elected, some simply held. All of them believe the map is theirs."
        actions={<><Pill tone="gold"><IconForName name="Users" size={11} /> {(totalPopulation / 1_000_000).toFixed(1)} million souls</Pill><Pill><IconForName name="Flag" size={11} /> {alliances} alliances</Pill></>}
      />

      <div className="panel-dark relative overflow-hidden p-5 page-enter">
        <img src="/images/etheria-dusk.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#101f1b]/95 to-[#20342c]/70" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="eyebrow mb-1 text-[#d0ba8b]">The realm's temper · {game.world.era}</div>
            <h2 className="heading-lg text-[#f1e9d8]">{game.world.tension < 30 ? "A cautious calm holds." : game.world.tension < 60 ? "The courts watch one another." : "Old grievances are being counted."}</h2>
            <p className="mt-1 max-w-xl font-serif text-[13.5px] leading-relaxed text-[#bdc6b6]">World tension {game.world.tension}/100. Alliances shift, dynasties fail, and the Hollowing widens. Your own realm, {game.world.kingdoms.find((k) => k.id === player.kingdomId)?.short}, is one argument among many.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-gold" onClick={() => go("map")}><IconForName name="Map" size={14} /> Open the atlas</button>
            <button className="btn btn-dark-ghost" onClick={() => go("history")}><IconForName name="ScrollText" size={14} /> Realm history</button>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 page-enter">
        {game.world.kingdoms.map((kingdom) => {
          const isPlayerRealm = kingdom.id === player.kingdomId;
          return (
            <button key={kingdom.id} onClick={() => setSelectedId(kingdom.id)} className={`lift rounded-xl border p-4 text-left transition ${selectedId === kingdom.id ? "border-[var(--gold)]/60 bg-[rgba(191,160,98,0.09)]" : kingdom.id === "ancient_order" ? "border-dashed border-[#a99a8b] bg-[rgba(70,70,65,0.04)]" : "border-[var(--line)] bg-[rgba(255,255,255,0.4)]"}`}>
              <div className="flex items-start gap-3">
                <KingdomFlag kingdom={kingdom} size={32} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isPlayerRealm && <Pill tone="gold">Your realm</Pill>}
                    {kingdom.id === "ancient_order" && <Pill>Unmarked</Pill>}
                  </div>
                  <h3 className="font-serif text-[17px] font-semibold leading-tight">{kingdom.short}</h3>
                  <p className="truncate text-[9px] italic text-[var(--ink-faint)]">{kingdom.epithet}</p>
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                {[["Stability", kingdom.stability, "green"], ["Wealth", kingdom.wealth, "gold"], ["Military", kingdom.military, "rust"]].map(([label, value, variant]) => (
                  <div key={String(label)} className="flex items-center gap-2"><span className="w-[50px] text-[8px] uppercase tracking-[0.08em] text-[var(--ink-faint)]">{label}</span><StatBar value={Number(value)} variant={variant as "green" | "gold" | "rust"} className="flex-1" /><span className="w-5 text-right text-[8.5px] tabular-nums text-[var(--ink-faint)]">{value}</span></div>
                ))}
              </div>
              <p className="mt-2 truncate border-t border-[var(--line)] pt-2 text-[9.5px] text-[var(--ink-soft)]">{kingdom.ruler}</p>
            </button>
          );
        })}
      </div>

      <div className="panel overflow-hidden page-enter">
        <div className="relative border-b border-[var(--line)] p-5 sm:p-6">
          <div className="absolute right-4 top-4 hidden font-serif text-[110px] leading-none opacity-[0.07] sm:block">{kingdomGlyph(selected.emblem)}</div>
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="pt-1"><KingdomFlag kingdom={selected} size={52} /></div>
            <div className="flex-1">
              <div className="mb-1 flex flex-wrap gap-1.5"><Pill tone="gold">{selected.continent}</Pill><Pill>Founded {selected.founded} AE</Pill><Pill>{selected.religion}</Pill>{selected.id === player.kingdomId && <Pill tone="forest">Your home</Pill>}</div>
              <h2 className="heading-xl">{selected.name}</h2>
              <p className="font-serif text-[15px] italic text-[var(--ink-soft)]">{selected.epithet}</p>
              <p className="mt-3 max-w-3xl text-[12px] leading-relaxed text-[var(--ink-soft)]">{selected.lore}</p>
            </div>
          </div>
          <div className="relative mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ["Ruler", selected.ruler, "Crown"], ["Dynasty", selected.dynasty, "GitBranch"],
              ["Capital", selected.capital, "Castle"], ["Population", selected.population.toLocaleString(), "Users"],
              ["Government", selected.government.split(";")[0], "Scale"], ["Faith", selected.religion, "Sun"],
            ].map(([label, value, icon]) => <div key={label} className="panel-inset p-2.5"><div className="mb-1 flex items-center gap-1 text-[var(--gold-deep)]"><IconForName name={icon} size={10} /><span className="label !text-[7.5px]">{label}</span></div><p className="line-clamp-2 font-serif text-[13px] font-semibold leading-tight">{value}</p></div>)}
          </div>
        </div>

        <div className="grid gap-0 lg:grid-cols-3">
          <div className="border-b border-[var(--line)] p-5 lg:border-b-0 lg:border-r">
            <SectionTitle title="The realm's condition" eyebrow="Measured by its clerks" icon="TrendingUp" />
            <div className="space-y-3">
              {[["Stability", selected.stability, "green"], ["Wealth", selected.wealth, "gold"], ["Military", selected.military, "rust"]].map(([label, value, variant]) => <div key={String(label)}><div className="mb-1 flex justify-between"><span className="label">{label}</span><span className="font-serif text-[13px] font-semibold">{value}/100</span></div><StatBar value={Number(value)} variant={variant as "green" | "gold" | "rust"} /></div>)}
            </div>
            <p className="mt-3 text-[10.5px] leading-relaxed text-[var(--ink-soft)]">{selected.culture}</p>
          </div>
          <div className="border-b border-[var(--line)] p-5 lg:border-b-0 lg:border-r">
            <SectionTitle title="Laws of the land" eyebrow="Custom and statute" icon="ScrollText" />
            <ul className="space-y-2">{selected.laws.map((law) => <li key={law} className="flex items-start gap-2 text-[11px] leading-relaxed text-[var(--ink-soft)]"><IconForName name="Check" size={10} className="mt-0.5 flex-shrink-0 text-[var(--gold-deep)]" /> {law}</li>)}</ul>
          </div>
          <div className="p-5">
            <SectionTitle title="Friends & grievances" eyebrow="The diplomatic ledger" icon="HeartHandshake" />
            <div className="space-y-2">
              {isHollowing ? <p className="text-[11px] leading-relaxed text-[var(--ink-soft)]">No court, no ambassador, no treaty. The Hollowing does not negotiate; it widens.</p> : Object.entries(selected.diplomatic).slice(0, 6).map(([id, value]) => {
                const other = game.world.kingdoms.find((kingdom) => kingdom.id === id);
                if (!other) return null;
                return <div key={id} className="flex items-center gap-2"><span className="w-[86px] truncate text-[9.5px] text-[var(--ink-faint)]">{other.short}</span><StatBar value={value} variant={value >= 65 ? "green" : value < 35 ? "rust" : "gold"} className="flex-1" /><span className="w-5 text-right text-[8.5px] text-[var(--ink-faint)]">{value}</span></div>;
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-1">{selected.allies.map((id) => <Pill key={id} tone="forest"><IconForName name="HeartHandshake" size={9} /> {game.world.kingdoms.find((k) => k.id === id)?.short ?? id}</Pill>)}{selected.rivals.map((id) => <Pill key={id} className="!border-[rgba(150,90,65,0.3)] !text-[var(--rust)]"><IconForName name="Swords" size={9} /> {game.world.kingdoms.find((k) => k.id === id)?.short ?? id}</Pill>)}</div>
          </div>
        </div>

        {cities.length > 0 && (
          <div className="border-t border-[var(--line)] p-5">
            <SectionTitle title="Places of note" eyebrow={`${cities.length} settlements recorded`} icon="Map" action={<button className="btn btn-ghost btn-sm" onClick={() => go("map")}><IconForName name="Map" size={12} /> View on map</button>} />
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {cities.map((city) => (
                <div key={city.id} className="rounded-lg border border-[var(--line)] bg-white/35 p-3">
                  <div className="flex items-center justify-between gap-2"><span className="font-serif text-[14.5px] font-semibold">{city.name}</span><Pill>{city.type}</Pill></div>
                  <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-[var(--ink-soft)]">{city.blurb}</p>
                  <p className="mt-1 text-[8.5px] text-[var(--ink-faint)]">{city.population.toLocaleString()} souls{city.danger ? ` · danger ${city.danger}/5` : ""}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="panel p-5 page-enter">
        <SectionTitle title="The wider balance" eyebrow="Maps change, ledgers remain" icon="Scale" />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {knownKingdoms.sort((a, b) => b.population - a.population).slice(0, 8).map((kingdom) => <div key={kingdom.id} className="flex items-center gap-2 rounded-md border border-[var(--line)] px-2.5 py-2 text-[10px]"><KingdomFlag kingdom={kingdom} size={18} /><span className="flex-1 truncate font-medium">{kingdom.short}</span><span className="text-[8.5px] text-[var(--ink-faint)]">{(kingdom.population / 1000000).toFixed(2)}m</span></div>)}
        </div>
      </div>
    </div>
  );
}

function kingdomGlyph(emblem: string) {
  switch (emblem) {
    case "Crown": return "♛";
    case "Moon": return "☾";
    case "Sun": return "☀";
    case "Flame": return "♨";
    case "Mountain": return "▲";
    case "Scale": return "⚖";
    case "Waves": return "≈";
    case "Eye": return "◉";
    case "Hourglass": return "⌛";
    default: return "✦";
  }
}
