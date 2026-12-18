import { expect, it } from "vitest";

import { playMap } from "../src/areas.ts";
import { fogEntry } from "../src/fog.ts";
import { islandInUse, isWalkable, useIsland } from "../src/island.ts";

it("walks each fog lane from outside only, leaving two distinct places inside", () => {
  const previous = islandInUse();
  try {
    for (const id of ["burg", "emberwood", "sunhall"] as const) {
      const map = playMap(id);
      useIsland(map.island);
      for (const arena of map.arenas ?? []) {
        for (const gate of arena.gate) {
          const vertical = arena.gate.some((c) => c.col === gate.col && Math.abs(c.row - gate.row) === 1);
          const dc = vertical ? Math.sign(arena.inside.col - gate.col) : 0;
          const dr = vertical ? 0 : Math.sign(arena.inside.row - gate.row);
          const outside = { col: gate.col - dc, row: gate.row - dr };
          if (!isWalkable(outside.col, outside.row)) continue;
          const first = { col: gate.col + dc, row: gate.row + dr };
          const entry = fogEntry(arena, outside, () => false);
          expect(entry, arena.boss).toMatchObject({ gate, first });
          expect(entry!.end).not.toEqual(first);
          expect(fogEntry(arena, first, () => false)).toBeUndefined();
          expect(fogEntry(arena, outside, () => true)).toBeUndefined();
        }
      }
    }
  } finally {
    useIsland(previous);
  }
});
