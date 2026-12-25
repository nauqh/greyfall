import { FIRES, MAPPED_AREAS } from "@greyfall/engine";

export function checkpoint(raw: string | null | undefined) {
  try {
    const rest = JSON.parse(raw ?? "null");
    return FIRES.find((f) => f.area === rest?.area && f.col === rest.col && f.row === rest.row && MAPPED_AREAS.includes(f.area));
  } catch {
    return undefined;
  }
}

export function resumePath(storage: Pick<Storage, "getItem">) {
  const rest = storage.getItem("greyfall.rest");
  const fire = checkpoint(rest);
  // A rest at a fire since moved is followed once the game opens.
  return fire ? `/atlas/${fire.area}?rest` : rest && rest !== "null" ? "/atlas/landing?rest" : "/atlas/landing";
}

export const keys = [
  "band", "bestiary", "xp", "standing", "bought", "class", "flags", "gold", "heard", "hero", "keys", "kindled", "left",
  "levels", "lost", "loot", "met", "moves", "notices", "prologue", "rest", "run", "sackOpened", "slain", "taken",
  "thrown", "tracked", "via", "viaAt", "visited", "worn",
];

type Spot = { area: string; col: number; row: number };

/** Saves the bonfire rested at. Going in to the Ingle keeps the one left behind, to go back out by. */
export function setRest(storage: Pick<Storage, "getItem" | "setItem">, spot: Spot): void {
  const was = storage.getItem("greyfall.rest");
  if (spot.area === "ingle" && checkpoint(was) && checkpoint(was)!.area !== "ingle") storage.setItem("greyfall.left", was!);
  storage.setItem("greyfall.rest", JSON.stringify(spot));
}

export type Snapshot = Record<string, string>;
export type Slot = { player: string; email: string; revision: number; updated: string | null; data: Snapshot };

export const ACTIVE = "greyfall.cloud";

/** The boss playtest's save, gone with the page: a visitor's own journey is never read or written there. */
const trial = new Map<string, string>();
const trialStorage: Pick<Storage, "getItem" | "setItem" | "removeItem"> = {
  getItem: (key) => trial.get(key) ?? null,
  setItem: (key, value) => void trial.set(key, value),
  removeItem: (key) => void trial.delete(key),
};

export function journeyStorage() {
  if (location.pathname.startsWith("/boss")) return trialStorage;
  return !location.pathname.startsWith("/atlas/dev") && sessionStorage.getItem(ACTIVE) ? sessionStorage : localStorage;
}

export function snapshot(storage: Storage): Snapshot {
  const data: Snapshot = {};
  for (const key of keys) {
    const value = storage.getItem("greyfall." + key);
    if (value !== null) data[key] = value;
  }
  return data;
}

export function clearJourney(storage: Pick<Storage, "removeItem">) {
  for (const key of keys) storage.removeItem("greyfall." + key);
}

export function openSlot(slot: Slot) {
  sessionStorage.removeItem(ACTIVE);
  clearJourney(sessionStorage);
  for (const key of keys) {
    if (slot.data[key] !== undefined) sessionStorage.setItem("greyfall." + key, slot.data[key]);
  }
  sessionStorage.setItem(ACTIVE, JSON.stringify({ player: slot.player, revision: slot.revision, saved: JSON.stringify(snapshot(sessionStorage)) }));
}
