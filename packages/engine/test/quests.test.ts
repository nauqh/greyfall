import { describe, expect, it } from "vitest";

import { MAPPED_AREAS, NOTICES, NPCS, QUESTS, areaMap, heading, taskOn, tasksShown, talkKey, questLog, wayOn, type AreaId } from "../src/index.ts";

const ids = (facts: string[]) => questLog(new Set(facts)).map((s) => `${s.quest.id}${s.done ? "+" : ""}`);

describe("questLog", () => {
  it("starts with the way ashore", () => {
    expect(ids([])).toEqual(["ashore"]);
  });

  it("ticks Lanternport off once there, not as the Ring is left, and ends ashore at Ferrow's fire", () => {
    const ashore = (facts: string[]) => questLog(new Set(facts)).find((s) => s.quest.id === "ashore")!;
    expect(ashore(["hollis.first", "troll"]).tasks).toEqual([true, true, false, false]);
    expect(ashore(["bullWon", "lanternportReached"]).tasks).toEqual([false, true, true, false]);
    expect(ids(["troll", "lanternportReached"])).toEqual(["ashore"]);
  });

  it("opens the lands from the fire", () => {
    expect(ids(["lanternportReached", "embersGiven"])).toEqual(["highward", "emberKey", "ashore+"]);
  });

  it("puts all three ways out of town in the log once Ferrow has told of them", () => {
    expect(ids(["embersGiven", "ferrow.ways"])).toEqual(["highward", "coast", "well", "emberKey", "ashore+"]);
  });

  it("gives the lords' roads only once Bede has named the crown", () => {
    expect(ids(["lanternportReached", "embersGiven", "minotaur", "keepReached"])).not.toContain("crown");
    expect(ids(["lanternportReached", "embersGiven", "minotaur", "keepReached", "bede.first"])).toEqual(expect.arrayContaining(["crown", "hornedKey", "silkKey"]));
  });

  it("lists the side roads after the road", () => {
    expect(ids(["lanternportReached", "embersGiven", "minotaur", "wellDescended", "tobinDown"])).toEqual(["highward", "emberKey", "wheel", "brother", "ashore+"]);
  });

  it("opens a side road on a talk heard", () => {
    expect(ids(["lanternportReached", "embersGiven", "ysolde.first"])).toContain("chapel");
  });

  it("names only talks there are", () => {
    const talks = new Set(NPCS.flatMap((n) => [...n.talks, ...(n.later ?? []).flatMap((s) => s.talks ?? [])].map((t) => talkKey(n, t))));
    const facts = QUESTS.flatMap((t) => [...(t.after ?? []), ...(t.done ?? []), ...t.tasks.flatMap((s) => s.done), ...(t.more ?? []).flatMap((m) => m.after)]);
    // A contract's facts are the board's (`noticeFacts`), named after its notice.
    const board = (f: string) => NOTICES.some((n) => n.contract && f.startsWith(`${n.id}.`));
    expect(facts.filter((f) => f.includes(".") && !talks.has(f) && !board(f))).toEqual([]);
  });

  it("tells which deed was done, and only that one", () => {
    const told = (id: string, facts: string[]) => questLog(new Set(facts)).find((s) => s.quest.id === id)!.told.join(" ");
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

  it("keeps the landing witnesses out of the sky journal until heard", () => {
    const sky = (...facts: string[]) => questLog(new Set(["bambooDead", "brokenSpanDown", ...facts])).find((s) => s.quest.id === "sky")!.told.join(" ");
    expect(sky()).not.toMatch(/Moss|Ansel/);
    expect(sky("moss.span")).toContain("Wick");
    expect(sky("ansel.gates")).toContain("Ansel");
  });

  it("logs a contract once taken, a clue a paragraph, and closes it once paid", () => {
    const bear = (facts: string[]) => questLog(new Set(facts)).find((s) => s.quest.id === "northwoodBear");
    expect(bear([])).toBeUndefined();
    expect(bear(["northwoodBear.taken"])!.told).toHaveLength(1);
    const trail = bear(["northwoodBear.taken", "northwoodBear.clue1", "northwoodBear.clue2", "northwoodBear.clue3", "northwoodBear.trail"])!;
    expect([trail.told.length, trail.tasks, trail.done]).toEqual([4, [true, false, false], false]);
    const paid = bear(["northwoodBear.taken", "northwoodBear.trail", "northwoodBear.fallen", "northwoodBear.paid"])!;
    expect([paid.tasks, paid.done]).toEqual([[true, true, true], true]);
  });

  it("tells a quest as far as it has got", () => {
    const told = (facts: string[]) => questLog(new Set(facts)).find((s) => s.quest.id === "brother")!.told.length;
    expect(told(["lanternportReached", "wellDescended", "tobinDown"])).toBe(1);
    expect(told(["lanternportReached", "wellDescended", "tobinDown", "tobin.nook", "tobinDeeper"])).toBe(3);
  });

  it("asks for the Warlord only once the crown is whole", () => {
    const told = ["lanternportReached", "bede.first", "barrowKing", "weaver"];
    expect(ids(told)).not.toContain("warlord");
    expect(ids([...told, "oldBamboo", "sunSentinel"])).toContain("warlord");
  });

  it("ticks each task off on its own", () => {
    const silk = questLog(new Set(["lanternportReached", "embersGiven", "bede.first", "wellDescended"])).find((s) => s.quest.id === "silkKey")!;
    expect(silk.tasks).toEqual([true, false, false]);
    expect(silk.done).toBe(false);
  });

  it("counts a place on the road reached once a later task is done, and nothing else", () => {
    const of = (id: string, facts: string[]) => questLog(new Set(["embersGiven", ...facts])).find((s) => s.quest.id === id)!;
    expect(of("emberKey", ["minotaur"]).tasks).toEqual([true, true, true, false, false]);
    expect(of("highward", ["rampartBull"]).tasks).toEqual([true, false, true, false, false]);
  });

  it("is done once every task is, when it names no end of its own", () => {
    const ember = (facts: string[]) => questLog(new Set(["embersGiven", ...facts])).find((s) => s.quest.id === "emberKey")!;
    expect(ember(["minotaur"]).done).toBe(false);
    expect(ember(["minotaur", "keepReached"]).done).toBe(false);
    expect(ember(["minotaur", "keepReached", "bede.first"]).done).toBe(true);
  });

  it("runs Ansel's road past the choice, and closes it once every task is done", () => {
    const ansel = (facts: string[]) => questLog(new Set(["anselRoused", ...facts])).find((s) => s.quest.id === "ansel")!;
    expect(ansel(["ansel.out", "anselHeld"]).done).toBe(false);
    expect(ansel(["ansel.out", "anselAhead", "throneReached"]).done).toBe(true);
    expect(ansel(["warlordDead"]).done).toBe(true);
  });

  it("closes Wren's road at the bluff, taken along or not", () => {
    const wren = (facts: string[]) => questLog(new Set(["wren.first", ...facts])).find((s) => s.quest.id === "wren")!;
    expect(wren(["wren.goblins", "wrenJoined"]).done).toBe(false);
    expect(wren(["wren.bluff"]).done).toBe(true);
  });

  it("opens the Ember Gate's road on Dunn's first talk", () => {
    expect(ids(["dunn.first"])).toContain("emberGate");
    expect(ids(["dunn.first", "emberGateOpen", "dunn.watch", "dunn.steward", "dunn.bull"])).toContain("emberGate+");
  });

  it("passes by a talk never heard once a later task is done", () => {
    const climb = questLog(new Set(["embersGiven", "rampartBull"])).find((s) => s.quest.id === "highward")!;
    expect(taskOn(climb.tasks)).toBe(3);
    expect(heading(climb)).toBe("burg");
    expect([taskOn([false, false]), taskOn([true, false]), taskOn([false, true]), tasksShown([false, true])]).toEqual([0, 1, -1, 2]);
  });

  it("heads the compass for the task it is on", () => {
    const silk = (facts: string[]) => heading(questLog(new Set(["embersGiven", "bede.first", ...facts])).find((s) => s.quest.id === "silkKey")!);
    expect([silk([]), silk(["wellDescended"]), silk(["wellDescended", "deepsReached"])]).toEqual(["undercroft", "deeps", "web"]);
  });

  it("names only places there are", () => {
    // An area, or a quarter of the task's area that was a place of its own before it was grown onto it.
    const place = (f: string, to?: AreaId): boolean => {
      const id = f.slice(0, -"Reached".length);
      return MAPPED_AREAS.includes(id as AreaId) || (!!to && areaMap(to).districts.some((d) => d.ward === id));
    };
    const wrong = QUESTS.flatMap((t) => t.tasks.flatMap((s) => s.done.filter((f) => f.endsWith("Reached") && f !== "lanternportReached" && !place(f, s.to))));
    expect(wrong).toEqual([]);
  });

  it("shows tasks only up to the one it is on", () => {
    expect([tasksShown([false, false]), tasksShown([true, false, false]), tasksShown([true, true])]).toEqual([1, 2, 2]);
  });

  it("names only bosses that guard a way", () => {
    const guards = new Set<string>();
    for (const id of ["ring", "burg", "emberwood", "barrow", "web", "throne"] as AreaId[]) for (const e of areaMap(id).exits) if (e.guard) guards.add(e.guard);
    for (const k of ["troll", "rampartBull", "stoneWarden", "minotaur", "barrowKing", "weaver", "warlord"]) expect(guards).toContain(k);
  });

  it("can reach every quest's area from Lanternport once its after holds", () => {
    const facts = new Set<string>(["troll", "minotaur", "barrowKing", "weaver", "greyfallReached", "oldBamboo", "bambooDead", "sunSentinel", "bede.first"]);
    for (const t of QUESTS) if (t.to !== "harbour") expect(wayOn("harbour", t.to, facts), t.id).not.toBeNull();
    // Builds every area's map on the way.
  }, 20_000);

  it("keeps the Grey Keep shut, by the Grey Gate, the Sky Bridge or the Throne Stair, while any lord lives", () => {
    const all = ["troll", "minotaur", "barrowKing", "weaver", "oldBamboo", "bambooDead", "sunSentinel"];
    for (const lord of ["barrowKing", "weaver", "oldBamboo", "sunSentinel"]) expect(wayOn("harbour", "throne", new Set(all.filter((f) => f !== lord))), lord).toBeNull();
  }, 20_000);
});

describe("wayOn", () => {
  const none = new Set<string>();

  it("names the first way out on the road", () => {
    expect(wayOn("harbour", "burg", none)?.name).toBe("Burg Gate");
  });

  it("takes a shortcut only once opened", () => {
    expect(wayOn("harbour", "barrowmoor", none)?.name).toBe("Old Bridge");
    expect(wayOn("harbour", "barrowmoor", new Set(["moorGateOpen"]))?.name).toBe("Moor Gate");
  });

  it("is null when there", () => {
    expect(wayOn("web", "web", none)).toBeNull();
  });
});
