import { expect, it } from "vitest";

import { areaMap, cellKey, findPath, solidCells, useIsland, type Cell } from "../src/index.ts";

it("keeps the chapel release on the far bank and the first climb through the Warren", () => {
  const m = areaMap("fen");
  useIsland(m.island);
  const walk = m.locks!.find(l => l.flag === "chapelWalkDown")!;
  const shut = new Set(walk.cells.map(cellKey));
  const solid = solidCells(m);
  const [landing, , , chapel] = m.fires;
  const route = (to: Cell) => findPath(landing!, to, c => solid.has(`${c.col},${c.row}`) || shut.has(cellKey(c)))!;
  // The Old Quay is already down. The near bank must still be a long walk from the release.
  expect(route(walk.from!).length).toBeGreaterThan(55);
  const climb = route(chapel!).length;
  shut.clear();
  expect(route(chapel!).length).toBeLessThan(climb * 0.6);
});

it("can reach the lighthouse without Gull Rock and the smugglers without Netmakers' Village", () => {
  const m = areaMap("saltreach");
  useIsland(m.island);
  const solid = solidCells(m);
  const route = (from: Cell, to: Cell, avoid: (c: Cell) => boolean) =>
    findPath(from, to, c => solid.has(`${c.col},${c.row}`) || avoid(c))!;
  const lighthouse = m.fires[2]!;
  const lofts = { col: 54, row: 16 };
  expect(route(lighthouse, lofts, c => c.col === 35 && c.row > 17).length).toBeLessThan(45);
  expect(route(lighthouse, lofts, c => c.col === 35 && c.row <= 17).length).toBeLessThan(45);
  expect(route({ col: 27, row: 50 }, { col: 49, row: 55 }, c => c.row < 48).length).toBeLessThan(30);
});
