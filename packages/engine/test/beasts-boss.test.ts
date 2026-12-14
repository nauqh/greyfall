import { expect, it } from "vitest";
import { beasts } from "../src/bosses/beasts.ts";

const calm = { snared: false, adds: 0, fallen: 0 };

it("drags the club after scalding, then leaves a long opening after the heave", () => {
  const troll = beasts.troll!;
  expect(troll.pick(3, "toss", false, calm)).toBe("drag");
  expect(troll.moves.drag!.then).toBe("heave");
  expect(troll.moves.heave!.recover).toBeGreaterThan(troll.recover);
  expect(troll.pick(3, "heave", false, { ...calm, hp: 0.3 })).toBe("charge");
});

it("checks a flank but only the mounted chief can rake a lane", () => {
  const boar = beasts.rampartBull!;
  expect(boar.pick(1, null, true, { ...calm, behind: true })).toBe("check");
  expect(boar.pick(5, "check", false, calm)).toBe("volley");
  expect(boar.moves.volley!.then).toBe("charge");
  expect(boar.pick(5, "check", true, calm)).toBe("bolt");
});

it("erupts live ash once without interrupting a double rush", () => {
  const bull = beasts.minotaur!;
  const fire = { ...calm, burning: true };
  expect(bull.pick(2, null, false, calm)).toBe("kick");
  expect(bull.pick(5, "rush", false, calm)).toBeNull();
  expect(bull.pick(5, "rush", true, fire)).toBe("again");
  expect(bull.pick(5, "kick", false, fire)).toBe("eruption");
  expect(bull.moves.eruption!.erupts).toBe(true);
  expect(bull.pick(5, "kick", false, { ...fire, recent: ["kick", "eruption"] })).not.toBe("eruption");
});
