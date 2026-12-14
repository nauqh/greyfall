import { expect, it } from "vitest";
import { ancients } from "../src/bosses/ancients.ts";

const king = ancients.barrowKing!;
const shell = ancients.shellBelow!;
const rite = { snared: false, adds: 1, fallen: 1 };

it("allows one broken ward to be restored after the double mark, not on consecutive rites", () => {
  expect(king.pick(5, "command", false, rite)).toBe("hex");
  expect(king.pick(5, "rehex", false, rite)).toBe("rouse");
  for (const change of [{ adds: 0 }, { fallen: 2 }, { fallen: 3 }, { recent: ["rehex", "hex", "rouse"] }]) {
    expect(king.pick(5, "rehex", false, { ...rite, ...change })).not.toBe("rouse");
  }
  expect(king.pick(5, "rehex", true, rite)).not.toBe("rouse");
});

it("commands the middle distance and answers flanking without a frontal swing", () => {
  expect(king.pick(4, "raise", false, rite)).toBe("command");
  expect(king.pick(1, "command", false, rite)).toBe("sceptre");
  expect(king.pick(1, "command", false, { ...rite, behind: true })).toBe("edict");
});

it("takes partial hits under armour and leaves a longer opening after a breach", () => {
  expect(shell.stone).toBeGreaterThan(0);
  expect(shell.stone).toBeLessThan(1);
  expect(shell.dazedOnly).toBeFalsy();
  expect(shell.pick(6, "spin", true, rite)).toBe("surge");
  expect(shell.pick(6, "surge", true, rite)).toBe("breach");
  expect(shell.moves.breach!.recover).toBeGreaterThan(shell.recover * 2);
});

it("trades the bite string for slow, punishable blows at low health", () => {
  const late = { ...rite, hp: shell.final!.at };
  expect(shell.pick(1, "breach", true, late)).toBe("heave");
  expect(shell.pick(6, "heave", true, late)).toBe("breach");
  expect(shell.moves.heave!.recover).toBeGreaterThan(shell.recover * 2);
});
