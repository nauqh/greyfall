// The boss playtest at /boss: its hero, made fresh for each fight, and the bosses this browser has beaten there.

import { ITEMS, NO_LEVELS, TRIALS, type ItemName } from "@greyfall/engine";

import { clearJourney, journeyStorage } from "../shared/journey";

export type Trial = "hub" | (typeof TRIALS)[number]["kind"];

export const trialOf = (kind: string) => TRIALS.find((t) => t.kind === kind);

/** What most captains buy, in the order they can. */
const GOODS: readonly ItemName[] = ["Smoked Haunch", "Ember Shard", "Brenna's Edge", "Banded Shield", "Keener Edge", "Grey-Iron Edge"];

/** A new save with the level and goods a captain has on first reaching this boss. */
export function readyTrial(trial: Trial): void {
  const { level, gold } = trialOf(trial) ?? TRIALS[0];
  const storage = journeyStorage();
  clearJourney(storage);
  const levels = { ...NO_LEVELS, strength: Math.ceil((level - 1) / 2), vigour: Math.floor((level - 1) / 2) };
  let spent = 0;
  const bought = GOODS.filter((g) => (spent += ITEMS[g].cost) <= gold);
  const save = { prologue: 1, moves: Number.MAX_SAFE_INTEGER, sackOpened: 1, levels, bought: ["Drowned Locket", ...bought], worn: { charms: ["Drowned Locket"] }, flags: ["embersGiven"] };
  for (const [key, value] of Object.entries(save)) storage.setItem(`greyfall.${key}`, JSON.stringify(value));
}

const BEATEN = "greyfall.trials";

export function beaten(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(BEATEN) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

export function beat(kind: string): void {
  try {
    localStorage.setItem(BEATEN, JSON.stringify([...beaten().add(kind)]));
  } catch {}
}
