import { describe, expect, it } from "vitest";

import { NOTICES, NPCS, RANKS, greeting, holdOf, price, rankIn, standings } from "../src/index.ts";

const of = (facts: string[]) => standings(new Set(facts));

describe("standing", () => {
  it("starts a stranger in every hold", () => {
    expect(of([]).map((s) => [s.name, RANKS[s.rank]])).toEqual([
      ["Lanternport", "Stranger"],
      ["Tinker Town", "Stranger"],
    ]);
  });

  it("rises in the hold the deed was done for, and only there", () => {
    const s = of(["hoistOpen", "oldBamboo"]);
    expect(rankIn(s, "tinker")).toBe(2);
    expect(rankIn(s, "lanternport")).toBe(0);
  });

  it("counts a notice paid for Lanternport, a contract twice over", () => {
    const plain = NOTICES.find((n) => !n.contract)!;
    const contract = NOTICES.find((n) => n.contract)!;
    const pts = (facts: string[]) => of(facts).find((s) => s.hold === "lanternport")!.points;
    expect(pts([`${contract.id}.paid`])).toBe(2 * pts([`${plain.id}.paid`]));
  });

  it("tells how far the next rank is, and nothing past the top", () => {
    const lantern = (facts: string[]) => of(facts).find((s) => s.hold === "lanternport")!;
    expect(lantern([]).next).toBeGreaterThan(0);
    const all = ["embersGiven", "rampartBull", "stoneWarden", "minotaur", "moorGateOpen", "watchLiftOpen", "corwin.forty", "ysolde.ash", "warlord"];
    expect([lantern(all).rank, lantern(all).next]).toEqual([3, null]);
  });

  it("can reach the top in every hold", () => {
    const every = new Set([...NOTICES.map((n) => `${n.id}.paid`), "embersGiven", "rampartBull", "stoneWarden", "minotaur", "moorGateOpen", "watchLiftOpen", "corwin.forty", "ysolde.ash", "warlord", "hoistOpen", "oldBamboo", "moss.hoisted"]);
    expect(standings(every).map((s) => s.rank)).toEqual([3, 3]);
  });
});

describe("a merchant of a hold", () => {
  it("sells cheaper the higher it stands, to the nearest 5, never free", () => {
    expect([0, 1, 2, 3].map((r) => price(400, r))).toEqual([400, 380, 360, 320]);
    expect(price(5, 3)).toBe(5);
    expect(price(0, 3)).toBe(0);
  });

  it("greets warmer as standing rises, and each of a hold's merchants has the words", () => {
    const merchants = NPCS.filter((n) => n.shop?.hold);
    expect(merchants.map((n) => n.id).sort()).toEqual(["brenna", "mags", "nim"]);
    for (const m of merchants) {
      expect(m.greets).toHaveLength(3);
      expect(greeting(m, 0)).toBe(m.greet);
      expect(greeting(m, 3)).toBe(m.greets![2]);
    }
  });

  it("puts each merchant in their own hold's lands, and the wilds in none", () => {
    for (const m of NPCS.filter((n) => n.shop?.hold)) expect(holdOf(m.area)).toBe(m.shop!.hold);
    expect(holdOf("harbour")).toBe("lanternport");
    expect(holdOf("deeps")).toBeUndefined();
  });
});
