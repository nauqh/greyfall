import { describe, expect, it } from "vitest";

import { areaMap, findPath, isWalkable, mapCell, playMap, tileDistance, useIsland } from "../src/index.ts";
import { beastOut, clueShown, NOTICES, noticeFacts, noticeState, stepNotice } from "../src/notices.ts";

// Four notes, two to a row.
describe("stepNotice", () => {
  it("walks the grid with WASD", () => {
    expect(stepNotice(0, 4, 1, 0)).toBe(1);
    expect(stepNotice(1, 4, -1, 0)).toBe(0);
    expect(stepNotice(0, 4, 0, 1)).toBe(2);
    expect(stepNotice(3, 4, 0, -1)).toBe(1);
  });

  it("holds at the edges", () => {
    expect(stepNotice(1, 4, 1, 0)).toBe(1);
    expect(stepNotice(2, 4, -1, 0)).toBe(2);
    expect(stepNotice(0, 4, 0, -1)).toBe(0);
    expect(stepNotice(3, 4, 0, 1)).toBe(3);
  });

  it("drops down to the lone note of a short last row", () => {
    expect(stepNotice(1, 3, 0, 1)).toBe(2);
    expect(stepNotice(2, 3, 1, 0)).toBe(2);
  });
});

describe("a contract", () => {
  const bear = NOTICES.find((n) => n.contract)!;
  const clues = bear.contract!.clues.length;

  it("is up until taken, then on its trail one clue at a time", () => {
    expect(noticeState(bear, undefined, undefined)).toBe("up");
    expect(clueShown(bear, undefined)).toBeNull();
    expect(noticeState(bear, undefined, 0)).toBe("taken");
    expect(clueShown(bear, 0)).toBe(0);
    expect(clueShown(bear, clues - 1)).toBe(clues - 1);
    expect(clueShown(bear, clues)).toBeNull();
  });

  it("puts the beast at its den only once the trail is read, until it falls", () => {
    expect(beastOut(bear, clues - 1, undefined)).toBe(false);
    expect(beastOut(bear, clues, undefined)).toBe(true);
    expect(beastOut(bear, clues, 1)).toBe(false);
    expect(noticeState(bear, 1, clues)).toBe("fallen");
    expect(noticeState(bear, "paid", clues)).toBe("paid");
  });

  it("leaves a plain notice up until its foes fall", () => {
    const plain = NOTICES.find((n) => !n.contract)!;
    expect(noticeState(plain, undefined, undefined)).toBe("up");
    expect(noticeState(plain, plain.count, undefined)).toBe("fallen");
    expect(beastOut(plain, 9, undefined)).toBe(false);
  });

  it("takes a hide a plain swing barely bites", () => {
    expect(bear.contract!.beast.stats.hide).toBeLessThan(1);
  });

  it.each(NOTICES.filter((n) => n.contract).map((n) => [n.id, n] as const))("lays the trail of %s, and its den, by ground the captain can walk to", (_, n) => {
    const spots = [...n.contract!.clues.map((c) => c.at), n.contract!.beast.at];
    const own = areaMap(n.area);
    const world = playMap(n.area);
    for (const [m, place] of [[own, (c) => c], [world, (c) => mapCell(n.area, c)]] as [typeof own, (c: { col: number; row: number }) => { col: number; row: number }][]) {
      useIsland(m.island);
      for (const at of spots.map(place)) {
        const ground = [-1, 0, 1].flatMap((dr) => [-1, 0, 1].map((dc) => ({ col: at.col + dc, row: at.row + dr }))).filter((c) => isWalkable(c.col, c.row));
        expect(ground.some((c) => findPath(m.entry, c)), `${at.col},${at.row}`).toBe(true);
        expect(m.fires.every((f) => tileDistance(f, at) > 1)).toBe(true);
      }
    }
  });
});

describe("noticeFacts", () => {
  it("tells the task log how far each contract has got", () => {
    expect(noticeFacts({})).toEqual([]);
    expect(noticeFacts({ "northwoodBear.read": 0 })).toEqual(["northwoodBear.taken"]);
    expect(noticeFacts({ "northwoodBear.read": 3 })).toEqual(["northwoodBear.taken", "northwoodBear.clue1", "northwoodBear.clue2", "northwoodBear.clue3", "northwoodBear.trail"]);
    expect(noticeFacts({ "northwoodBear.read": 3, northwoodBear: "paid" })).toContain("northwoodBear.paid");
  });
});
