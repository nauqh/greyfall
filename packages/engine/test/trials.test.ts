import { expect, it } from "vitest";

import { FOES, TRIALS, districtOf, findPath, playMap, provingGround, solidCells, tileDistance, useIsland } from "../src/index.ts";

it("walks from the Proving Ground's shore to every keeper", () => {
  const m = provingGround();
  useIsland(m.island);
  const solid = solidCells(m);
  for (const { kind, at } of TRIALS) {
    const way = findPath(m.entry, { col: at.col, row: at.row + 1 }, (c) => solid.has(`${c.col},${c.row}`));
    expect(way, kind).toBeTruthy();
    expect(m.bosses.some((b) => tileDistance(b, at) === 0), kind).toBe(true);
  }
});

it.each(TRIALS.map((t) => [t.kind, t.area] as const))("finds %s in a room of its own on %s", (kind, area) => {
  const m = playMap(area);
  const d = m.dwellers.find((x) => x.kind === kind)!;
  expect(FOES[kind]).toBeTruthy();
  expect(m.arenas?.some((a) => a.boss === kind)).toBe(true);
  expect(districtOf(m, d.col, d.row)).toBeTruthy();
});
