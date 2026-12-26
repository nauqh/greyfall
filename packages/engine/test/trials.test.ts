import { expect, it } from "vitest";

import { FOES, areaMap, SANCTUARIES, TRIALS, districtOf, findPath, playMap, solidCells, useIsland } from "../src/index.ts";

it("walks from the Proving Ground's fire, and from the way in, to every standing stone", () => {
  const m = areaMap("ingle");
  useIsland(m.island);
  const solid = solidCells(m);
  const way = (from: { col: number; row: number }, to: { col: number; row: number }) => findPath(from, to, (c) => solid.has(`${c.col},${c.row}`));
  for (const { name, stone } of SANCTUARIES) {
    const at = { col: stone.col + 3, row: stone.row + 3 };
    const before = { col: at.col, row: at.row + 2 };
    expect(m.props.some((p) => p.art === "stone" && p.col === at.col && p.row === at.row + 1), name).toBe(true);
    expect(way(m.entry, before), name).toBeTruthy();
    expect(way({ col: m.fires[1]!.col, row: m.fires[1]!.row + 1 }, before), name).toBeTruthy();
    // The stone itself stands there: no one walks onto it.
    expect(way(m.entry, { col: at.col, row: at.row + 1 }), name).toBeFalsy();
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
