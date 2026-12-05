// Standing in a hold, after Kingdom Come: what its folk make of the wanderer, read off what the wanderer has done for
// them. It is never kept on its own: the facts the quest log reads (flags, keepers felled, talks heard, notices paid) are
// weighed afresh each time, so it can only rise, and a merchant of the hold sells cheaper the higher it stands.

import { AREAS, type AreaId, type Land } from "./atlas.ts";
import { NOTICES } from "./notices.ts";
import type { Fact } from "./quests.ts";

/** The holds that keep a merchant: Lanternport (the Ward's smith, the Burg's peddler) and Tinker Town on Brasscrag. */
export const HOLDS = { lanternport: "Lanternport", tinker: "Tinker Town" } as const;
export type Hold = keyof typeof HOLDS;

/** The lands each hold's folk live in: the city's Ward and Burg stand in Highward, over Lanternport. */
const HOLD_LANDS: Record<Hold, readonly Land[]> = { lanternport: ["Lanternport", "Highward"], tinker: ["Brasscrag"] };

/** The hold an area belongs to, if any. */
export function holdOf(area: AreaId): Hold | undefined {
  const land = AREAS.find((a) => a.id === area)?.land;
  return (Object.keys(HOLD_LANDS) as Hold[]).find((h) => land && HOLD_LANDS[h].includes(land));
}

/** The words for a standing, lowest first. */
export const RANKS = ["Stranger", "Known", "Trusted", "Honoured"] as const;

/** Points each hold needs for Known, Trusted and Honoured. */
const AT: Record<Hold, readonly [number, number, number]> = { lanternport: [6, 20, 40], tinker: [5, 15, 30] };

/** The share off a hold's merchants' prices at each rank. */
export const OFF = [0, 0.05, 0.1, 0.2] as const;

/** What each deed is worth to a hold. A notice or contract paid at the Lane House counts for Lanternport besides. */
const DEEDS: Record<Hold, Readonly<Record<string, number>>> = {
  lanternport: {
    embersGiven: 2, // Ferrow's fire lit again
    rampartBull: 6, // the Bull's Wall cleared
    stoneWarden: 6, // the bell quiet
    minotaur: 8, // the Ember Key home
    moorGateOpen: 3,
    watchLiftOpen: 3,
    "corwin.forty": 8, // the fortieth of the garrison found
    "ysolde.ash": 6, // Mother Ysolde home in the Upper Town
    tobinHome: 5, // Tobin back at the Old Well's rope
    anselHeld: 4, // Ansel back on the Keep's wall
    warlord: 15,
  },
  tinker: {
    hoistOpen: 5, // the Hoist unbarred for the town
    oldBamboo: 15, // the rock quiet again
    "moss.hoisted": 10, // the lift turning under Moss
  },
};
const NOTICE = 4;
const CONTRACT = 8;

export interface Standing {
  hold: Hold;
  name: string;
  points: number;
  /** Index into `RANKS`. */
  rank: number;
  /** Points to the next rank; null at the top. */
  next: number | null;
}

/** Each hold's standing from the facts that hold. */
export function standings(facts: ReadonlySet<Fact>): Standing[] {
  return (Object.keys(HOLDS) as Hold[]).map((hold) => {
    let points = Object.entries(DEEDS[hold]).reduce((n, [f, w]) => n + (facts.has(f) ? w : 0), 0);
    if (hold === "lanternport") for (const n of NOTICES) if (facts.has(`${n.id}.paid`)) points += n.contract ? CONTRACT : NOTICE;
    const at = AT[hold];
    const rank = at.filter((p) => points >= p).length;
    return { hold, name: HOLDS[hold], points, rank, next: rank < at.length ? at[rank]! - points : null };
  });
}

/** A hold's rank among `standings`, 0 for none. */
export function rankIn(standings: readonly Standing[], hold: Hold | undefined): number {
  return hold ? (standings.find((s) => s.hold === hold)?.rank ?? 0) : 0;
}

/** A good's price at `rank`, rounded to the nearest 5 gold, never under 5. */
export function price(cost: number, rank: number): number {
  return cost <= 0 ? cost : Math.max(5, Math.round((cost * (1 - OFF[rank]!)) / 5) * 5);
}

/** A merchant's word on seeing the wanderer: the warmer one their hold's standing has earned, else their own. */
export function greeting(npc: { greet: string; greets?: readonly string[] }, rank: number): string {
  return (rank > 0 && npc.greets?.[rank - 1]) || npc.greet;
}
