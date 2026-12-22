import { expect, it } from "vitest";
import { bossAim } from "../src/hero.ts";
import { champions } from "../src/bosses/champions.ts";

const sight = { snared: false, adds: 0, fallen: 0 };
const guard = champions.sunSentinel!;
const lord = champions.warlord!;

it("turns on a flanker once, then leaves a gap to punish the thrust", () => {
  const flank = { ...sight, behind: true };
  expect(guard.pick(1, "thrust", false, flank)).toBe("pivot");
  expect(guard.pick(1, "thrust", false, { ...flank, recent: ["thrust", "sunburst", "pivot"] })).not.toBe("pivot");
  expect(guard.pick(3, "thrust", false, sight)).toBe("sunburst");
  expect(guard.pick(5, "thrust", false, sight)).toBe("sunfire");
  expect(guard.pick(8, null, false, { ...sight, burning: true })).toBeNull();
  expect(guard.pick(2, "back", true, flank)).toBe("flare");
});

it("takes chip damage through the shield and full hits during recovery", () => {
  const shield = guard.shield!;
  expect(shield(20, true, false, false)).toEqual({ damage: 3, guarded: true, pressure: 0 });
  expect(shield(2, true, false, false).damage).toBe(1);
  expect(shield(20, true, true, false)).toMatchObject({ damage: 20, guarded: false });
  for (const recovering of [true, false]) {
    expect(shield(20, false, recovering, false)).toMatchObject({ damage: 30, guarded: false });
  }
});

it("breaks a fresh guard on the third blocked heavy", () => {
  const hit = guard.shield!(40, true, false, true);
  expect(hit.damage).toBe(6);
  expect(Math.ceil(guard.stagger! / hit.pressure)).toBe(3);
});

it("calls two tower volleys on separate marks, then gives the player a break", () => {
  expect(guard.pick(6, null, false, sight)).toBe("volley");
  expect(guard.pick(2, "sunburst", false, sight)).toBe("volley");
  expect(guard.pick(4, "dawn", true, sight)).toBe("volley");
  const first = guard.moves.volley!;
  const next = guard.moves[first.then!]!;
  const self = { col: 0, row: 0 }, start = { col: 5, row: 1 }, dodge = { col: 5, row: 4 };
  const aim = bossAim(first, self, start, () => true);
  expect(aim).toHaveLength(9);
  expect(aim).not.toContainEqual(dodge);
  expect(bossAim(next, self, dodge, () => true)).toContainEqual(dodge);
  expect(next.then).toBeUndefined();
  expect(guard.pick(4, "dawn", true, { ...sight, recent: ["dawn", first.then!] })).not.toBe("volley");
});

it("reads the retreat after a cleave before committing to the crown", () => {
  for (const [distance, move] of [[1, "backhand"], [5, "lunge"]] as const) {
    expect(lord.pick(distance, "cleave", false, sight)).toBe(move);
    expect(lord.moves[move]!.then).toBe("crown");
  }
  expect(lord.pick(9, "cleave", false, sight)).toBe("crown");
  expect(lord.moves.crown!.relief).toBeGreaterThan(0);
});

it("opens the last phase with a visible ring and fights alone", () => {
  const { at, opener } = lord.final!;
  expect(lord.moves[opener]).toMatchObject({ shape: "ring", then: "crown" });
  expect(Object.values(lord.moves).some(m => m.summon)).toBe(false);
  expect(lord.pick(5, "crown", true, { ...sight, hp: at + 0.01 })).toBe("frost");
  const final = { ...sight, hp: at };
  expect(lord.pick(5, "crown", true, final)).toBe("pursuit");
  expect(lord.pick(1, "crown", true, final)).toBe("sweep");
  expect(lord.pick(1, "crown", true, { ...final, recent: ["crown", "winter"] })).toBe("cleave");
});
