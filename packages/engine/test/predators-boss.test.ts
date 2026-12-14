import { expect, it } from "vitest";
import { predators } from "../src/bosses/predators.ts";

const calm = { snared: false, adds: 0, fallen: 0 };

it("banks past a flanker and doubles back with its mate, resting the combo between passes", () => {
  const kit = predators.stoneWarden!;
  expect(kit.pick(2, null, false, { ...calm, behind: true })).toBe("bank");
  expect(kit.pick(5, "mate", true, { ...calm, adds: 1 })).toBe("bank");
  expect(kit.moves.bank).toMatchObject({ flies: true, past: 3, then: "swoop" });
  expect(kit.moves.swoop!.then).toBe("rubble");
  expect(kit.pick(5, "dive", true, { ...calm, adds: 1, recent: ["dive", "rubble", "swoop", "bank"] })).toBe("swoop");
  expect(kit.pick(5, "dive", true, calm)).toBe("swoop");
});

it("hunts along the thread and never calls brood in the last phase", () => {
  const kit = predators.weaver!;
  expect(kit.pick(5, "leap", true, calm)).toBe("thread");
  expect(kit.moves.thread).toMatchObject({ shape: "trail", snare: 0.4 });
  expect(kit.pick(5, "thread", true, calm)).toBe("leap");
  expect(kit.pick(5, "thread", true, { ...calm, snared: true })).toBe("pounce");
  expect(kit.pick(5, "leap", false, calm)).toBe("brood");
  for (const last of Object.keys(kit.moves)) for (const d of [1, 5, 9, 10])
    expect(kit.pick(d, last, true, calm)).not.toBe("brood");
});

it("trades a meal for a slow heave when the last portion is gone", () => {
  const kit = predators.oldBamboo!;
  for (const raging of [false, true]) {
    expect(kit.pick(5, "toss", raging, { ...calm, food: 1 })).toBe("eat");
    expect(kit.pick(5, "toss", raging, { ...calm, food: 0 })).toBe("heave");
  }
  expect(kit.moves.heave!.recover).toBeGreaterThan(kit.recover);
  expect(kit.moves.heave!.feeds).toBeUndefined();
});
