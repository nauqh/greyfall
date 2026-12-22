import { expect, it } from "vitest";

import { footprint } from "../src/atlas.ts";
import { FINDS, FLYING, FOES, ITEMS, NPCS, areaMap, findPath, isSlope, isWalkable, mapCell, playMap, tileDistance, useIsland } from "../src/index.ts";

it("lays each find once, a land each, never for sale", () => {
  expect(new Set(FINDS.map((f) => f.item)).size).toBe(FINDS.length);
  expect(new Set(FINDS.map((f) => f.area)).size).toBe(FINDS.length);
  const sold = new Set(NPCS.flatMap((n) => (n.shop?.stock ?? []).map((s) => s.item)));
  for (const { item } of FINDS) expect(ITEMS[item].cost === 0 && !sold.has(item), item).toBe(true);
});

it.each(FINDS.map((f) => [f.item, f] as const))("leaves the %s on open ground the captain can walk to, watched and away from any fire", (_, { area, at }) => {
  const m = areaMap(area);
  useIsland(m.island);
  const solid = new Set(m.props.flatMap((p) => footprint(p)).map((c) => `${c.col},${c.row}`));
  expect(isWalkable(at.col, at.row) && !isSlope(at.col, at.row)).toBe(true);
  expect(solid.has(`${at.col},${at.row}`)).toBe(false);
  expect(findPath(m.entry, at)).not.toBeNull();
  expect(m.dwellers.some((d) => FOES[d.kind] && !FLYING.has(d.kind) && tileDistance(d, at) <= 6)).toBe(true);
  expect(m.fires.every((f) => tileDistance(f, at) > 6)).toBe(true);
  // The same cell on the joined map the captain walks.
  const p = playMap(area);
  useIsland(p.island);
  const there = mapCell(area, at);
  expect(isWalkable(there.col, there.row)).toBe(true);
});
