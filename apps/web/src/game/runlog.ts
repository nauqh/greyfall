import { journeyStorage } from "../shared/journey";
// A playthrough kept area by area for tuning: time, deaths, gold and level on arrival. Read at /atlas/run.

import type { AreaId } from "@greyfall/engine";

export interface Visit {
  area: AreaId;
  secs: number;
  goldIn: number;
  levelIn: number;
  kills: number;
  /** The kind that felled the hero, each death. */
  deaths: string[];
  felled: string[];
}

export const RUN = "greyfall.run";
let visits: Visit[] | null = null;
let unsaved = 0;

export function runLog(): Visit[] {
  try {
    return JSON.parse(journeyStorage().getItem(RUN) ?? "[]") as Visit[];
  } catch {
    return [];
  }
}

function save(): void {
  unsaved = 0;
  try {
    if (visits) journeyStorage().setItem(RUN, JSON.stringify(visits));
  } catch {}
}

/** A rest or a death that wakes in the same area goes on with its visit. */
export function runEnter(area: AreaId, gold: number, level: number): void {
  visits = runLog();
  if (visits.at(-1)?.area !== area) visits.push({ area, secs: 0, goldIn: gold, levelIn: level, kills: 0, deaths: [], felled: [] });
  save();
}

/** The dev route's jumps would only muddy the run. */
export function runOff(): void {
  visits = null;
}

export function runTick(ms: number): void {
  const v = visits?.at(-1);
  if (!v) return;
  v.secs += ms / 1000;
  if ((unsaved += ms) > 5000) save();
}

export function runKill(): void {
  const v = visits?.at(-1);
  if (v) v.kills += 1;
}

export function runDeath(by: string): void {
  visits?.at(-1)?.deaths.push(by);
  save();
}

export function runFelled(kind: string): void {
  visits?.at(-1)?.felled.push(kind);
  save();
}
