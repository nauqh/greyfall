import { describe, expect, it } from "vitest";

import { MAPPED_AREAS, NOTICES, NPCS, TASKS, areaMap, heading, stepsShown, talkKey, taskLog, wayOn, type AreaId } from "../src/index.ts";

const ids = (facts: string[]) => taskLog(new Set(facts)).map((s) => `${s.task.id}${s.done ? "+" : ""}`);

describe("taskLog", () => {
  it("starts with the way ashore", () => {
    expect(ids([])).toEqual(["ashore"]);
  });

  it("ticks Lanternport off once there, not as the Ring is left, and ends ashore at Ferrow's fire", () => {
    const ashore = (facts: string[]) => taskLog(new Set(facts)).find((s) => s.task.id === "ashore")!;
    expect(ashore(["hollis.first", "troll"]).steps).toEqual([true, true, false, false]);
    expect(ashore(["bullWon", "lanternportReached"]).steps).toEqual([false, true, true, false]);
    expect(ids(["troll", "lanternportReached"])).toEqual(["ashore"]);
  });

  it("opens the lands from the fire", () => {
    expect(ids(["lanternportReached", "embersGiven"])).toEqual(["highward", "emberKey", "hornedKey", "silkKey", "ashore+"]);
  });

  it("lists the side roads after the road", () => {
    expect(ids(["lanternportReached", "embersGiven", "minotaur", "wellDescended", "tobinDown"])).toEqual(["highward", "emberKey", "hornedKey", "silkKey", "wheel", "brother", "ashore+"]);
  });

  it("opens a side road on a talk heard", () => {
    expect(ids(["lanternportReached", "embersGiven", "ysolde.first"])).toContain("chapel");
  });

  it("names only talks there are", () => {
    const talks = new Set(NPCS.flatMap((n) => [...n.talks, ...(n.later ?? []).flatMap((s) => s.talks ?? [])].map((t) => talkKey(n, t))));
    const facts = TASKS.flatMap((t) => [...(t.after ?? []), ...(t.done ?? []), ...t.steps.flatMap((s) => s.done), ...(t.more ?? []).flatMap((m) => m.after)]);
    // A contract's facts are the board's (`noticeFacts`), named after its notice.
    const board = (f: string) => NOTICES.some((n) => n.contract && f.startsWith(`${n.id}.`));
    expect(facts.filter((f) => f.includes(".") && !talks.has(f) && !board(f))).toEqual([]);
  });

  it("tells which deed was done, and only that one", () => {
    const told = (id: string, facts: string[]) => taskLog(new Set(facts)).find((s) => s.task.id === id)!.told.join(" ");
    const base = ["lanternportReached", "minotaur", "anselRoused", "ansel.out"];
    expect(told("ansel", [...base, "anselHeld"])).toMatch(/stood in his road/);
    expect(told("ansel", [...base, "anselHeld"])).not.toMatch(/stood aside/);
    expect(told("ansel", [...base, "anselAhead"])).toMatch(/stood aside/);
    const ledger = ["lanternportReached", "wageOwed", "quill.ledger"];
    expect(told("ledger", [...ledger, "ledgerBurned"])).toMatch(/fed it to his stove/);
    expect(told("ledger", [...ledger, "ledgerSaved"])).toMatch(/carried it out/);
    const below = ["lanternportReached", "wellDescended", "tobinDown", "tobin.stay"];
    expect(told("brother", [...below, "tobinHome"])).toMatch(/came back up with you/);
    expect(told("brother", [...below, "tobinStays"])).toMatch(/stayed below/);
  });

  it("logs a contract once taken, a clue a paragraph, and closes it once paid", () => {
    const bear = (facts: string[]) => taskLog(new Set(facts)).find((s) => s.task.id === "northwoodBear");
    expect(bear([])).toBeUndefined();
    expect(bear(["northwoodBear.taken"])!.told).toHaveLength(1);
    const trail = bear(["northwoodBear.taken", "northwoodBear.clue1", "northwoodBear.clue2", "northwoodBear.clue3", "northwoodBear.trail"])!;
    expect([trail.told.length, trail.steps, trail.done]).toEqual([4, [true, false, false], false]);
    const paid = bear(["northwoodBear.taken", "northwoodBear.trail", "northwoodBear.fallen", "northwoodBear.paid"])!;
    expect([paid.steps, paid.done]).toEqual([[true, true, true], true]);
  });

  it("tells a task as far as it has got", () => {
    const told = (facts: string[]) => taskLog(new Set(facts)).find((s) => s.task.id === "brother")!.told.length;
    expect(told(["lanternportReached", "wellDescended", "tobinDown"])).toBe(1);
    expect(told(["lanternportReached", "wellDescended", "tobinDown", "tobin.nook", "tobinDeeper"])).toBe(3);
  });

  it("asks for the Grey Gate only with both keys", () => {
    expect(ids(["lanternportReached", "barrowKing"])).not.toContain("warlord");
    expect(ids(["lanternportReached", "barrowKing", "weaver"])).toContain("warlord");
  });

  it("ticks each step off on its own", () => {
    const silk = taskLog(new Set(["lanternportReached", "embersGiven", "wellDescended"])).find((s) => s.task.id === "silkKey")!;
    expect(silk.steps).toEqual([true, false, false]);
    expect(silk.done).toBe(false);
  });

  it("counts a place on the road reached once a later step is done, and nothing else", () => {
    const of = (id: string, facts: string[]) => taskLog(new Set(["embersGiven", ...facts])).find((s) => s.task.id === id)!;
    expect(of("emberKey", ["minotaur"]).steps).toEqual([true, true, true, false]);
    expect(of("highward", ["rampartBull"]).steps).toEqual([true, false, true, false, false]);
  });

  it("is done once every step is, when it names no end of its own", () => {
    const ember = (facts: string[]) => taskLog(new Set(["embersGiven", ...facts])).find((s) => s.task.id === "emberKey")!;
    expect(ember(["minotaur"]).done).toBe(false);
    expect(ember(["minotaur", "keepReached"]).done).toBe(true);
  });

  it("heads the compass for the step it is on", () => {
    const silk = (facts: string[]) => heading(taskLog(new Set(["embersGiven", ...facts])).find((s) => s.task.id === "silkKey")!);
    expect([silk([]), silk(["wellDescended"]), silk(["wellDescended", "deepsReached"])]).toEqual(["undercroft", "deeps", "web"]);
  });

  it("names only places there are", () => {
    const places = TASKS.flatMap((t) => t.steps.flatMap((s) => s.done)).filter((f) => f.endsWith("Reached") && f !== "lanternportReached");
    expect(places.filter((f) => !MAPPED_AREAS.includes(f.slice(0, -"Reached".length) as AreaId))).toEqual([]);
  });

  it("shows steps only up to the one it is on", () => {
    expect([stepsShown([false, false]), stepsShown([true, false, false]), stepsShown([true, true])]).toEqual([1, 2, 2]);
  });

  it("names only bosses that guard a way", () => {
    const guards = new Set<string>();
    for (const id of ["ring", "bullwall", "belfry", "trollpit", "barrow", "web", "throne"] as AreaId[]) for (const e of areaMap(id).exits) if (e.guard) guards.add(e.guard);
    for (const k of ["troll", "rampartBull", "stoneWarden", "minotaur", "barrowKing", "weaver", "warlord"]) expect(guards).toContain(k);
  });

  it("can reach every task's area from Lanternport once its after holds", () => {
    const facts = new Set<string>(["troll", "minotaur", "barrowKing", "weaver", "greyfallReached", "oldBamboo", "bambooDead"]);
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
