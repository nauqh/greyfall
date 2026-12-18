// The captain's band: one companion at a time, a person met in the world, who follows, takes the captain's target, or
// holds a spot. The scene moves them; what each does next, and who a monster goes for, come from here.

import { tileDistance, type Cell } from "./island.ts";
import type { WorldFlag } from "./npcs.ts";

export type CompanionKind = "lancer" | "archer" | "monk";
export type BandOrder = "follow" | "attack" | "hold";

export interface CompanionStats {
  hp: number;
  attack: number;
  /** Seconds between blows. */
  every: number;
  /** Tiles a second. */
  speed: number;
  /** Tiles it strikes from: a lance beside, a bow from afar. */
  range: number;
  /** The dweller who walks as this companion, by id. */
  who: string;
  /** What must have happened before they will walk with the captain. */
  from?: WorldFlag;
  /** Once this happens their own questline takes them off, and they walk with the captain no more. */
  until?: WorldFlag;
}

/**
 * `ATLAS.md`'s band: Corwin a tank who draws the monsters as far as the barrows his forty never came back from, Wren
 * shooting from five tiles back until the bull is dead, the Drowned Sister mending once she is freed.
 */
export const COMPANIONS: Record<CompanionKind, CompanionStats> = {
  lancer: { hp: 120, attack: 9, every: 2.0, speed: 2.8, range: 1, who: "corwin", until: "hornedKey" },
  archer: { hp: 70, attack: 7, every: 2.2, speed: 2.8, range: 5, who: "wren", until: "trollKey" },
  // Never strikes: she mends instead, `attack` the health given back.
  monk: { hp: 60, attack: 30, every: 8, speed: 2.8, range: 4, who: "sister", from: "monkFreed" },
};

/** The companion a dweller walks as, if any. */
export function companionOf(npc: string): CompanionKind | undefined {
  return (Object.keys(COMPANIONS) as CompanionKind[]).find((k) => COMPANIONS[k].who === npc);
}

/** Whether `kind` will walk with the captain, as their questline stands. */
export function willWalk(kind: CompanionKind, flags: ReadonlySet<WorldFlag>): boolean {
  const { from, until } = COMPANIONS[kind];
  return (!from || flags.has(from)) && (!until || !flags.has(until));
}

/** Below this share of their health, the Monk mends someone. */
const MEND_BELOW = 0.6;

/** Whom the Monk mends now: the lowest share of health below 60% within her reach, -1 when none. */
export function mendTarget(me: Cell, range: number, bodies: readonly { at: Cell; hp: number; max: number }[]): number {
  let best = -1;
  bodies.forEach((b, i) => {
    const share = b.hp / b.max;
    if (b.hp > 0 && share < MEND_BELOW && tileDistance(b.at, me) <= range && (best < 0 || share < bodies[best]!.hp / bodies[best]!.max)) best = i;
  });
  return best;
}

/** On follow, a companion defends the captain against monsters this near them, and keeps this close. */
const GUARD = 4;
const CLOSE = 2;

export type Plan = { do: "strike"; foe: number } | { do: "close"; foe: number } | { do: "go"; to: Cell } | { do: "stay" };

/**
 * What a companion does now, `foes` being the monsters still standing (an index in it names one). Follow: fight what
 * comes near the captain, else keep close. Attack: the captain's target if there is one, else as follow. Hold: only
 * what is in reach of the spot it holds, never leaving it.
 */
export function companionPlan(
  me: Cell,
  kind: CompanionKind,
  order: BandOrder,
  captain: Cell,
  target: number,
  foes: readonly Cell[],
  post: Cell,
): Plan {
  const range = COMPANIONS[kind].range;
  const nearest = (from: Cell, ok: (f: Cell) => boolean): number => {
    let best = -1;
    foes.forEach((f, i) => {
      if (ok(f) && (best < 0 || tileDistance(f, from) < tileDistance(foes[best]!, from))) best = i;
    });
    return best;
  };
  if (order === "hold") {
    const foe = nearest(me, (f) => tileDistance(f, me) <= range);
    if (foe >= 0) return { do: "strike", foe };
    return tileDistance(me, post) === 0 ? { do: "stay" } : { do: "go", to: post };
  }
  // Wren covers the captain with a shot before moving for a closer threat. Corwin intercepts it himself.
  let foe = order === "attack" ? target : -1;
  if (foe < 0 && kind === "archer") {
    foe = nearest(captain, (f) => tileDistance(f, captain) <= GUARD && tileDistance(f, me) <= range);
  }
  if (foe < 0) foe = nearest(captain, (f) => tileDistance(f, captain) <= GUARD);
  if (foe >= 0) return tileDistance(foes[foe]!, me) <= range ? { do: "strike", foe } : { do: "close", foe };
  return tileDistance(me, captain) > CLOSE ? { do: "go", to: captain } : { do: "stay" };
}

/**
 * Who a monster goes for among those it can see (within `aggro`): a Lancer first, who draws it, else the nearest.
 * -1 when none.
 */
export function foeTarget(foe: Cell, aggro: number, bodies: readonly { at: Cell; draws: boolean }[]): number {
  let best = -1;
  bodies.forEach((b, i) => {
    if (tileDistance(b.at, foe) > aggro) return;
    const cur = bodies[best];
    if (!cur || (b.draws && !cur.draws) || (b.draws === cur.draws && tileDistance(b.at, foe) < tileDistance(cur.at, foe))) best = i;
  });
  return best;
}
