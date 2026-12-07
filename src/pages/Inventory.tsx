import { useState } from "react";
import { useGame } from "../game/GameProvider";
import { ITEMS, itemById } from "../game/content/items";
import { sellItem, toggleEquip, useItem } from "../game/simulation";
import { displayMoney, moneyParts } from "../game/format";
import { IconForName, Modal, PageHeader, Pill, StatBar } from "../components/ui";
import type { Item } from "../game/types";

const CATEGORIES = ["All", "Weapon", "Armor", "Clothing", "Potion", "Book", "Artifact", "Material", "Collectible", "Quest"] as const;
const RARITY_COLOR: Record<Item["rarity"], string> = { Common: "#7d8880", Uncommon: "#65806c", Rare: "#8a6c98", Legendary: "#a37f3e" };

export default function Inventory() {
  const { game, commit, go } = useGame();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  if (!game) return null;
  const player = game.people[game.playerId];
  const equippedBonus = player.inventory.filter((stack) => stack.equipped).reduce((sum, stack) => sum + (itemById(stack.itemId)?.bonus ?? 0), 0);
  const selectedStack = player.inventory.find((stack) => stack.itemId === selectedId);
  const selected = selectedId ? itemById(selectedId) : undefined;
  const stacks = [...player.inventory]
    .filter((stack) => { const item = itemById(stack.itemId); return item && (category === "All" || item.category === category); })
    .sort((a, b) => Number(b.equipped) - Number(a.equipped) || (itemById(b.itemId)?.value ?? 0) - (itemById(a.itemId)?.value ?? 0));
  const coin = moneyParts(player.wealth);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="The Satchel"
        title="What you carry"
        description="A traveller's possessions tell a more honest story than their introductions. Coins, tools, heirlooms, and the occasional terrible book."
        actions={<><Pill tone="gold"><IconForName name="Coins" size={11} /> {displayMoney(player.wealth)}</Pill><Pill><IconForName name="Shield" size={11} /> Trained gear +{equippedBonus}</Pill></>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 page-enter">
        {[
          { label: "Personal purse", value: displayMoney(player.wealth), sub: `${coin.gold}g · ${coin.silver}s · ${coin.copper}c`, icon: "Wallet" },
          { label: "House fortune", value: displayMoney(game.family.wealth), sub: `House ${game.family.name}`, icon: "Landmark" },
          { label: "Items carried", value: `${player.inventory.reduce((sum, stack) => sum + stack.qty, 0)}`, sub: `${player.inventory.length} kinds`, icon: "Backpack" },
          { label: "Equipment bonus", value: `+${equippedBonus}`, sub: "Applied on expeditions and trials", icon: "ShieldCheck" },
        ].map((stat) => (
          <div key={stat.label} className="panel flex items-start gap-3 px-4 py-3.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--line)] bg-[rgba(191,160,98,0.08)] text-[var(--gold-deep)]"><IconForName name={stat.icon} size={14} /></span>
            <div className="min-w-0"><div className="label !text-[8px]">{stat.label}</div><div className="mt-0.5 truncate font-serif text-[18px] font-semibold">{stat.value}</div><p className="truncate text-[9px] text-[var(--ink-faint)]">{stat.sub}</p></div>
          </div>
        ))}
      </div>

      <div className="panel p-5 page-enter">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1">
            {CATEGORIES.map((entry) => (
              <button key={entry} className={`tab-pill ${category === entry ? "active" : ""}`} onClick={() => setCategory(entry)}>
                {entry}{entry !== "All" && <span className="ml-1 text-[8px] text-[var(--ink-faint)]">{player.inventory.filter((stack) => itemById(stack.itemId)?.category === entry).length}</span>}
              </button>
            ))}
          </div>
          <span className="text-[9.5px] text-[var(--ink-faint)]">{ITEMS.length} known kinds of thing in Etheria</span>
        </div>
        {stacks.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {stacks.map((stack) => {
              const item = itemById(stack.itemId);
              if (!item) return null;
              return (
                <button key={stack.itemId} onClick={() => setSelectedId(stack.itemId)} className={`lift group relative flex flex-col rounded-xl border bg-[rgba(255,255,255,0.4)] p-3.5 text-left ${stack.equipped ? "border-[var(--gold)]/55" : "border-[var(--line)]"}`}>
                  <div className="mb-3 flex items-start justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--line)] bg-[rgba(191,160,98,0.08)]" style={{ color: RARITY_COLOR[item.rarity] }}><IconForName name={item.icon} size={19} /></span>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[8px] font-semibold uppercase tracking-[0.12em]" style={{ color: RARITY_COLOR[item.rarity] }}>{item.rarity}</span>
                      {stack.equipped && <Pill tone="gold">Equipped</Pill>}
                    </div>
                  </div>
                  <p className="font-serif text-[16px] font-semibold leading-tight group-hover:text-[var(--forest)]">{item.name}</p>
                  <p className="mt-0.5 text-[9px] uppercase tracking-[0.08em] text-[var(--ink-faint)]">{item.category} · {item.value > 0 ? displayMoney(item.value) : "priceless"}</p>
                  <p className="mt-1.5 line-clamp-2 flex-1 text-[10.5px] leading-relaxed text-[var(--ink-soft)]">{item.description}</p>
                  <div className="mt-2.5 flex items-center justify-between border-t border-[var(--line)] pt-2 text-[9px]">
                    <span className="text-[var(--ink-faint)]">{item.heal ? `Restores ${item.heal} health` : item.bonus ? `+${item.bonus} to trials` : "No direct benefit"}</span>
                    <span className="font-semibold">×{stack.qty}</span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="empty-state"><IconForName name="Backpack" size={26} className="mx-auto mb-2 text-[var(--gold-deep)]" /><p className="font-serif text-[19px] font-semibold">Nothing of this kind in the satchel.</p><p className="mt-1 text-[11px]">Expeditions, gifts, and old family drawers tend to change that. <button className="text-[var(--gold-deep)] underline" onClick={() => go("map")}>Consider an expedition.</button></p></div>
        )}
      </div>

      <div className="panel flex flex-col items-start justify-between gap-3 p-5 sm:flex-row sm:items-center page-enter">
        <div><div className="eyebrow mb-1">How belongings work</div><p className="max-w-2xl text-[11px] leading-relaxed text-[var(--ink-soft)]">Equipped weapons, armour, clothing, books, and artifacts contribute their bonus when you face an expedition. Potions can be used to restore health. Selling something returns half its listed value. Quest items have no price; their worth belongs elsewhere.</p></div>
        <button className="btn btn-forest" onClick={() => go("map")}><IconForName name="Compass" size={14} /> Find an expedition</button>
      </div>

      <Modal open={!!selected && !!selectedStack} onClose={() => setSelectedId(null)}>
        {selected && selectedStack && (
          <div className="event-shell !max-w-[520px]">
            <div className="flex items-start gap-4 border-b border-[var(--line)] p-5">
              <span className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[rgba(191,160,98,0.1)]" style={{ color: RARITY_COLOR[selected.rarity] }}><IconForName name={selected.icon} size={26} /></span>
              <div className="min-w-0 flex-1"><div className="mb-1 flex flex-wrap gap-1.5"><Pill>{selected.category}</Pill><Pill tone={selected.rarity === "Legendary" ? "gold" : "neutral"}>{selected.rarity}</Pill>{selectedStack.equipped && <Pill tone="gold">Equipped</Pill>}</div><h3 className="heading-lg">{selected.name}</h3><p className="mt-0.5 text-[10px] capitalize text-[var(--ink-faint)]">Carried ×{selectedStack.qty} · {selected.value > 0 ? `valued at ${displayMoney(selected.value)}` : "no honest price"}</p></div>
              <button className="icon-btn" onClick={() => setSelectedId(null)} aria-label="Close item"><IconForName name="X" size={14} /></button>
            </div>
            <div className="p-5">
              <p className="font-serif text-[16px] leading-relaxed text-[var(--ink)]">{selected.description}</p>
              {selected.heal && <div className="mt-3"><div className="mb-1 flex justify-between"><span className="label">Restores health</span><span className="font-serif text-[12px]">{player.health}/100</span></div><StatBar value={selected.heal} max={Math.max(selected.heal, 100 - player.health)} variant="green" /><p className="mt-1 text-[9.5px] text-[var(--ink-faint)]">Can restore up to {selected.heal} health. Your current health is {player.health}.</p></div>}
              {selected.bonus && <div className="mt-3 rounded-lg border border-[var(--line)] bg-[rgba(191,160,98,0.06)] px-3 py-2 text-[11px]"><IconForName name="ShieldCheck" size={12} className="mr-1.5 inline text-[var(--gold-deep)]" /> Adds +{selected.bonus} to expedition tests while equipped.</div>}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--line)] pt-4">
                {selected.heal && <button className="btn btn-gold" onClick={() => { const result = useItem(game, selected.id); if (!result.error) setSelectedId(null); commit(result); }}><IconForName name="HeartPulse" size={13} /> Use</button>}
                {["Weapon", "Armor", "Clothing", "Book", "Artifact"].includes(selected.category) && <button className="btn btn-forest" onClick={() => commit(toggleEquip(game, selected.id))}><IconForName name="Shield" size={13} /> {selectedStack.equipped ? "Put away" : "Equip"}</button>}
                {selected.value > 0 && <button className="btn btn-ghost" onClick={() => { const result = sellItem(game, selected.id); if (!result.error) setSelectedId(null); commit(result); }}><IconForName name="Coins" size={13} /> Sell for {displayMoney(Math.round(selected.value * 0.5))}</button>}
                <span className="self-center text-[9px] text-[var(--ink-faint)]">Actions except selling do not consume the year.</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
