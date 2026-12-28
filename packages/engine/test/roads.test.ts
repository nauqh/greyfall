import { expect, it } from "vitest";

import { AREAS, areaMap, firesCarry, type AreaId } from "../src/index.ts";

/** Every area walked to from `from` with these bosses dead, opening the far side of each way gone through. */
function open(from: AreaId, dead: readonly string[], flags = new Set<string>(["embersGiven"])): Set<AreaId> {
  const seen = new Set<AreaId>([from]);
  for (let more = true; more; ) {
    more = false;
    for (const a of [...seen]) for (const e of areaMap(a).exits) {
      if ((e.guard && !dead.includes(e.guard)) || (e.shut && !flags.has(e.shut)) || !(e.keys ?? []).every((k) => dead.includes(k))) continue;
      if (seen.has(e.to) && (!e.opens || flags.has(e.opens))) continue;
      seen.add(e.to);
      if (e.opens) flags.add(e.opens);
      more = true;
    }
  }
  return seen;
}

it("walks home to Lanternport from wherever the Cinder Troll's fall opens, no bonfire carrying the hero", () => {
  const out = open("landing", ["troll"]);
  expect(out.size).toBeGreaterThan(12);
  for (const a of out) if (AREAS.some((x) => x.id === a)) expect(open(a, ["troll"]).has("harbour"), a).toBe(true);
}, 20_000);

it("opens Emberwood on the boar alone, by the gate Dunn unbars, the Stone Warden still standing", () => {
  const dead = ["troll", "rampartBull"];
  expect(open("harbour", dead).has("emberwood")).toBe(false);
  expect(open("harbour", dead, new Set(["embersGiven", "emberGateOpen"])).has("emberwood")).toBe(true);
}, 20_000);

it("holds the Postern from both sides while the Stone Warden stands, now the wood has another way in", () => {
  const way = (a: AreaId, to: AreaId) => areaMap(a).exits.find((e) => e.name === "The Postern" && e.to === to)!;
  expect(way("burg", "emberwood")).toMatchObject({ guard: "stoneWarden", held: true });
  expect(way("emberwood", "burg").shut).toBe("wardenDead");
}, 20_000);

it("lets the bonfires carry the hero once any piece of the crown is won, not before", () => {
  expect(firesCarry(["troll", "rampartBull", "stoneWarden", "shellBelow"])).toBe(false);
  for (const k of ["minotaur", "barrowKing", "weaver", "oldBamboo", "sunSentinel"]) expect(firesCarry(["troll", k]), k).toBe(true);
});
