import type { Arena } from "./areas.ts";
import { canStep, type Cell } from "./island.ts";

export function fogEntry(arena: Arena, at: Cell, blocked: (c: Cell) => boolean) {
  for (const gate of arena.gate) {
    const dc = gate.col - at.col;
    const dr = gate.row - at.row;
    if (Math.abs(dc) + Math.abs(dr) !== 1) continue;
    // The Bull has two perpendicular gates. Use the normal of this run, not distance to the boss.
    if (!arena.gate.some((c) => Math.abs(c.col - gate.col) === Math.abs(dr) && Math.abs(c.row - gate.row) === Math.abs(dc))) continue;
    if ((arena.inside.col - gate.col) * dc + (arena.inside.row - gate.row) * dr <= 0) continue;
    const first = { col: gate.col + dc, row: gate.row + dr };
    if (!canStep(gate, first) || blocked(first)) continue;
    // Trees behind the Ash Road leave just one tile before the path turns.
    const end = [
      { col: first.col + dc, row: first.row + dr },
      { col: first.col + dr, row: first.row - dc },
      { col: first.col - dr, row: first.row + dc },
    ].find((c) => canStep(first, c) && !blocked(c));
    if (end) return { boss: arena.boss, gate, first, end };
  }
}
