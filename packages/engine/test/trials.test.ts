import { expect, it } from "vitest";

import { FOES, SANCTUARIES, TRIALS, districtOf, findPath, playMap, provingGround, solidCells, useIsland } from "../src/index.ts";

it("walks from the Proving Ground's fire to every standing stone", () => {
  const m = provingGround();
  useIsland(m.island);
  const solid = solidCells(m);
  const way = (to: { col: number; row: number }) => findPath(m.entry, to, (c) => solid.has(`${c.col},${c.row}`));
  for (const { name, stone } of SANCTUARIES) {
    expect(way({ col: stone.col, row: stone.row + 2 }), name).toBeTruthy();
    // The stone itself stands there: no one walks onto it.
    expect(way(stone), name).toBeFalsy();
  }
  expect(SANCTUARIES.flatMap((s) => [...s.foes]).sort()).toEqual(TRIALS.map((t) => t.kind).sort());
});

it("walks over a loose stone and round a boulder", () => {
  const rocks = (scale: number) => solidCells({ props: [{ art: "rock", col: 3, row: 3, scale }], fences: [] }).size;
  expect([rocks(0.6), rocks(1), rocks(1.4)]).toEqual([0, 0, 1]);
});

it.each(TRIALS.map((t) => [t.kind, t.area] as const))("finds %s in a room of its own on %s", (kind, area) => {
  const m = playMap(area);
  const d = m.dwellers.find((x) => x.kind === kind)!;
  expect(FOES[kind]).toBeTruthy();
  expect(m.arenas?.some((a) => a.boss === kind)).toBe(true);
  expect(districtOf(m, d.col, d.row)).toBeTruthy();
});
