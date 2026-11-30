// The task log: the road to the Grey Warlord, step by step, read off what the world remembers. Each line says
// where to go in the land's own place names; docs/world/questline.md "The task log" keeps the same list.

import { areaMap, MAPPED_AREAS, type AreaExit } from "./areas.ts";
import type { AreaId, Land } from "./atlas.ts";
import type { WorldFlag } from "./npcs.ts";

/** A world flag, or a boss's kind once slain. */
export type Fact = WorldFlag | string;

export interface Task {
  id: string;
  title: string;
  /** The land it is done in, whose banner it carries. */
  land: Land;
  /** The area to head for. */
  to: AreaId;
  /** Where to go, in a sentence or two. */
  text: string;
  /** Shown once every one of these holds. */
  after?: readonly Fact[];
  /** Done once any one of these holds. */
  done: readonly Fact[];
  /** What it takes, in order, each ticked off once any of its facts holds. */
  steps: readonly { text: string; done: readonly Fact[] }[];
}

export const TASKS: readonly Task[] = [
  {
    id: "ashore",
    to: "harbour",
    land: "Tidewake",
    steps: [{ text: "Reach Lanternport", done: ["troll", "bullWon"] }],
    title: "Ashore",
    text: "Lanternport is the one hold that kept its fire, and no ship has put in there for three winters. The road to it runs past the Cinder Troll in the Bull's Ring, then on by boat.",
    done: ["troll", "bullWon"],
  },
  {
    id: "highward",
    to: "belfry",
    land: "Highward",
    steps: [
      { text: "Pass the Rampart Boar on the Bull's Wall", done: ["rampartBull"] },
      { text: "Pass the Stone Warden in the Belfry", done: ["stoneWarden"] },
    ],
    title: "Highward Climb",
    text: "Highward fell ward by ward from the outside in, and its walls still stand between Lanternport and Emberwood. From the Burg Gate the road climbs the Ramparts and the Chapel Ward to the Belfry, whose Postern lets down into Emberwood.",
    after: ["ashore"],
    done: ["stoneWarden"],
  },
  {
    id: "emberKey",
    to: "trollpit",
    land: "Emberwood",
    steps: [{ text: "Take the Ember Key from the Ember Bull", done: ["minotaur"] }],
    title: "The Ember Key",
    text: "Highward's steward barred the Keep behind him and ran with its key for the Emberwood road. The Ember Bull has it now, in the Ember Hollow at the end of the Ash Road.",
    after: ["ashore"],
    done: ["minotaur"],
  },
  {
    id: "hornedKey",
    to: "barrow",
    land: "Kingsrest",
    steps: [{ text: "Take the Horned Key from the Barrow King", done: ["barrowKing"] }],
    title: "The Horned Key",
    text: "Kingsrest buried the Horned Key in the King's Barrow, and the Barrow King will not lie down on it. The road runs over the Old Bridge to Stiltwater, along the Fen Causeway to Stillmere, and up the Barrow Path onto the moor.",
    after: ["ashore"],
    done: ["barrowKing"],
  },
  {
    id: "silkKey",
    to: "web",
    land: "Graveroad",
    steps: [
      { text: "Climb down the Old Well", done: ["wellDescended"] },
      { text: "Take the Silk Key from the Weaver", done: ["weaver"] },
    ],
    title: "The Silk Key",
    text: "Lanternport threw the Silk Key down its own Old Well, into the dark where nobody would follow it. The way after it runs down through Underwell to Graveroad, where the Weaver keeps her web.",
    after: ["ashore"],
    done: ["weaver"],
  },
  {
    id: "greyGate",
    to: "greyfall",
    land: "Kingsrest",
    steps: [
      { text: "Carry the Horned Key", done: ["barrowKing"] },
      { text: "Carry the Silk Key", done: ["weaver"] },
      { text: "Pass through the Grey Gate", done: ["greyfallReached"] },
    ],
    title: "The Grey Gate",
    text: "Kingsrest barred the road east at the Grey Gate, on the moor's east edge, to keep the taken in. It was made to take two keys, so that no one hold could open it alone: the Horned Key and the Silk Key, turned together.",
    after: ["barrowKing", "weaver"],
    done: ["greyfallReached"],
  },
  {
    id: "warlord",
    to: "throne",
    land: "Greyfall",
    steps: [{ text: "Fell the Grey Warlord in the Grey Keep", done: ["warlord"] }],
    title: "The Grey Warlord",
    text: "The Grey still falls like ash over Greyfall, and the Grey Warlord sits in the Grey Keep at the top of the Citadel's crag. He was the Citadel's last lord, and he still wears its crown.",
    after: ["greyfallReached"],
    done: ["warlord"],
  },
];

/** The tasks shown for what has happened, open ones first. A task's own id counts as a fact once it is done. */
export function taskLog(facts: ReadonlySet<Fact>): { task: Task; done: boolean; steps: boolean[] }[] {
  const all = new Set(facts);
  const done = (t: Task): boolean => t.done.some((f) => all.has(f));
  for (const t of TASKS) if (done(t)) all.add(t.id);
  const shown = TASKS.filter((t) => (t.after ?? []).every((f) => all.has(f))).map((task) => ({ task, done: done(task), steps: task.steps.map((s) => s.done.some((f) => all.has(f))) }));
  return [...shown.filter((s) => !s.done), ...shown.filter((s) => s.done)];
}

/** The way out of `from` that starts the shortest road to `to`, by the ways open now: a shortcut once opened, a lock once
 *  its keys are carried. A guarded way counts as open, since the road runs through its keeper. Null when there or cut off. */
export function wayOn(from: AreaId, to: AreaId, facts: ReadonlySet<Fact>): AreaExit | null {
  if (from === to) return null;
  const open = (e: AreaExit): boolean => (!e.shut || facts.has(e.shut)) && (e.keys ?? []).every((k) => facts.has(k));
  const first = new Map<AreaId, AreaExit>();
  const queue: AreaId[] = [from];
  const seen = new Set<AreaId>([from]);
  while (queue.length) {
    const at = queue.shift()!;
    if (!MAPPED_AREAS.includes(at)) continue;
    for (const e of areaMap(at).exits) {
      if (seen.has(e.to) || !open(e)) continue;
      seen.add(e.to);
      first.set(e.to, first.get(at) ?? e);
      if (e.to === to) return first.get(to)!;
      queue.push(e.to);
    }
  }
  return null;
}
