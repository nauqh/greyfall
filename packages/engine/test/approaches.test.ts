import { expect, it } from "vitest";

import { cellKey, findPath, playMap, solidCells, stepsFrom, useIsland, type AreaId, type Cell } from "../src/index.ts";

/** The outside of a boss's fog: how much ground lies within twelve tiles of it that is walked to without crossing it. */
const approach = (area: AreaId, boss: string) => {
  const m = playMap(area);
  useIsland(m.island);
  const arena = m.arenas!.find((a) => a.boss === boss)!;
  const fog = new Set(arena.gate.map(cellKey));
  const solid = solidCells(m);
  const shut = (c: Cell) => solid.has(`${c.col},${c.row}`) || fog.has(cellKey(c));
  const g = arena.gate[1]!;
  const fire = m.fires.reduce((a, b) => (Math.hypot(b.col - g.col, b.row - g.row) < Math.hypot(a.col - g.col, a.row - g.row) ? b : a));
  const seen = new Set([cellKey(fire)]);
  let n = 0;
  for (const queue = [fire as Cell]; queue.length; ) {
    const at = queue.pop()!;
    if (Math.hypot(at.col - g.col, at.row - g.row) <= 12) n++;
    for (const c of stepsFrom(at)) if (!shut(c) && !seen.has(cellKey(c))) (seen.add(cellKey(c)), queue.push(c));
  }
  return { fire, shut, n };
};

it.each([["burg", "rampartBull"], ["burg", "stoneWarden"], ["greyfall", "warlord"], ["crags", "oldBamboo"]] as const)("opens the ground before %s's %s wider than a corridor", (area, boss) => {
  expect(approach(area, boss).n).toBeGreaterThan(90);
});

it("goes up to the Warden's yard over the watch or round its foot, and down to the Keep's court by either arm", () => {
  const ways = (area: AreaId, boss: string, to: Cell, blocks: ((c: Cell) => boolean)[]) => {
    const { fire, shut } = approach(area, boss);
    for (const b of blocks) expect(findPath(fire, to, (c) => shut(c) || b(c)), `${area} ${to.col},${to.row}`).toBeTruthy();
  };
  ways("burg", "stoneWarden", { col: 255, row: 12 }, [(c) => c.col === 250 && c.row < 27, (c) => c.col === 250 && c.row >= 27]);
  ways("greyfall", "warlord", { col: 87, row: 49 }, [(c) => c.row === 54 && c.col < 87, (c) => c.row === 54 && c.col > 87]);
});
