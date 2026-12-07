import { describe, expect, it } from "vitest";

import { BEASTS, BOSS_KITS, FAMILIES, FOES, ITEMS, KNOWN, baneOf, bestiary, bestiaryPage, bites, oilFor, slotOf, toggleWorn, type ItemName } from "../src/index.ts";

const oils = (Object.keys(ITEMS) as ItemName[]).filter((i) => slotOf(i) === "oil");

describe("the bestiary", () => {
  it("has a page for every monster that can fall", () => {
    const missing = Object.keys(FOES).filter((k) => !BEASTS[k]);
    expect(missing).toEqual([]);
  });

  it("shows nothing of a kind never felled, its name once felled, its numbers once known", () => {
    expect(bestiaryPage("torch", 0)).toBeNull();
    const once = bestiaryPage("torch", 1)!;
    expect([once.name, once.known, once.facts]).toEqual(["Torch Goblin", false, []]);
    const known = bestiaryPage("torch", KNOWN)!;
    expect(known.known).toBe(true);
    expect(known.facts.join(" ")).toContain("Pitch Oil");
  });

  it("knows a keeper of a way from one fall", () => {
    expect(Object.keys(BOSS_KITS)).toContain("troll");
    expect(bestiaryPage("troll", 1)!.known).toBe(true);
  });

  it("tells what a monster shrugs off", () => {
    expect(bestiaryPage("gnoll", KNOWN)!.facts.join(" ")).toMatch(/strong attack breaks/);
    expect(bestiaryPage("bat", KNOWN)!.facts.join(" ")).toMatch(/only an arrow/);
    expect(bestiaryPage("bear", KNOWN)!.facts.join(" ")).toMatch(/hide/);
  });

  it("lists only what has fallen, in its own order", () => {
    expect(bestiary({ spear: 2, torch: 1 }).map((p) => p.kind)).toEqual(["torch", "spear"]);
  });
});

describe("blade oils", () => {
  it("each bites one family the bestiary knows, and no family has two", () => {
    const families = oils.map((o) => (ITEMS[o] as { bane: { family: string } }).bane.family);
    for (const f of families) expect(Object.keys(FAMILIES)).toContain(f);
    expect(new Set(families).size).toBe(families.length);
  });

  it("is on the blade one at a time, and only once owned", () => {
    const worn = toggleWorn(toggleWorn({ charms: [] }, "Pitch Oil"), "Grave Oil");
    expect(worn.oil).toBe("Grave Oil");
    expect(baneOf(worn, new Set())).toBeUndefined();
    const bane = baneOf(worn, new Set(["Grave Oil"]));
    expect(bites(bane, "skull")).toBe(true);
    expect(bites(bane, "torch")).toBe(false);
    expect(oilFor("goblin")).toBe("Pitch Oil");
  });
});
