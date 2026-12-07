import { useState } from "react";
import { useGame } from "../game/GameProvider";
import { goOnExpedition } from "../game/simulation";
import { ageOf } from "../game/format";
import { IconForName, KingdomFlag, PageHeader, Pill, StatBar } from "../components/ui";

const CONTINENT_PATHS = [
  "M55,80 C150,40 260,55 340,95 L398,175 L365,262 L290,330 L180,355 L85,305 L40,205 Z",
  "M570,55 C680,35 810,60 900,120 L945,205 L880,295 L760,330 L615,300 L558,190 Z",
  "M285,360 C400,330 520,340 625,370 L675,455 L610,570 L455,610 L320,560 L250,470 Z",
  "M420,245 C470,225 545,232 575,270 L550,325 L470,338 L420,300 Z",
];
const CONTINENT_NAMES = [
  { name: "VALDORIA", x: 155, y: 72 }, { name: "SYLVANIA", x: 780, y: 66 },
  { name: "KHARN-DURAK", x: 390, y: 592 }, { name: "THE PELLUCID ISLES", x: 490, y: 225 },
];
const KINGDOM_PATHS: Record<string, string> = {
  aeloria: "M95,135 L190,92 L278,112 L300,195 L248,255 L150,242 L98,195 Z",
  velshar: "M286,92 L378,112 L410,172 L362,238 L300,198 L292,140 Z",
  sunlit: "M596,88 L690,68 L770,102 L752,168 L650,174 L588,140 Z",
  sylvaneth: "M770,78 L868,105 L905,175 L852,238 L770,220 L742,150 Z",
  duskhollow: "M750,242 L868,244 L905,300 L825,335 L725,320 L718,272 Z",
  emberfall: "M782,345 L910,338 L955,420 L892,505 L790,480 L742,415 Z",
  khazadrun: "M360,382 L492,362 L562,428 L520,512 L408,520 L348,468 Z",
  tarnwild: "M525,398 L622,428 L642,522 L562,570 L505,522 L515,462 Z",
  ashen: "M268,432 L352,430 L396,512 L348,574 L272,542 Z",
  ysgarde: "M606,500 L700,468 L778,500 L792,560 L710,604 L628,572 Z",
  qadira: "M598,326 L690,316 L724,368 L670,410 L604,396 L576,360 Z",
  ancient_order: "M905,248 L978,235 L996,360 L934,436 L890,388 Z",
  pellucid: "M420,245 C470,225 545,232 575,270 L550,325 L470,338 L420,300 Z",
};
const KINGDOM_LABELS: Record<string, { x: number; y: number }> = {
  aeloria: { x: 196, y: 168 }, velshar: { x: 350, y: 172 }, sunlit: { x: 680, y: 128 },
  sylvaneth: { x: 825, y: 160 }, duskhollow: { x: 810, y: 288 }, emberfall: { x: 856, y: 423 },
  khazadrun: { x: 455, y: 446 }, tarnwild: { x: 570, y: 475 }, ashen: { x: 330, y: 500 },
  ysgarde: { x: 700, y: 538 }, qadira: { x: 648, y: 343 }, ancient_order: { x: 943, y: 340 },
  pellucid: { x: 497, y: 290 },
};

export default function WorldMap() {
  const { game, commit, go } = useGame();
  const [selected, setSelected] = useState<{ type: "city" | "kingdom"; id: string } | null>(null);
  const [showCities, setShowCities] = useState(true);
  const [showBorders, setShowBorders] = useState(true);
  const [zoom, setZoom] = useState(1);
  if (!game) return null;
  const player = game.people[game.playerId];
  const age = ageOf(player, game.world.year);
  const playerCity = game.world.cities.find((city) => city.id === player.cityId);
  const site = selected?.type === "city" ? game.world.cities.find((city) => city.id === selected.id) : undefined;
  const kingdomSelection = selected?.type === "kingdom" ? game.world.kingdoms.find((kingdom) => kingdom.id === selected.id) : undefined;
  const dangerousSites = game.world.cities.filter((city) => (city.danger ?? 0) > 0 || city.type === "Ruin").slice(0, 5);
  const usedExpeditions = Number(game.flags.expedition_year) === game.world.year ? Number(game.flags.expedition_count ?? 0) : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="The Known World"
        title="Etheria, and its many edges"
        description="Four continents, a dozen crowns, and a growing silence in the east. Maps are not the world, but they are an honest attempt."
        actions={<><Pill tone="gold"><IconForName name="Map" size={11} /> {game.world.cities.length} known places</Pill><Pill><IconForName name="Compass" size={11} /> {2 - usedExpeditions} expeditions left this year</Pill></>}
      />

      <div className="panel overflow-hidden page-enter">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button className={`tab-pill ${showCities ? "active" : ""}`} onClick={() => setShowCities((value) => !value)}><IconForName name="Map" size={10} className="mr-1 inline" /> Settlements</button>
            <button className={`tab-pill ${showBorders ? "active" : ""}`} onClick={() => setShowBorders((value) => !value)}><IconForName name="Flag" size={10} className="mr-1 inline" /> Borders</button>
            <span className="mx-1 hidden h-4 w-px bg-[var(--line)] sm:block" />
            <button className="icon-btn !h-7 !w-7" onClick={() => setZoom((value) => Math.min(1.8, Number((value + 0.2).toFixed(1))))} aria-label="Zoom in"><IconForName name="ZoomIn" size={13} /></button>
            <span className="font-serif text-[11px] text-[var(--ink-faint)]">{Math.round(zoom * 100)}%</span>
            <button className="icon-btn !h-7 !w-7" onClick={() => setZoom((value) => Math.max(1, Number((value - 0.2).toFixed(1))))} aria-label="Zoom out"><IconForName name="ZoomOut" size={13} /></button>
          </div>
          <div className="flex items-center gap-3 text-[9px] text-[var(--ink-faint)]">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#a37f3e]" /> Your home</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rotate-45 bg-[#3d4e43]" /> Capital</span>
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#7c5647]" /> Ruin</span>
          </div>
        </div>
        <div className="grid lg:grid-cols-[1fr_310px]">
          <div className="map-ocean relative overflow-auto scroll-thin">
            <svg viewBox="0 0 1000 640" className="block h-auto w-full min-w-[720px]" role="img" aria-label="Map of the known world of Etheria">
              <defs>
                <pattern id="mapGrid" width="50" height="50" patternUnits="userSpaceOnUse">
                  <path d="M 50 0 L 0 0 0 50" fill="none" stroke="rgba(73,92,78,0.12)" strokeWidth="0.6" />
                </pattern>
                <filter id="landShadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#5d6f5c" floodOpacity="0.25" /></filter>
              </defs>
              <rect width="1000" height="640" fill="transparent" />
              <rect width="1000" height="640" fill="url(#mapGrid)" opacity="0.6" />
              {/* ocean currents */}
              <g fill="none" stroke="#9fb3a2" strokeWidth="0.8" opacity="0.45">
                <path d="M40,400 C120,370 150,430 230,400 C310,370 320,430 400,410" />
                <path d="M700,150 C760,130 820,170 900,140 C950,120 980,140 1000,130" />
                <path d="M100,540 C180,510 240,560 330,530" />
                <path d="M660,210 C720,190 760,230 840,205" />
              </g>
              <g transform={`translate(${500 - 500 * zoom} ${320 - 320 * zoom}) scale(${zoom})`}>
                {CONTINENT_PATHS.map((path, index) => (
                  <path key={path} d={path} fill={index === 3 ? "#a9b7a5" : "#9aa98b"} stroke="#6f7f69" strokeWidth="1.4" filter="url(#landShadow)" opacity="0.95" />
                ))}
                {/* interior terrain suggestions */}
                <g opacity="0.28" fill="none" stroke="#53654f" strokeWidth="1">
                  <path d="M105,150 l12,-12 12,12 M130,170 l10,-10 10,10 M155,140 l14,-14 14,14 M290,140 l10,-10 10,10 M325,155 l12,-12 12,12" />
                  <path d="M410,410 l12,-12 12,12 M438,435 l11,-11 11,11 M473,405 l13,-13 13,13 M510,470 l10,-10 10,10" />
                  <path d="M610,110 l10,-10 10,10 M800,115 q10,-14 20,0 M840,140 q12,-16 24,0 M785,200 q10,-14 20,0" />
                  <path d="M795,380 q12,-16 24,0 M830,420 q11,-14 22,0 M870,380 q10,-14 20,0" />
                </g>
                {Object.entries(KINGDOM_PATHS).map(([id, path]) => {
                  const kingdom = game.world.kingdoms.find((entry) => entry.id === id);
                  if (!kingdom) return null;
                  return (
                    <path
                      key={id}
                      d={path}
                      fill={kingdom.id === player.kingdomId ? "#cbb06e" : kingdom.color}
                      fillOpacity={kingdom.id === "ancient_order" ? 0.45 : 0.5}
                      stroke={showBorders ? kingdom.ink : "transparent"}
                      strokeOpacity={showBorders ? 0.4 : 0}
                      strokeWidth={kingdom.id === player.kingdomId ? 1.8 : 1}
                      strokeDasharray={kingdom.id === "ancient_order" ? "4 3" : undefined}
                      className="cursor-pointer transition-opacity hover:fill-[#e4d4a8]"
                      onClick={() => setSelected({ type: "kingdom", id })}
                    >
                      <title>{kingdom.name}</title>
                    </path>
                  );
                })}
                {Object.entries(KINGDOM_LABELS).map(([id, position]) => {
                  const kingdom = game.world.kingdoms.find((entry) => entry.id === id);
                  if (!kingdom) return null;
                  return (
                    <g key={id} pointerEvents="none">
                      <text x={position.x} y={position.y} textAnchor="middle" className="map-label" fontSize="8.5" letterSpacing="1.2" opacity="0.9" style={{ fontWeight: 600 }}>{kingdom.short.toUpperCase()}</text>
                      {kingdom.id === "ancient_order" && <text x={position.x} y={position.y + 10} textAnchor="middle" fill="#4a4f47" fontSize="6" letterSpacing="0.8" opacity="0.9">THE HOLLOWING</text>}
                    </g>
                  );
                })}
                {CONTINENT_NAMES.map((entry) => <text key={entry.name} x={entry.x} y={entry.y} textAnchor="middle" fill="#556b59" fontSize="8" letterSpacing="2.4" opacity="0.8" style={{ fontFamily: "Cinzel, serif" }}>{entry.name}</text>)}
                <text x="500" y="490" textAnchor="middle" fill="#5c786c" fontSize="11" fontStyle="italic" opacity="0.65" style={{ fontFamily: "Cormorant Garamond, serif" }}>The Sundered Sea</text>
                <text x="160" y="430" textAnchor="middle" fill="#5c786c" fontSize="10" fontStyle="italic" opacity="0.6" style={{ fontFamily: "Cormorant Garamond, serif" }}>Western Deeps</text>

                {showCities && game.world.cities.map((city) => {
                  const isPlayer = city.id === player.cityId;
                  const isSelected = selected?.type === "city" && selected.id === city.id;
                  const label = city.type === "Capital" || isPlayer || isSelected || city.type === "Ruin";
                  return (
                    <g key={city.id} onClick={() => setSelected({ type: "city", id: city.id })} className="cursor-pointer">
                      <title>{`${city.name} — ${city.type}${city.population ? `, population ${city.population.toLocaleString()}` : ""}`}</title>
                      {city.type === "Ruin" ? (
                        <g transform={`translate(${city.x} ${city.y})`} stroke="#7c5647" strokeWidth="1.6">
                          <line x1="-4" y1="-4" x2="4" y2="4" /><line x1="4" y1="-4" x2="-4" y2="4" />
                          <circle r="6" fill="none" strokeDasharray="1.5 2" opacity="0.7" />
                        </g>
                      ) : city.type === "Capital" ? (
                        <g transform={`translate(${city.x} ${city.y})`}>
                          <rect x="-4" y="-4" width="8" height="8" transform="rotate(45)" fill="#33473d" stroke="#f1e9d7" strokeWidth="1.2" />
                          {isPlayer && <circle r="11" fill="none" stroke="#a37f3e" strokeWidth="1.5" strokeDasharray="3 2" className="pulse-soft" />}
                        </g>
                      ) : (
                        <circle cx={city.x} cy={city.y} r={city.type === "City" ? 3.2 : city.type === "Town" ? 2.5 : 1.9} fill={isPlayer ? "#a37f3e" : "#43584b"} stroke="#f1e9d7" strokeWidth="0.9" className="city-dot" />
                      )}
                      {isPlayer && city.type !== "Capital" && <circle cx={city.x} cy={city.y} r="9" fill="none" stroke="#a37f3e" strokeWidth="1.4" strokeDasharray="3 2" className="pulse-soft" />}
                      {label && <text x={city.x + 7} y={city.y - 5} fill="#33433b" fontSize="7" style={{ fontFamily: "Inter, sans-serif", fontWeight: isPlayer || city.type === "Capital" ? 700 : 500 }}>{city.name}</text>}
                    </g>
                  );
                })}
                {/* compass rose */}
                <g transform="translate(895 565)">
                  <circle r="34" fill="rgba(249,244,232,0.38)" stroke="#6e7d6a" strokeWidth="0.8" />
                  <circle r="24" fill="none" stroke="#6e7d6a" strokeWidth="0.5" opacity="0.6" />
                  <path d="M0,-26 L5,-5 L26,0 L5,5 L0,26 L-5,5 L-26,0 L-5,-5 Z" fill="#5e7260" opacity="0.75" />
                  <path d="M0,-26 L2,-4 L0,0 L-2,-4 Z" fill="#c4ad79" />
                  <text x="0" y="-31" textAnchor="middle" fill="#455744" fontSize="7" style={{ fontFamily: "Cinzel, serif" }}>N</text>
                </g>
              </g>
            </svg>
          </div>

          <div className="border-t border-[var(--line)] bg-[rgba(255,255,255,0.32)] p-4 lg:border-l lg:border-t-0">
            {site ? (
              <div className="fade-in">
                <div className="mb-2 flex items-center justify-between"><Pill tone="gold">{site.type}</Pill><button className="icon-btn !h-6 !w-6" onClick={() => setSelected(null)} aria-label="Close location"><IconForName name="X" size={12} /></button></div>
                <h3 className="heading-md">{site.name}</h3>
                <p className="text-[9.5px] text-[var(--ink-faint)]">{game.world.kingdoms.find((k) => k.id === site.kingdomId)?.name} · {site.population.toLocaleString()} souls{site.danger ? ` · danger ${site.danger}/5` : ""}</p>
                <p className="mt-2 font-serif text-[14px] leading-relaxed text-[var(--ink-soft)]">{site.blurb}</p>
                {site.danger ? (
                  <div className="mt-3 rounded-lg border border-[rgba(160,100,70,0.25)] bg-[rgba(160,100,70,0.06)] p-3">
                    <div className="label mb-1.5 text-[var(--rust)]">An expedition is possible</div>
                    <p className="text-[10px] leading-relaxed text-[var(--ink-soft)]">Danger {site.danger}/5. Success depends on agility, wisdom, luck, and equipped gear. Expeditions cost no years but are limited to two per year.</p>
                    <button className="btn btn-gold btn-sm mt-2 w-full" disabled={age < 16 || usedExpeditions >= 2} onClick={() => commit(goOnExpedition(game, site.id))}><IconForName name="Compass" size={12} /> {age < 16 ? "Too young to travel" : usedExpeditions >= 2 ? "No expeditions left this year" : "Mount an expedition"}</button>
                  </div>
                ) : (
                  <p className="mt-3 rounded-md border border-[var(--line)] bg-white/40 px-3 py-2 text-[10px] italic text-[var(--ink-faint)]">A settled place. Expeditions begin in the wilder sites marked on the map.</p>
                )}
                <button className="btn btn-ghost btn-sm mt-3 w-full" onClick={() => go("kingdoms")}><IconForName name="Crown" size={12} /> Open the realm ledger</button>
              </div>
            ) : kingdomSelection ? (
              <div className="fade-in">
                <div className="mb-2 flex items-center justify-between"><KingdomFlag kingdom={kingdomSelection} size={26} /><button className="icon-btn !h-6 !w-6" onClick={() => setSelected(null)} aria-label="Close realm"><IconForName name="X" size={12} /></button></div>
                <h3 className="heading-md">{kingdomSelection.name}</h3>
                <p className="text-[9.5px] italic text-[var(--ink-faint)]">{kingdomSelection.epithet}</p>
                <p className="mt-2 font-serif text-[13.5px] leading-relaxed text-[var(--ink-soft)]">{kingdomSelection.lore}</p>
                <div className="mt-3 space-y-2">
                  {[["Stability", kingdomSelection.stability, "green"], ["Wealth", kingdomSelection.wealth, "gold"], ["Military", kingdomSelection.military, "rust"]].map(([label, value, variant]) => <div key={String(label)}><div className="mb-0.5 flex justify-between"><span className="label !text-[8px]">{label}</span><span className="text-[10px]">{value}</span></div><StatBar value={Number(value)} variant={variant as "green" | "gold" | "rust"} /></div>)}
                </div>
                <div className="mt-3 border-t border-[var(--line)] pt-2 text-[10px] text-[var(--ink-soft)]"><p>{kingdomSelection.ruler}</p><p className="text-[9px] text-[var(--ink-faint)]">{kingdomSelection.government}</p></div>
                <button className="btn btn-forest btn-sm mt-3 w-full" onClick={() => go("kingdoms")}>Read the full ledger</button>
              </div>
            ) : (
              <div className="flex h-full min-h-[300px] flex-col justify-between">
                <div>
                  <div className="eyebrow mb-1.5">Choose a place</div>
                  <h3 className="heading-md">Select a settlement or realm on the map</h3>
                  <p className="mt-2 text-[11px] leading-relaxed text-[var(--ink-soft)]">Borders are ink and argument. Ruins are older than the argument. Your home is marked in gold.</p>
                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-[10.5px]"><span className="text-[var(--ink-faint)]">Your home</span><span className="font-serif font-semibold">{playerCity?.name}</span></div>
                    <div className="flex items-center justify-between text-[10.5px]"><span className="text-[var(--ink-faint)]">Realm</span><span className="font-serif font-semibold">{game.world.kingdoms.find((k) => k.id === player.kingdomId)?.short}</span></div>
                    <div className="flex items-center justify-between text-[10.5px]"><span className="text-[var(--ink-faint)]">World tension</span><span className="font-serif font-semibold">{game.world.tension}/100</span></div>
                  </div>
                  <div className="mt-3"><StatBar value={game.world.tension} variant="rust" /></div>
                </div>
                <div className="mt-4 rounded-lg border border-[var(--line)] bg-[rgba(191,160,98,0.06)] p-3">
                  <div className="mb-1 flex items-center gap-1.5"><IconForName name="MoonStar" size={11} className="text-[var(--gold-deep)]" /><span className="label !text-[8px]">The prophecy</span></div>
                  <p className="font-serif text-[12px] italic leading-snug text-[var(--ink-soft)]">{game.world.prophecy}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr] page-enter">
        <div className="panel p-5">
          <div className="mb-3"><div className="eyebrow mb-1">Worth the road</div><h3 className="heading-md">Dangerous places</h3><p className="mt-0.5 text-[10.5px] text-[var(--ink-faint)]">Two expeditions may be undertaken each year. Outfit first.</p></div>
          <div className="space-y-2">
            {dangerousSites.map((site) => (
              <div key={site.id} className="flex items-center gap-3 rounded-lg border border-[var(--line)] bg-white/35 p-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--line)] bg-[rgba(191,160,98,0.07)] text-[var(--gold-deep)]"><IconForName name={site.type === "Ruin" ? "Landmark" : site.type === "Grove" ? "Trees" : "Compass"} size={14} /></span>
                <div className="min-w-0 flex-1"><p className="truncate font-serif text-[14px] font-semibold">{site.name}</p><p className="text-[9px] text-[var(--ink-faint)]">{site.type} · danger {site.danger}/5 · {game.world.kingdoms.find((k) => k.id === site.kingdomId)?.short}</p></div>
                <button className="btn btn-ghost btn-sm" disabled={age < 16 || usedExpeditions >= 2} onClick={() => commit(goOnExpedition(game, site.id))}>Travel</button>
              </div>
            ))}
          </div>
        </div>
        <div className="panel p-5">
          <div className="mb-3"><div className="eyebrow mb-1">Beasts &amp; old powers</div><h3 className="heading-md">The bestiary of Etheria</h3></div>
          <div className="scroll-thin grid max-h-[300px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {game.world.beasts.map((beast) => (
              <div key={beast.id} className="rounded-lg border border-[var(--line)] bg-white/30 p-2.5">
                <div className="flex items-center justify-between gap-2"><span className="font-serif text-[13.5px] font-semibold">{beast.name}</span><span className={`text-[8px] uppercase tracking-[0.08em] ${beast.rarity === "Legendary" ? "text-[var(--gold-deep)]" : beast.rarity === "Rare" ? "text-[#7c6f93]" : "text-[var(--ink-faint)]"}`}>{beast.rarity}</span></div>
                <p className="mt-0.5 line-clamp-2 text-[9.5px] leading-relaxed text-[var(--ink-soft)]">{beast.description}</p>
                <p className="mt-1 text-[8px] text-[var(--ink-faint)]">{beast.habitat} · danger {beast.danger}/5</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
