import { FIRES, MAPPED_AREAS } from "@greyfall/engine";

export function checkpoint(raw: string | null | undefined) {
  try {
    const rest = JSON.parse(raw ?? "null");
    return FIRES.find((f) => f.area === rest?.area && f.col === rest.col && f.row === rest.row && MAPPED_AREAS.includes(f.area));
  } catch {
    return undefined;
  }
}

export function resumePath(storage: Storage) {
  const rest = storage.getItem("greyfall.rest");
  const fire = checkpoint(rest);
  // A rest at a fire since moved is followed once the game opens.
  return fire ? `/atlas/${fire.area}?rest` : rest && rest !== "null" ? "/atlas/landing?rest" : "/atlas/landing";
}

export const keys = [
  "band", "bestiary", "xp", "standing", "bought", "class", "flags", "gold", "heard", "hero", "keys", "kindled",
  "levels", "lost", "loot", "met", "moves", "notices", "prologue", "rest", "run", "sackOpened", "slain", "taken",
  "thrown", "tracked", "via", "viaAt", "visited", "worn",
];

export type Snapshot = Record<string, string>;
export type Slot = { player: string; email: string; revision: number; updated: string | null; data: Snapshot };

export const ACTIVE = "greyfall.cloud";

export function journeyStorage() {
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

export function clearJourney(storage: Storage) {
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
