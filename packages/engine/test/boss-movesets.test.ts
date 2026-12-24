import { expect, it } from "vitest";
import { bodily, bossAim, bossWindupMs, BOSS_KITS, FLURRY, flurryFor, poiseBack, type BossKit } from "../src/index.ts";

/** What `kit` picks against a mark that keeps `d` tiles off, and the longest it only stood there, in seconds. */
function fight(kit: BossKit, d: number, hp: number, picks = 300): { seen: Set<string>; idle: number } {
  const raging = hp <= (kit.rage?.at ?? 0);
  const seen = new Set<string>();
  let last: string | null = null, recent: string[] = [], t = 0, burnt = 0, food = 3, wait = 0, idle = 0;
  for (let i = 0; i < picks; i++) {
    const sees = { hp, behind: false, recent, food, burning: burnt > t, snared: false, adds: 0, fallen: raging ? 3 : 1 };
    let name: string | undefined = kit.pick(d, last, raging, sees) ?? undefined;
    if (!name) {
      t += 0.25;
      idle = Math.max(idle, (wait += 0.25));
      continue;
    }
    wait = 0;
    seen.add(name);
    for (let chained = false; name; chained = true) {
      const move: BossKit["moves"][string] = kit.moves[name]!;
      t += bossWindupMs(move.windup, raging ? kit.rage!.haste : 1, chained) / 1000;
      const burn = move.snare ? 0 : (move.wake?.burn ?? move.burn ?? 0);
      if (burn) burnt = t + burn;
      if (move.feeds) food--;
      last = name;
      recent = [name, ...recent].slice(0, 5);
      name = move.then;
      if (!name) t += move.recover ?? kit.recover;
    }
  }
  return { seen, idle };
}

it("never lets a mark stand at any near range unanswered", () => {
  for (const [kind, kit] of Object.entries(BOSS_KITS)) {
    for (const hp of [1, kit!.rage?.at, kit!.final?.at]) {
      if (hp === undefined) continue;
      for (let d = 1; d <= 6; d++) expect(fight(kit!, d, hp).idle, `${kind} at ${d}, hp ${hp}`).toBeLessThan(2);
    }
  }
});

it("keeps the Warlord coming at a mark that holds the far end of his hall", () => {
  const lord = BOSS_KITS.warlord!;
  for (const hp of [1, lord.rage!.at, lord.final!.at]) expect(fight(lord, 9, hp).idle).toBe(0);
});

it("gives each late phase more than two answers to a mark at range", () => {
  expect(fight(BOSS_KITS.stoneWarden!, 5, 0.4).seen).toContain("crash");
  expect(fight(BOSS_KITS.stoneWarden!, 1, 0.4).seen).toContain("buffet");
  expect(fight(BOSS_KITS.rampartBull!, 5, 0.4).seen).toContain("stamp");
  expect(fight(BOSS_KITS.shellBelow!, 5, 0.5).seen).toEqual(new Set(["surge", "breach", "spin", "geyser"]));
  expect(fight(BOSS_KITS.warlord!, 5, 0.2).seen).toContain("lunge");
  expect(fight(BOSS_KITS.sunSentinel!, 1, 0.3).seen).toContain("pivot");
});

it("stops a shockwave at a pillar, and only behind it", () => {
  const pillar = { col: 2, row: 0 };
  const aim = bossAim({ shape: "wave", windup: 1, radius: 5, damage: 1 }, { col: 0, row: 0 }, { col: 5, row: 0 }, (c) => c.col !== pillar.col || c.row !== pillar.row);
  expect(aim).not.toContainEqual({ col: 4, row: 0 });
  expect(aim).toContainEqual({ col: 1, row: 0 });
  expect(aim).toContainEqual({ col: -4, row: 0 });
  expect(aim).toContainEqual({ col: 4, row: 3 });
});

it("gives every boss a string for its second phase and an answer to being pressed", () => {
  for (const [kind, kit] of Object.entries(BOSS_KITS)) {
    const string: string[] = [];
    for (let name: string | undefined = kit!.flurry; name; name = kit!.moves[name]!.then) {
      expect(kit!.moves[name], `${kind} ${name}`).toBeDefined();
      expect(string, kind).not.toContain(name);
      string.push(name);
    }
    expect(string.length, kind).toBeGreaterThanOrEqual(3);
    // Each opens with a blow that can be read and parried.
    for (const opener of [kit!.flurry, kit!.answer]) expect(bodily(kit!.moves[opener]!), `${kind} ${opener}`).toBe(true);
    expect(flurryFor(kit!, 1, false, [], false)).toBeUndefined();
    expect(flurryFor(kit!, 1, false, [], true)).toBe(kit!.answer);
    expect(flurryFor(kit!, 1, true, [], false)).toBe(kit!.flurry);
    expect(flurryFor(kit!, 1, true, string, false)).toBeUndefined();
    expect(flurryFor(kit!, FLURRY.near + 1, true, [], true)).toBeUndefined();
  }
});

it("lets a boss shake off its stagger slower as it is hurt, and never below half its health", () => {
  expect(poiseBack(1)).toBeCloseTo(0.6);
  expect(poiseBack(0.75)).toBeCloseTo(1.2);
  expect(poiseBack(0.5)).toBe(Infinity);
});
