import { expect, it } from "vitest";
import { bossStep, bossWindupMs, BOSS_KITS } from "../src/index.ts";

it("backs a caster away, lines up the boar, and lets the lord close distance", () => {
  const self = { col: 0, row: 1 }, mark = { col: 3, row: 0 };
  const away = { col: -1, row: 1 }, lane = { col: 1, row: 0 };
  expect(bossStep("barrowKing", self, mark, [lane, away], false)).toEqual(away);
  expect(bossStep("rampartBull", self, mark, [away, lane], false)).toEqual(lane);
  expect(bossStep("warlord", self, mark, [away, lane], true)).toEqual(lane);
  expect(bossStep("weaver", self, mark, [], false)).toBeUndefined();
});

it("limits haste without lengthening an already quick strike", () => {
  expect(bossWindupMs(0.8, 0.6, false)).toBe(650);
  expect(bossWindupMs(0.45, 0.7, true)).toBe(400);
  expect(bossWindupMs(0.6, 1, false)).toBe(600);
});

it("opens every final phase with a defined attack below the first transition", () => {
  for (const kit of Object.values(BOSS_KITS)) {
    if (!kit?.final) continue;
    expect(kit.final.at).toBeLessThan(kit.rage!.at);
    expect(kit.moves[kit.final.opener]).toBeDefined();
  }
});
