import { describe, expect, it } from "vitest";

import { MAPPED_AREAS, areaMap, districtOf, playMap, playMapId, savedCell } from "../src/areas.ts";
import { shown, type Dweller } from "../src/atlas.ts";
import { HAILS, hailsOf, living } from "../src/hails.ts";
import { NPCS, type WorldFlag } from "../src/npcs.ts";
import { standings } from "../src/standing.ts";

const lines = Object.values(HAILS).flatMap((hs) => hs.map((h) => h.line));
/** The unnamed living of every map as it is played, joined to its neighbours. */
const folk = [...new Set(MAPPED_AREAS.map(playMapId))].map(playMap).flatMap((map) => map.dwellers.filter(living).map((d) => ({ d, map })));
const at = ({ d, map }: (typeof folk)[number]): string =>
  `${savedCell(map, d).area}, ${districtOf(map, Math.round(d.col), Math.round(d.row))?.name}: ${d.color} ${d.kind} ${d.act}`;
const stranger = standings(new Set());
const honoured = stranger.map((s) => ({ ...s, rank: 3 }));
const lit: WorldFlag[] = ["embersGiven"];
const rung: WorldFlag[] = [...lit, "wardenDead", "oldLiftDown", "sistersStair"];
const east: WorldFlag[] = [...rung, "trollKey", "crownTold", "emberGateOpen", "moorGateOpen", "sallyPortOpen", "hoistOpen", "watchLiftOpen", "hornedKey", "weaverDead", "bambooDead", "sentinelDead", "greyfallReached"];
const after: WorldFlag[] = [...east, "shellDead", "warlordDead"];

describe("what the unnamed call out", () => {
  it.each([["ashore", []], ["the fire lit", lit], ["the bell rung", rung], ["the road east", east], ["the Warlord dead", after]] as const)("leaves none of the living with nothing to say: %s", (_, happened) => {
    const flags = new Set<WorldFlag>(happened);
    expect(folk.filter(({ d, map }) => shown(d, flags) && !hailsOf(d, map, flags, stranger).length).map(at)).toEqual([]);
  });

  it("is never heard from the taken, nor from a foe", () => {
    for (const area of MAPPED_AREAS) for (const d of areaMap(area).dwellers) if (d.color === "black" || d.kind === "skull") expect(living(d)).toBe(false);
  });

  it("has someone to say every line, in a place there is", () => {
    const flagsOf = (x: { when?: Dweller["when"] }): WorldFlag[] => [x.when ?? []].flat() as WorldFlag[];
    const heard = new Set(
      folk.flatMap(({ d, map }) =>
        [...new Set(Object.values(HAILS).flat().map((h) => flagsOf(h).join()))].flatMap((when) => {
          const flags = new Set([...(when.split(",").filter(Boolean) as WorldFlag[]), ...flagsOf(d)]);
          return shown(d, flags) ? hailsOf(d, map, flags, honoured).map((h) => h.line) : [];
        }),
      ),
    );
    expect(lines.filter((l) => !heard.has(l))).toEqual([]);
    for (const area of MAPPED_AREAS) {
      const places = ["", ...areaMap(area).districts.map((d) => d.name)];
      for (const h of HAILS[area] ?? []) expect(places).toEqual(expect.arrayContaining([h.at ?? ""].flat()));
    }
  });

  it("is one short line, said by nobody else", () => {
    expect(lines.filter((l) => l.length > 80)).toEqual([]);
    expect(new Set(lines).size).toBe(lines.length);
    const named = JSON.stringify(NPCS);
    expect(lines.filter((l) => named.includes(l))).toEqual([]);
  });
});
