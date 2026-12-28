// A good as the sack, the shops and the creation's gift step show it, apart from the scene so a page can list goods
// without loading Phaser.

import { FAMILIES, ITEMS, STAMINA, type Arms, type Bane, type Family, type ItemName, type Kit, titleOf } from "@greyfall/engine";

import type { SackItem } from "./AtlasScene";
import { ITEM_ICON } from "./itemIcons";

export function sackItem(item: ItemName): SackItem {
  return { label: item, title: titleOf(item), icon: ITEM_ICON[item], gives: gives(item), about: ITEMS[item].about };
}
/** What a good does to the hero's numbers, in words. */
export function gives(item: ItemName): string {
  const words: Record<keyof Kit, (n: number) => string> = {
    hp: (n) => `+${n} max health`,
    attack: (n) => `+${n} attack`,
    flasks: (n) => `+${n} ember`,
    flask: (n) => `+${n} healing per ember`,
    block: (n) => `Guarding costs ${Math.round((-n / STAMINA.block) * 100)}% less stamina`,
    greed: (n) => `+${Math.round(n * 100)}% gold from kills`,
    stamina: (n) => `+${n} stamina`,
    swing: (n) => `Swings ${Math.round(-n * 100)}% quicker`,
    roll: (n) => `Dashing costs ${-n} less stamina`,
    find: (n) => `+${Math.round(n * 100)}% trade goods from kills`,
    reach: (n) => `Reach ${n}`,
    weight: (n) => `Weight ${Math.round(n * 100)}%`,
  };
  const bane = (ITEMS[item] as { bane?: Bane }).bane;
  // Mid-sentence: "the dead", "the Grey's", "goblins".
  const on = (f: string): string => (f.startsWith("The ") ? `the ${f.slice(4)}` : f[0]!.toLowerCase() + f.slice(1));
  if (bane) return `+${Math.round(bane.share * 100)}% on every blow to ${on(FAMILIES[bane.family as Family])}`;
  const arms = (ITEMS[item] as { arms?: Arms }).arms;
  if (arms) return [`Attack ${arms.attack}`, `swing speed ${Math.round(100 / arms.swing)}%`, `reach ${arms.reach}`, `grows with ${Object.keys(arms.scales).join(" and ")}`].join(", ");
  return (Object.entries(ITEMS[item].adds) as [keyof Kit, number][]).map(([stat, n]) => words[stat](n)).join(", ");
}
