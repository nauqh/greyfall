import { expect, it } from "vitest";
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
