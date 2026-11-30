import { describe, expect, it } from "vitest";

import { TASKS, areaMap, taskLog, wayOn, type AreaId } from "../src/index.ts";

const ids = (facts: string[]) => taskLog(new Set(facts)).map((s) => `${s.task.id}${s.done ? "+" : ""}`);

describe("taskLog", () => {
  it("starts with the way ashore", () => {
    expect(ids([])).toEqual(["ashore"]);
  });

  it("opens the lands once ashore, by either way off the Landing", () => {
    expect(ids(["troll"])).toEqual(["highward", "emberKey", "hornedKey", "silkKey", "ashore+"]);
    expect(ids(["bullWon"])).toEqual(ids(["troll"]));
  });

  it("asks for the Grey Gate only with both keys", () => {
    expect(ids(["troll", "barrowKing"])).not.toContain("greyGate");
    expect(ids(["troll", "barrowKing", "weaver"])).toContain("greyGate");
  });

  it("ticks each step off on its own", () => {
    const silk = taskLog(new Set(["troll", "wellDescended"])).find((s) => s.task.id === "silkKey")!;
    expect(silk.steps).toEqual([true, false]);
    expect(silk.done).toBe(false);
  });

  it("names only bosses that guard a way", () => {
    const guards = new Set<string>();
    for (const id of ["ring", "bullwall", "belfry", "trollpit", "barrow", "web", "throne"] as AreaId[]) for (const e of areaMap(id).exits) if (e.guard) guards.add(e.guard);
    for (const k of ["troll", "rampartBull", "stoneWarden", "minotaur", "barrowKing", "weaver", "warlord"]) expect(guards).toContain(k);
  });

  it("can reach every task's area from Lanternport once its after holds", () => {
    const facts = new Set<string>(["troll", "barrowKing", "weaver", "greyfallReached"]);
    for (const t of TASKS) if (t.to !== "harbour") expect(wayOn("harbour", t.to, facts), t.id).not.toBeNull();
    // Builds every area's map on the way.
  }, 20_000);
});

describe("wayOn", () => {
  const none = new Set<string>();

  it("names the first way out on the road", () => {
    expect(wayOn("chapel", "belfry", none)?.name).toBe("The Bell Stair");
    expect(wayOn("harbour", "belfry", none)?.name).toBe("Burg Gate");
  });

  it("takes a shortcut only once opened", () => {
    expect(wayOn("harbour", "barrowmoor", none)?.name).toBe("Old Bridge");
    expect(wayOn("harbour", "barrowmoor", new Set(["moorGateOpen"]))?.name).toBe("Moor Gate");
  });

  it("is null when there", () => {
    expect(wayOn("web", "web", none)).toBeNull();
  });
});
